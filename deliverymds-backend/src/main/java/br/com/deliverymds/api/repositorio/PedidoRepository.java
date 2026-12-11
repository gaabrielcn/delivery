package br.com.deliverymds.api.repositorio;

import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.dominio.StatusPedido;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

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

    /** Pedidos de um entregador num status, a partir de um momento (ex.: entregues hoje). */
    @EntityGraph(attributePaths = "itens")
    List<Pedido> findByStatusAndEntregadorIdAndAtualizadoEmGreaterThanEqualOrderByAtualizadoEmAsc(
            StatusPedido status, Long entregadorId, Instant desde);

    /**
     * Entregador pega o pedido: só muda se ele ainda estiver pronto. Se dois entregadores tocarem juntos em
     * "Saí para entrega", só um consegue. Devolve quantos pedidos mudaram (0 ou 1).
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Pedido p set p.status = br.com.deliverymds.api.dominio.StatusPedido.SAIU_PARA_ENTREGA,
                                p.entregadorId = :entregadorId, p.entregadorNome = :entregadorNome, p.atualizadoEm = :agora
            where p.id = :id and p.status = br.com.deliverymds.api.dominio.StatusPedido.PRONTO_PARA_ENTREGA
            """)
    int sairParaEntrega(@Param("id") Long id, @Param("entregadorId") Long entregadorId,
                        @Param("entregadorNome") String entregadorNome, @Param("agora") Instant agora);

    /** Entregador marca como entregue: só muda se o pedido saiu com ele e a loja não mexeu nele. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Pedido p set p.status = br.com.deliverymds.api.dominio.StatusPedido.ENTREGUE, p.atualizadoEm = :agora
            where p.id = :id and p.entregadorId = :entregadorId
              and p.status = br.com.deliverymds.api.dominio.StatusPedido.SAIU_PARA_ENTREGA
            """)
    int marcarEntregue(@Param("id") Long id, @Param("entregadorId") Long entregadorId, @Param("agora") Instant agora);
}
