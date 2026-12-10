package br.com.deliverymds.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        ZoneId fusoHorario,
        Horario horario,
        Jwt jwt,
        Cors cors,
        UsuariosIniciais usuariosIniciais,
        boolean dadosExemplo) {

    public record Horario(LocalTime limiteDiasUteis, LocalTime limiteSabado) {
    }

    public record Jwt(String segredo, int validadeHoras) {
    }

    public record Cors(List<String> origens) {
    }

    public record UsuariosIniciais(String donoNome, String donoEmail, String donoSenha) {
    }
}
