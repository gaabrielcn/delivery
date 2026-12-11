package br.com.deliverymds.api.web.admin;

import br.com.deliverymds.api.dominio.StatusPedido;
import br.com.deliverymds.api.servico.PedidoService;
import br.com.deliverymds.api.web.dto.PedidoResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Set;

/** Fila de pedidos da loja. */
@RestController
@RequestMapping("/api/admin/pedidos")
public class AdminPedidoController {

    private final PedidoService servico;

    public AdminPedidoController(PedidoService servico) {
        this.servico = servico;
    }

    public record StatusRequest(@NotNull(message = "Informe o novo status.") StatusPedido status) {
    }

    /** Sem filtro: todos os pedidos em aberto (não entregues e não cancelados), do mais antigo ao mais novo. */
    @GetMapping
    public List<PedidoResponse> fila(@RequestParam(required = false) Set<StatusPedido> status) {
        return servico.fila(status).stream().map(PedidoResponse::de).toList();
    }

    @GetMapping("/{id}")
    public PedidoResponse pedido(@PathVariable Long id) {
        return PedidoResponse.de(servico.buscarPorId(id));
    }

    @PatchMapping("/{id}/status")
    public PedidoResponse mudarStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return PedidoResponse.de(servico.mudarStatusPelaLoja(id, req.status()));
    }
}
