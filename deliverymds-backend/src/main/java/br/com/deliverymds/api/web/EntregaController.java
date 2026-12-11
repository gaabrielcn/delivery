package br.com.deliverymds.api.web;

import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.repositorio.BairroRepository;
import br.com.deliverymds.api.servico.FreteService;
import br.com.deliverymds.api.servico.HorarioEntregaService;
import br.com.deliverymds.api.servico.JanelaEntrega;
import br.com.deliverymds.api.web.dto.BairroAtendidoResponse;
import br.com.deliverymds.api.web.dto.FreteResponse;
import br.com.deliverymds.api.web.dto.HorarioResponse;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@RestController
@RequestMapping("/api/entrega")
public class EntregaController {

    private final BairroRepository bairros;
    private final FreteService frete;
    private final HorarioEntregaService horario;

    public EntregaController(BairroRepository bairros, FreteService frete, HorarioEntregaService horario) {
        this.bairros = bairros;
        this.frete = frete;
        this.horario = horario;
    }

    /** Bairros onde a loja entrega, para o cliente escolher no checkout. */
    @GetMapping("/bairros")
    @Transactional(readOnly = true)
    public List<BairroAtendidoResponse> bairros() {
        return bairros.listarAtendidos().stream().map(BairroAtendidoResponse::de).toList();
    }

    /** Prévia do frete para mostrar no carrinho. O valor final é recalculado ao criar o pedido. */
    @GetMapping("/frete")
    @Transactional(readOnly = true)
    public FreteResponse frete(@RequestParam String bairro, @RequestParam(defaultValue = "0") BigDecimal subtotal) {
        RegiaoEntrega regiao = frete.regiaoDoBairro(bairro);
        BigDecimal valor = subtotal.max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal minimo = regiao.getValorMinimoFreteGratis();
        BigDecimal falta = minimo == null ? null : minimo.subtract(valor).max(BigDecimal.ZERO).setScale(2);
        return new FreteResponse(bairro.trim(), regiao.getNome(), valor, frete.taxa(regiao, valor), minimo, falta);
    }

    @GetMapping("/horario")
    public HorarioResponse horario() {
        JanelaEntrega janela = horario.agora();
        String mensagem = janela.dentroDoHorario()
                ? "Pedidos feitos agora são entregues hoje."
                : String.format("Fora do horário de entrega. Pedidos feitos agora serão entregues em %1$td/%1$tm/%1$tY.",
                janela.dataEntrega());
        return new HorarioResponse(janela.dentroDoHorario(), janela.dataEntrega(), mensagem);
    }
}
