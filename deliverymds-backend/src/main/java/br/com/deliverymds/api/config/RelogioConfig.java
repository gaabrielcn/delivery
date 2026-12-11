package br.com.deliverymds.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class RelogioConfig {

    /** Relógio injetável, para os testes poderem simular dia e hora. */
    @Bean
    public Clock relogio(AppProperties props) {
        return Clock.system(props.fusoHorario());
    }
}
