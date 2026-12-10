package br.com.deliverymds.api.web.admin;

import br.com.deliverymds.api.dominio.Bairro;
import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.repositorio.BairroRepository;
import br.com.deliverymds.api.repositorio.RegiaoEntregaRepository;
import br.com.deliverymds.api.servico.NaoEncontradoException;
import br.com.deliverymds.api.servico.RegraNegocioException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Regiões de entrega: taxa, valor para frete grátis, se é atendida e quais bairros fazem parte. */
@RestController
@RequestMapping("/api/admin/regioes")
@Transactional
public class AdminRegiaoController {

    private final RegiaoEntregaRepository regioes;
    private final BairroRepository bairros;

    public AdminRegiaoController(RegiaoEntregaRepository regioes, BairroRepository bairros) {
        this.regioes = regioes;
        this.bairros = bairros;
    }

    public record RegiaoRequest(
            @NotBlank(message = "Informe o nome da região.") @Size(max = 80) String nome,
            @NotNull(message = "Informe a taxa de entrega.") @DecimalMin("0.00") @Digits(integer = 8, fraction = 2)
            BigDecimal taxaEntrega,
            @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal valorMinimoFreteGratis,
            @NotNull(message = "Informe se a região é atendida.") Boolean atendida,
            @NotNull(message = "Informe os bairros.") List<@NotBlank @Size(max = 120) String> bairros) {
    }

    public record RegiaoResponse(Long id, String nome, BigDecimal taxaEntrega, BigDecimal valorMinimoFreteGratis,
                                 boolean atendida, List<String> bairros) {
        static RegiaoResponse de(RegiaoEntrega r) {
            return new RegiaoResponse(r.getId(), r.getNome(), r.getTaxaEntrega(), r.getValorMinimoFreteGratis(),
                    r.isAtendida(), r.getBairros().stream().map(Bairro::getNome).toList());
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<RegiaoResponse> listar() {
        return regioes.findAllByOrderByNomeAsc().stream().map(RegiaoResponse::de).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RegiaoResponse criar(@Valid @RequestBody RegiaoRequest req) {
        if (regioes.existsByNomeIgnoreCase(req.nome().trim())) {
            throw new RegraNegocioException("Já existe uma região com esse nome.");
        }
        RegiaoEntrega regiao = new RegiaoEntrega(req.nome().trim(), dinheiro(req.taxaEntrega()),
                dinheiro(req.valorMinimoFreteGratis()));
        regiao.setAtendida(req.atendida());
        definirBairros(regiao, req.bairros());
        return RegiaoResponse.de(regioes.save(regiao));
    }

    @PutMapping("/{id}")
    public RegiaoResponse editar(@PathVariable Long id, @Valid @RequestBody RegiaoRequest req) {
        RegiaoEntrega regiao = regioes.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Região não encontrada."));
        if (regioes.existsByNomeIgnoreCaseAndIdNot(req.nome().trim(), id)) {
            throw new RegraNegocioException("Já existe uma região com esse nome.");
        }
        regiao.setNome(req.nome().trim());
        regiao.setTaxaEntrega(dinheiro(req.taxaEntrega()));
        regiao.setValorMinimoFreteGratis(dinheiro(req.valorMinimoFreteGratis()));
        regiao.setAtendida(req.atendida());
        definirBairros(regiao, req.bairros());
        regioes.flush();
        return RegiaoResponse.de(regiao);
    }

    private void definirBairros(RegiaoEntrega regiao, List<String> nomes) {
        Map<String, String> novos = new LinkedHashMap<>();
        for (String nome : nomes) {
            novos.putIfAbsent(Bairro.chaveDe(nome), nome.trim());
        }
        for (String chave : novos.keySet()) {
            bairros.buscarPorChave(chave)
                    .filter(b -> !b.getRegiao().getId().equals(regiao.getId()))
                    .ifPresent(b -> {
                        throw new RegraNegocioException(
                                "O bairro " + b.getNome() + " já pertence à região " + b.getRegiao().getNome() + ".");
                    });
        }
        // Remove os que saíram e adiciona só os novos, para não violar a chave única no meio da troca.
        regiao.getBairros().removeIf(b -> !novos.containsKey(b.getChave()));
        regiao.getBairros().forEach(b -> novos.remove(b.getChave()));
        regioes.flush();
        novos.values().forEach(regiao::adicionarBairro);
    }

    private static BigDecimal dinheiro(BigDecimal valor) {
        return valor == null ? null : valor.setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
