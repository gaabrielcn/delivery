package br.com.deliverymds.api.config;

import br.com.deliverymds.api.dominio.Papel;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Na primeira vez que a API sobe em produção (banco sem usuários), cria o login do dono
 * a partir das variáveis DONO_EMAIL e DONO_SENHA.
 */
@Component
@Order(2)
public class UsuarioInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UsuarioInicial.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;
    private final AppProperties.UsuariosIniciais config;

    public UsuarioInicial(UsuarioRepository usuarios, PasswordEncoder codificador, AppProperties props) {
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.config = props.usuariosIniciais();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) {
            return;
        }
        if (config == null || vazio(config.donoEmail()) || vazio(config.donoSenha())) {
            log.warn("Nenhum usuário cadastrado. Defina DONO_EMAIL e DONO_SENHA para criar o login do dono.");
            return;
        }
        if (config.donoSenha().length() < 8) {
            throw new IllegalStateException("DONO_SENHA precisa ter pelo menos 8 caracteres.");
        }
        usuarios.save(new Usuario(config.donoNome(), config.donoEmail(), codificador.encode(config.donoSenha()),
                Papel.DONO));
        log.info("Login do dono criado para {}", config.donoEmail());
    }

    private static boolean vazio(String s) {
        return s == null || s.isBlank();
    }
}
