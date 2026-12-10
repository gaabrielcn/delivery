package br.com.deliverymds.api.seguranca;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/** Login dos funcionários (dono e administrador). */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    public record LoginRequest(@NotBlank(message = "Informe o e-mail.") String email,
                               @NotBlank(message = "Informe a senha.") String senha) {
    }

    public record LoginResponse(String token, Instant expiraEm, UsuarioLogado usuario) {
    }

    public record UsuarioLogado(Long id, String nome, String email, String papel) {
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        AuthService.Sessao sessao = auth.entrar(req.email(), req.senha());
        var u = sessao.usuario();
        return new LoginResponse(sessao.token(), sessao.expiraEm(),
                new UsuarioLogado(u.getId(), u.getNome(), u.getEmail(), u.getPapel().name()));
    }

    @GetMapping("/eu")
    public UsuarioLogado eu(@AuthenticationPrincipal Jwt jwt) {
        return new UsuarioLogado(Long.valueOf(jwt.getSubject()), jwt.getClaimAsString("nome"),
                jwt.getClaimAsString("email"), jwt.getClaimAsString("papel"));
    }

    public record TrocaSenhaRequest(@NotBlank(message = "Informe a senha atual.") String senhaAtual,
                                    @NotBlank(message = "Informe a nova senha.")
                                    @Size(min = 8, max = 100, message = "A nova senha precisa ter pelo menos 8 caracteres.")
                                    String novaSenha) {
    }

    @PutMapping("/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void trocarSenha(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody TrocaSenhaRequest req) {
        auth.trocarSenha(Long.valueOf(jwt.getSubject()), req.senhaAtual(), req.novaSenha());
    }

    @ExceptionHandler(AuthService.MuitasTentativasException.class)
    ProblemDetail muitasTentativas(AuthService.MuitasTentativasException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, e.getMessage());
    }

    @ExceptionHandler(BadCredentialsException.class)
    ProblemDetail credenciaisInvalidas(BadCredentialsException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, e.getMessage());
    }
}
