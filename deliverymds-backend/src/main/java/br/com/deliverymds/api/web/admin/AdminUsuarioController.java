package br.com.deliverymds.api.web.admin;

import br.com.deliverymds.api.dominio.Papel;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.servico.EquipeService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Equipe: logins do painel. Só o dono acessa (veja SegurancaConfig). */
@RestController
@RequestMapping("/api/admin/usuarios")
public class AdminUsuarioController {

    private final EquipeService equipe;

    public AdminUsuarioController(EquipeService equipe) {
        this.equipe = equipe;
    }

    public record UsuarioResponse(Long id, String nome, String email, Papel papel, boolean voce) {
        static UsuarioResponse de(Usuario u, Jwt jwt) {
            return new UsuarioResponse(u.getId(), u.getNome(), u.getEmail(), u.getPapel(),
                    u.getId().toString().equals(jwt.getSubject()));
        }
    }

    public record NovoUsuarioRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 120, message = "Nome muito longo.") String nome,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.")
            @Size(max = 160, message = "E-mail muito longo.") String email,
            @NotBlank(message = "Informe a senha.")
            @Size(min = 8, max = 100, message = "A senha precisa ter pelo menos 8 caracteres.") String senha,
            @NotNull(message = "Escolha o cargo: administrador ou entregador.") Papel cargo) {
    }

    public record NovaSenhaRequest(
            @NotBlank(message = "Informe a nova senha.")
            @Size(min = 8, max = 100, message = "A senha precisa ter pelo menos 8 caracteres.") String senha) {
    }

    @GetMapping
    public List<UsuarioResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return equipe.listar().stream().map(u -> UsuarioResponse.de(u, jwt)).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody NovoUsuarioRequest req) {
        return UsuarioResponse.de(equipe.criar(req.nome(), req.email(), req.senha(), req.cargo()), jwt);
    }

    @PutMapping("/{id}/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void definirSenha(@PathVariable Long id, @Valid @RequestBody NovaSenhaRequest req) {
        equipe.definirSenha(id, req.senha());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(@PathVariable Long id) {
        equipe.remover(id);
    }
}
