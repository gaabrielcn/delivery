package br.com.deliverymds.api;

import br.com.deliverymds.api.config.EnderecoDoBanco;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class DeliveryApiApplication {

    public static void main(String[] args) {
        // Na hospedagem, o endereço do banco pode vir em DATABASE_URL (veja EnderecoDoBanco).
        EnderecoDoBanco.configuracoes(System.getenv()).forEach(System::setProperty);
        SpringApplication.run(DeliveryApiApplication.class, args);
    }
}
