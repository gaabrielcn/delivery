package br.com.deliverymds.api.web;

import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import br.com.deliverymds.api.servico.EntregaService;
import br.com.deliverymds.api.web.dto.PedidoResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Tela do entregador. Só o cargo Entregador acessa (veja SegurancaConfig). */
@RestController
@RequestMapping("/api/entregas")
public class EntregadorController {

    private final EntregaService entregas;
    private final UsuarioRepository usuarios;

    public EntregadorController(EntregaService entregas, UsuarioRepository usuarios) {
        this.entregas = entregas;
        this.usuarios = usuarios;
    }

    public record EntregasResponse(List<PedidoResponse> prontos, List<PedidoResponse> comigo,
                                   List<PedidoResponse> entreguesHoje) {
    }

    @GetMapping
    public EntregasResponse listar(@AuthenticationPrincipal Jwt jwt) {
        var e = entregas.listar(Long.valueOf(jwt.getSubject()));
        return new EntregasResponse(lista(e.prontos()), lista(e.comigo()), lista(e.entreguesHoje()));
    }

    @PostMapping("/{id}/sair")
    public PedidoResponse sair(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return PedidoResponse.de(entregas.sair(id, eu(jwt)));
    }

    @PostMapping("/{id}/entregue")
    public PedidoResponse entregue(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return PedidoResponse.de(entregas.entregar(id, eu(jwt)));
    }

    private Usuario eu(Jwt jwt) {
        // O LoginAtivo já garantiu que o login existe.
        return usuarios.findById(Long.valueOf(jwt.getSubject())).orElseThrow();
    }

    private static List<PedidoResponse> lista(List<br.com.deliverymds.api.dominio.Pedido> pedidos) {
        return pedidos.stream().map(PedidoResponse::de).toList();
    }
}
