package br.com.deliverymds.api.config;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EnderecoDoBancoTest {

    @Test
    void converteOEnderecoDoRenderSemPorta() {
        var config = EnderecoDoBanco.configuracoes(Map.of(
                "DATABASE_URL", "postgresql://delivery:Ab12Cd34@dpg-abc123-a/delivery"));
        assertThat(config).containsEntry("spring.datasource.url", "jdbc:postgresql://dpg-abc123-a:5432/delivery")
                .containsEntry("spring.datasource.username", "delivery")
                .containsEntry("spring.datasource.password", "Ab12Cd34");
    }

    @Test
    void mantemPortaEOpcoesEDecodificaASenha() {
        var config = EnderecoDoBanco.configuracoes(Map.of(
                "DATABASE_URL", "postgres://loja:s%40nha%3A1@db.exemplo.com:6543/loja?sslmode=require"));
        assertThat(config).containsEntry("spring.datasource.url", "jdbc:postgresql://db.exemplo.com:6543/loja?sslmode=require")
                .containsEntry("spring.datasource.username", "loja")
                .containsEntry("spring.datasource.password", "s@nha:1");
    }

    @Test
    void dbUrlTemPreferenciaENaoHaNadaSemDatabaseUrl() {
        assertThat(EnderecoDoBanco.configuracoes(Map.of(
                "DATABASE_URL", "postgresql://a:b@c/d", "DB_URL", "jdbc:postgresql://x/y"))).isEmpty();
        assertThat(EnderecoDoBanco.configuracoes(Map.of())).isEmpty();
    }

    @Test
    void recusaEnderecoErrado() {
        assertThatThrownBy(() -> EnderecoDoBanco.configuracoes(Map.of("DATABASE_URL", "mysql://a:b@c/d")))
                .hasMessageContaining("postgresql://");
        assertThatThrownBy(() -> EnderecoDoBanco.configuracoes(Map.of("DATABASE_URL", "postgresql://a:b@servidor")))
                .hasMessageContaining("nome do banco");
    }
}
