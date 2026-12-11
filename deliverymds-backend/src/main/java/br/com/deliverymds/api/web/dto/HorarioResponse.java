package br.com.deliverymds.api.web.dto;

import java.time.LocalDate;

public record HorarioResponse(boolean dentroDoHorario, LocalDate dataEntrega, String mensagem) {
}
