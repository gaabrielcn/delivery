package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    List<Categoria> findByAtivaTrueOrderByOrdemAscNomeAsc();

    List<Categoria> findAllByOrderByOrdemAscNomeAsc();

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, Long id);
}
