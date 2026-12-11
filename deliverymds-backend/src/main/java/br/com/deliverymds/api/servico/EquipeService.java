package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.dominio.Papel;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import br.com.deliverymds.api.seguranca.TentativasDeLogin;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/** Logins do painel. Só o dono mexe aqui; ele cria e remove administradores e entregadores. */
@Service
public class EquipeService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;
    private final TentativasDeLogin tentativas;

    public EquipeService(UsuarioRepository usuarios, PasswordEncoder codificador, TentativasDeLogin tentativas) {
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.tentativas = tentativas;
    }

    @Transactional(readOnly = true)
    public List<Usuario> listar() {
        return usuarios.findAll().stream()
                .sorted(Comparator.comparing((Usuario u) -> u.getPapel() != Papel.DONO)
                        .thenComparing(Usuario::getNome, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional
    public Usuario criar(String nome, String email, String senha, Papel cargo) {
        if (cargo == null || cargo == Papel.DONO) {
            throw new RegraNegocioException("Escolha o cargo: administrador ou entregador.");
        }
        if (usuarios.findByEmailIgnoreCase(email.trim()).isPresent()) {
            throw new RegraNegocioException("Já existe um login com o e-mail " + email.trim().toLowerCase() + ".");
        }
        return usuarios.save(new Usuario(nome.trim(), email, codificador.encode(senha), cargo));
    }

    @Transactional
    public void definirSenha(Long id, String senha) {
        Usuario usuario = daEquipe(id, "Para trocar a sua senha, use Minha conta.");
        usuario.setSenhaHash(codificador.encode(senha));
        // Se ele tinha errado a senha várias vezes, já pode entrar com a nova.
        tentativas.deuCerto(usuario.getEmail());
    }

    @Transactional
    public void remover(Long id) {
        usuarios.delete(daEquipe(id, "O login do dono não pode ser removido."));
    }

    /** Administrador ou entregador: o login do dono não é mexido por aqui. */
    private Usuario daEquipe(Long id, String mensagemSeForDono) {
        Usuario usuario = usuarios.findById(id).orElseThrow(() -> new NaoEncontradoException("Login não encontrado."));
        if (usuario.getPapel() == Papel.DONO) {
            throw new RegraNegocioException(mensagemSeForDono);
        }
        return usuario;
    }
}
