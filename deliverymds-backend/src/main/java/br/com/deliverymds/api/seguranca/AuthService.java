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
import org.springframework.transaction.annotation.Transactional;
import br.com.deliverymds.api.servico.RegraNegocioException;

import java.time.Duration;
import java.time.Instant;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;
    private final JwtEncoder jwt;
    private final Duration validade;
    private final TentativasDeLogin tentativas;
    /** Usado quando o e-mail não existe, para a resposta demorar o mesmo tempo. */
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder codificador, JwtEncoder jwt,
                       AppProperties props, TentativasDeLogin tentativas) {
        this.tentativas = tentativas;
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.jwt = jwt;
        this.validade = Duration.ofHours(props.jwt().validadeHoras());
        this.hashFalso = codificador.encode("senha-que-nao-existe");
    }

    public record Sessao(String token, Instant expiraEm, Usuario usuario) {
    }

    /** Login bloqueado temporariamente por excesso de tentativas. */
    public static class MuitasTentativasException extends RuntimeException {
        public MuitasTentativasException(String mensagem) {
            super(mensagem);
        }
    }

    public Sessao entrar(String email, String senha) {
        Duration espera = tentativas.bloqueio(email);
        if (espera != null) {
            long minutos = Math.max(1, (espera.toSeconds() + 59) / 60);
            throw new MuitasTentativasException(
                    "Muitas tentativas com senha errada. Tente de novo em " + minutos + " minuto(s).");
        }
        Usuario usuario = usuarios.findByEmailIgnoreCase(email.trim()).orElse(null);
        boolean senhaOk = codificador.matches(senha, usuario == null ? hashFalso : usuario.getSenhaHash());
        if (usuario == null || !senhaOk || !usuario.isAtivo()) {
            tentativas.falhou(email);
            throw new BadCredentialsException("E-mail ou senha incorretos.");
        }
        tentativas.deuCerto(email);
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

    @Transactional
    public void trocarSenha(Long usuarioId, String senhaAtual, String novaSenha) {
        Usuario usuario = usuarios.findById(usuarioId)
                .orElseThrow(() -> new BadCredentialsException("Usuário não encontrado."));
        if (!codificador.matches(senhaAtual, usuario.getSenhaHash())) {
            throw new RegraNegocioException("A senha atual está incorreta.");
        }
        if (novaSenha.equals(senhaAtual)) {
            throw new RegraNegocioException("A nova senha precisa ser diferente da atual.");
        }
        usuario.setSenhaHash(codificador.encode(novaSenha));
    }
}
