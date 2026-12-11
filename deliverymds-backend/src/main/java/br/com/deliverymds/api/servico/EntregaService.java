package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.dominio.StatusPedido;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.PedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

/** Tela do entregador: pega um pedido pronto, sai para entrega e marca como entregue. */
@Service
public class EntregaService {

    private final PedidoRepository pedidos;
    private final Clock relogio;

    public EntregaService(PedidoRepository pedidos, Clock relogio) {
        this.pedidos = pedidos;
        this.relogio = relogio;
    }

    public record Entregas(List<Pedido> prontos, List<Pedido> comigo, List<Pedido> entreguesHoje) {
    }

    @Transactional(readOnly = true)
    public Entregas listar(Long entregadorId) {
        Instant inicioDoDia = LocalDate.now(relogio).atStartOfDay(relogio.getZone()).toInstant();
        return new Entregas(
                pedidos.findByStatusInOrderByCriadoEmAsc(Set.of(StatusPedido.PRONTO_PARA_ENTREGA)),
                pedidos.findByStatusAndEntregadorIdAndAtualizadoEmGreaterThanEqualOrderByAtualizadoEmAsc(
                        StatusPedido.SAIU_PARA_ENTREGA, entregadorId, Instant.EPOCH),
                pedidos.findByStatusAndEntregadorIdAndAtualizadoEmGreaterThanEqualOrderByAtualizadoEmAsc(
                        StatusPedido.ENTREGUE, entregadorId, inicioDoDia));
    }

    @Transactional
    public Pedido sair(Long pedidoId, Usuario entregador) {
        int mudou = pedidos.sairParaEntrega(pedidoId, entregador.getId(), entregador.getNome(), agora());
        if (mudou == 0) {
            existe(pedidoId);
            throw new RegraNegocioException(
                    "Este pedido não está mais disponível. Outro entregador pode ter saído com ele.");
        }
        return existe(pedidoId);
    }

    @Transactional
    public Pedido entregar(Long pedidoId, Usuario entregador) {
        int mudou = pedidos.marcarEntregue(pedidoId, entregador.getId(), agora());
        if (mudou == 0) {
            existe(pedidoId);
            throw new RegraNegocioException("Este pedido não está com você, ou a loja já mudou o status dele.");
        }
        return existe(pedidoId);
    }

    private Pedido existe(Long id) {
        return pedidos.findWithItensById(id).orElseThrow(() -> new NaoEncontradoException("Pedido não encontrado."));
    }

    private static Instant agora() {
        // Mesmo relógio do @PreUpdate do Pedido.
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
