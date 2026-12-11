package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.ProdutoFoto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProdutoFotoRepository extends JpaRepository<ProdutoFoto, Long> {
}
