package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.config.AppProperties;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class HorarioEntregaServiceTest {

    private static final ZoneId BH = ZoneId.of("America/Sao_Paulo");

    private final HorarioEntregaService servico = new HorarioEntregaService(Clock.system(BH),
            new AppProperties(BH, new AppProperties.Horario(LocalTime.of(16, 0), LocalTime.of(12, 0)),
                    null, null, null, false));

    // 2026-12-07 é segunda-feira.
    @ParameterizedTest(name = "{0} → dentro={1}, entrega {2}")
    @CsvSource({
            "2026-12-07T08:00, true,  2026-12-07",
            "2026-12-07T16:00, true,  2026-12-07",
            "2026-12-07T16:01, false, 2026-12-08",
            "2026-12-11T17:30, false, 2026-12-12",
            "2026-12-12T11:59, true,  2026-12-12",
            "2026-12-12T12:01, false, 2026-12-14",
            "2026-12-13T10:00, false, 2026-12-14",
    })
    void avaliaHorario(LocalDateTime momento, boolean dentro, LocalDate entrega) {
        JanelaEntrega janela = servico.avaliar(momento.atZone(BH));
        assertThat(janela.dentroDoHorario()).isEqualTo(dentro);
        assertThat(janela.dataEntrega()).isEqualTo(entrega);
    }
}
