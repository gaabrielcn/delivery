package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Produto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {

    @Query("""
            select p from Produto p join fetch p.categoria c
            where p.ativo = true and c.ativa = true
              and (:categoriaId is null or c.id = :categoriaId)
            order by c.ordem, c.nome, p.nome
            """)
    List<Produto> buscarVitrine(@Param("categoriaId") Long categoriaId);

    @Query("select p from Produto p join fetch p.categoria order by p.nome")
    List<Produto> listarTodosComCategoria();

    boolean existsByCategoriaId(Long categoriaId);
}
