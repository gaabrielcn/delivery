package br.com.deliverymds.api;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/** Relógio que os testes podem colocar em qualquer dia e hora. */
public class RelogioAjustavel extends Clock {

    private final ZoneId zona;
    private Instant agora;

    public RelogioAjustavel(ZoneId zona) {
        this.zona = zona;
        this.agora = Instant.now();
    }

    public void definir(ZonedDateTime momento) {
        this.agora = momento.toInstant();
    }

    @Override
    public ZoneId getZone() {
        return zona;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return Clock.fixed(agora, zone);
    }

    @Override
    public Instant instant() {
        return agora;
    }
}
