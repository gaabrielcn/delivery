package br.com.deliverymds.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** O site publicado vem do mesmo endereço da API (src/test/resources/static faz o papel do site montado). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SiteTest {

    @Autowired MockMvc mvc;

    @Test
    void paginaInicialEntregaOSite() throws Exception {
        // O Spring encaminha "/" para o index.html (o MockMvc não segue o encaminhamento).
        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("index.html"));
        mvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<app-root>")))
                .andExpect(header().string("Cache-Control", "no-cache"));
    }

    @Test
    void telasDoSiteAbremDiretoPeloEndereco() throws Exception {
        for (String tela : new String[] {"/produtos", "/carrinho", "/admin/pedidos",
                "/pedido/246db2b4-a495-4a15-b4d8-9ffafdab06db"}) {
            mvc.perform(get(tela))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("<app-root>")));
        }
    }

    @Test
    void arquivosComCodigoNoNomeFicamEmCacheEOsOutrosSaoConferidos() throws Exception {
        mvc.perform(get("/main-TESTE123.js"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=31536000")))
                .andExpect(header().string("Cache-Control", containsString("immutable")));
        mvc.perform(get("/img/logo.jpg"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-cache"));
    }

    @Test
    void arquivoOuEnderecoDaApiQueNaoExisteDa404() throws Exception {
        mvc.perform(get("/img/nao-existe.png")).andExpect(status().isNotFound());
        mvc.perform(get("/main-NAOEXISTE.js")).andExpect(status().isNotFound());
        mvc.perform(get("/api/nao-existe"))
                .andExpect(status().is4xxClientError())
                .andExpect(content().string(not(containsString("<app-root>"))));
    }

    @Test
    void siteNaoLiberaOutrosMetodos() throws Exception {
        mvc.perform(post("/produtos")).andExpect(status().is4xxClientError());
    }

    @Test
    void apiContinuaFuncionandoEProtegida() throws Exception {
        mvc.perform(get("/api/categorias")).andExpect(status().isOk());
        mvc.perform(get("/api/admin/pedidos")).andExpect(status().isUnauthorized());
    }
}
