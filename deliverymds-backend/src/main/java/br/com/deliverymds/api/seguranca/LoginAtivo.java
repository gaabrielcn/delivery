package br.com.deliverymds.api.seguranca;

import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * A cada chamada do painel, confere se o login ainda existe e está ativo. Assim, quando o dono
 * remove o administrador, o acesso dele acaba na hora, mesmo com o painel aberto.
 * O papel (dono ou administrador) também vem do banco, não do token.
 */
@Component
public class LoginAtivo implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UsuarioRepository usuarios;

    public LoginAtivo(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Usuario usuario = idDe(jwt) == null ? null : usuarios.findById(idDe(jwt)).orElse(null);
        if (usuario == null || !usuario.isAtivo()) {
            throw new InvalidBearerTokenException("Este login foi removido. Entre de novo.");
        }
        var papel = new SimpleGrantedAuthority("ROLE_" + usuario.getPapel().name());
        return new JwtAuthenticationToken(jwt, List.of(papel), jwt.getSubject());
    }

    private static Long idDe(Jwt jwt) {
        try {
            return Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
