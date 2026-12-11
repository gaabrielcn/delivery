package br.com.deliverymds.api.web.dto;

import java.math.BigDecimal;

/**
 * @param faltaParaFreteGratis quanto falta comprar para não pagar entrega (null se a região nunca é grátis)
 */
public record FreteResponse(String bairro, String regiao, BigDecimal subtotal, BigDecimal taxaEntrega,
                            BigDecimal valorMinimoFreteGratis, BigDecimal faltaParaFreteGratis) {
}
