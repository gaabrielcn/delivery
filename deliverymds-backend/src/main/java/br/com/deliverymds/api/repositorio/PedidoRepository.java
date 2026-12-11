package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.dominio.StatusPedido;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    @EntityGraph(attributePaths = "itens")
    Optional<Pedido> findByCodigo(String codigo);

    @EntityGraph(attributePaths = "itens")
    Optional<Pedido> findWithItensById(Long id);

    /** Fila da loja: os mais antigos primeiro. */
    @EntityGraph(attributePaths = "itens")
    List<Pedido> findByStatusInOrderByCriadoEmAsc(Collection<StatusPedido> status);
}
