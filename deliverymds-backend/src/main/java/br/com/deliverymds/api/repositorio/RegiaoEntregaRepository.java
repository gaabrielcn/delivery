package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.RegiaoEntrega;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RegiaoEntregaRepository extends JpaRepository<RegiaoEntrega, Long> {

    List<RegiaoEntrega> findAllByOrderByNomeAsc();

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, Long id);
}
