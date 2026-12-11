package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByPapel(br.com.deliverymds.api.dominio.Papel papel);
}
