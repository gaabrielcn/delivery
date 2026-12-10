package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.config.AppProperties;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/**
 * Regras de horário: pedidos até 16h de segunda a sexta e até 12h no sábado são entregues no mesmo dia.
 * Domingo não tem entrega. Feriados ainda não são considerados.
 */
@Service
public class HorarioEntregaService {

    private final Clock relogio;
    private final AppProperties.Horario horario;

    public HorarioEntregaService(Clock relogio, AppProperties props) {
        this.relogio = relogio;
        this.horario = props.horario();
    }

    public JanelaEntrega agora() {
        return avaliar(ZonedDateTime.now(relogio));
    }

    JanelaEntrega avaliar(ZonedDateTime momento) {
        LocalDate dia = momento.toLocalDate();
        LocalTime limite = limiteDoDia(dia.getDayOfWeek());
        if (limite != null && !momento.toLocalTime().isAfter(limite)) {
            return new JanelaEntrega(true, dia);
        }
        return new JanelaEntrega(false, proximoDiaDeEntrega(dia));
    }

    private LocalDate proximoDiaDeEntrega(LocalDate depoisDe) {
        LocalDate dia = depoisDe.plusDays(1);
        while (limiteDoDia(dia.getDayOfWeek()) == null) {
            dia = dia.plusDays(1);
        }
        return dia;
    }

    private LocalTime limiteDoDia(DayOfWeek diaDaSemana) {
        return switch (diaDaSemana) {
            case SUNDAY -> null;
            case SATURDAY -> horario.limiteSabado();
            default -> horario.limiteDiasUteis();
        };
    }
}
