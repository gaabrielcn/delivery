package br.com.deliverymds.api.seguranca;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Bloqueia um e-mail por 15 minutos depois de 5 senhas erradas seguidas,
 * para dificultar quem tenta adivinhar a senha do painel.
 */
@Component
public class TentativasDeLogin {

    static final int MAXIMO = 5;
    static final Duration JANELA = Duration.ofMinutes(15);

    private record Registro(int falhas, Instant primeira, Instant bloqueadoAte) {
    }

    private final Map<String, Registro> registros = new ConcurrentHashMap<>();
    private final Clock relogio;

    public TentativasDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    /** Se o e-mail estiver bloqueado, devolve quanto tempo falta; senão, null. */
    public Duration bloqueio(String email) {
        Registro r = registros.get(chave(email));
        Instant agora = relogio.instant();
        if (r == null || r.bloqueadoAte() == null || !r.bloqueadoAte().isAfter(agora)) {
            return null;
        }
        return Duration.between(agora, r.bloqueadoAte());
    }

    public void falhou(String email) {
        Instant agora = relogio.instant();
        registros.compute(chave(email), (k, r) -> {
            if (r == null || r.primeira().plus(JANELA).isBefore(agora)
                    || (r.bloqueadoAte() != null && !r.bloqueadoAte().isAfter(agora))) {
                r = new Registro(0, agora, null);
            }
            int falhas = r.falhas() + 1;
            return new Registro(falhas, r.primeira(), falhas >= MAXIMO ? agora.plus(JANELA) : null);
        });
    }

    public void deuCerto(String email) {
        registros.remove(chave(email));
    }

    private static String chave(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
