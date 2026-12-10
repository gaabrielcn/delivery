package br.com.deliverymds.api.servico;

import java.time.LocalDate;

/**
 * Resultado da verificação de horário.
 *
 * @param dentroDoHorario true se o pedido feito agora é entregue hoje
 * @param dataEntrega     dia em que a entrega acontece
 */
public record JanelaEntrega(boolean dentroDoHorario, LocalDate dataEntrega) {
}
