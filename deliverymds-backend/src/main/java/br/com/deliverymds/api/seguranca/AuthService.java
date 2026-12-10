package br.com.deliverymds.api.seguranca;

import br.com.deliverymds.api.config.AppProperties;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;
    private final JwtEncoder jwt;
    private final Duration validade;
    /** Usado quando o e-mail não existe, para a resposta demorar o mesmo tempo. */
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder codificador, JwtEncoder jwt,
                       AppProperties props) {
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.jwt = jwt;
        this.validade = Duration.ofHours(props.jwt().validadeHoras());
        this.hashFalso = codificador.encode("senha-que-nao-existe");
    }

    public record Sessao(String token, Instant expiraEm, Usuario usuario) {
    }

    public Sessao entrar(String email, String senha) {
        Usuario usuario = usuarios.findByEmailIgnoreCase(email.trim()).orElse(null);
        boolean senhaOk = codificador.matches(senha, usuario == null ? hashFalso : usuario.getSenhaHash());
        if (usuario == null || !senhaOk || !usuario.isAtivo()) {
            throw new BadCredentialsException("E-mail ou senha incorretos.");
        }
        // Hora real do sistema: é a mesma usada para validar o token.
        Instant agora = Instant.now();
        Instant expira = agora.plus(validade);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(usuario.getId().toString())
                .issuedAt(agora)
                .expiresAt(expira)
                .claim("nome", usuario.getNome())
                .claim("email", usuario.getEmail())
                .claim("papel", usuario.getPapel().name())
                .build();
        JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwt.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();
        return new Sessao(token, expira, usuario);
    }
}
