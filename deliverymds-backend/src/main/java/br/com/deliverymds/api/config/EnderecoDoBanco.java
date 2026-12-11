package br.com.deliverymds.api.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Hospedagens como o Render entregam o banco numa variável DATABASE_URL no formato
 * {@code postgresql://usuario:senha@servidor:porta/banco}. O Java precisa de
 * {@code jdbc:postgresql://servidor:porta/banco} com usuário e senha separados: esta classe converte.
 */
public final class EnderecoDoBanco {

    private EnderecoDoBanco() {
    }

    /**
     * Converte DATABASE_URL nas configurações do Spring. Devolve vazio se não houver DATABASE_URL
     * ou se DB_URL já tiver sido definida (ela tem preferência).
     */
    public static Map<String, String> configuracoes(Map<String, String> ambiente) {
        String url = ambiente.get("DATABASE_URL");
        if (url == null || url.isBlank() || temValor(ambiente.get("DB_URL"))) {
            return Map.of();
        }
        URI uri = URI.create(url.trim());
        if (!"postgres".equals(uri.getScheme()) && !"postgresql".equals(uri.getScheme())) {
            throw new IllegalStateException("DATABASE_URL precisa começar com postgresql://");
        }
        if (uri.getHost() == null || uri.getPath() == null || uri.getPath().length() < 2) {
            throw new IllegalStateException("DATABASE_URL incompleta: falta o servidor ou o nome do banco.");
        }
        int porta = uri.getPort() == -1 ? 5432 : uri.getPort();
        String jdbc = "jdbc:postgresql://" + uri.getHost() + ":" + porta + uri.getPath()
                + (uri.getRawQuery() != null ? "?" + uri.getRawQuery() : "");

        Map<String, String> config = new LinkedHashMap<>();
        config.put("spring.datasource.url", jdbc);
        String usuarioESenha = uri.getRawUserInfo();
        if (usuarioESenha != null) {
            int doisPontos = usuarioESenha.indexOf(':');
            String usuario = doisPontos >= 0 ? usuarioESenha.substring(0, doisPontos) : usuarioESenha;
            config.put("spring.datasource.username", decodificar(usuario));
            if (doisPontos >= 0) {
                config.put("spring.datasource.password", decodificar(usuarioESenha.substring(doisPontos + 1)));
            }
        }
        return config;
    }

    private static boolean temValor(String s) {
        return s != null && !s.isBlank();
    }

    private static String decodificar(String s) {
        return URLDecoder.decode(s, StandardCharsets.UTF_8);
    }
}
