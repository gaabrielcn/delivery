package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.dominio.Bairro;
import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.repositorio.BairroRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class FreteService {

    private final BairroRepository bairros;

    public FreteService(BairroRepository bairros) {
        this.bairros = bairros;
    }

    /** Encontra a região que atende o bairro, ou explica por que não entregamos lá. */
    @Transactional(readOnly = true)
    public RegiaoEntrega regiaoDoBairro(String nomeBairro) {
        if (nomeBairro == null || nomeBairro.isBlank()) {
            throw new RegraNegocioException("Informe o bairro de entrega.");
        }
        RegiaoEntrega regiao = bairros.buscarPorChave(Bairro.chaveDe(nomeBairro))
                .map(Bairro::getRegiao)
                .orElseThrow(() -> new RegraNegocioException(
                        "Ainda não entregamos no bairro " + nomeBairro.trim() + "."));
        if (!regiao.isAtendida()) {
            throw new RegraNegocioException("Ainda não entregamos no bairro " + nomeBairro.trim() + ".");
        }
        return regiao;
    }

    public BigDecimal taxa(RegiaoEntrega regiao, BigDecimal subtotal) {
        return regiao.calcularTaxa(subtotal);
    }
}
