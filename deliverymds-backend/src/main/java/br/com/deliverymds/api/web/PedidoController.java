package br.com.deliverymds.api.web;

import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.servico.PedidoService;
import br.com.deliverymds.api.web.dto.NovoPedidoRequest;
import br.com.deliverymds.api.web.dto.PedidoResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Pedidos do lado do cliente: não precisa de login, o código do pedido funciona como chave. */
@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService servico;

    public PedidoController(PedidoService servico) {
        this.servico = servico;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoResponse criar(@Valid @RequestBody NovoPedidoRequest req) {
        Pedido pedido = servico.criar(req);
        return PedidoResponse.de(pedido);
    }

    @GetMapping("/{codigo}")
    public PedidoResponse acompanhar(@PathVariable String codigo) {
        return PedidoResponse.de(servico.buscarPorCodigo(codigo));
    }

    @PostMapping("/{codigo}/confirmar")
    public PedidoResponse confirmar(@PathVariable String codigo) {
        return PedidoResponse.de(servico.confirmarPeloCliente(codigo));
    }

    @PostMapping("/{codigo}/cancelar")
    public PedidoResponse cancelar(@PathVariable String codigo) {
        return PedidoResponse.de(servico.cancelarPeloCliente(codigo));
    }
}
