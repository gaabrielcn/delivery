package br.com.deliverymds.api.web.dto;

import br.com.deliverymds.api.dominio.Bairro;

import java.math.BigDecimal;

public record BairroAtendidoResponse(String bairro, String regiao, BigDecimal taxaEntrega,
                                     BigDecimal valorMinimoFreteGratis) {
    public static BairroAtendidoResponse de(Bairro b) {
        return new BairroAtendidoResponse(b.getNome(), b.getRegiao().getNome(), b.getRegiao().getTaxaEntrega(),
                b.getRegiao().getValorMinimoFreteGratis());
    }
}
