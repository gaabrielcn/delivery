package br.com.deliverymds.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.time.Duration;

/**
 * Entrega o site (Angular) pelo mesmo endereço da API.
 *
 * <p>Na publicação, o site montado vai para {@code static/} dentro do .jar (veja o Dockerfile).
 * Rodando no computador, a pasta não existe e o site continua vindo do {@code ng serve}.
 */
@Configuration
public class SiteConfig implements WebMvcConfigurer {

    private static final String PASTA_DO_SITE = "classpath:/static/";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // O Angular põe um código no nome desses arquivos (main-AB12CD.js), que muda a cada versão:
        // o navegador pode guardá-los por um ano sem risco de mostrar a versão velha.
        registry.addResourceHandler("/*.js", "/*.css", "/media/**")
                .addResourceLocations(PASTA_DO_SITE)
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());

        // index.html, logo e as páginas do site: o navegador sempre confere se há versão nova.
        registry.addResourceHandler("/**")
                .addResourceLocations(PASTA_DO_SITE)
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new PaginasDoSite());
    }

    /**
     * Endereços como /produtos ou /admin/pedidos não são arquivos: são telas do Angular.
     * Para eles devolve o index.html, e o Angular mostra a tela certa.
     */
    static class PaginasDoSite extends PathResourceResolver {

        @Override
        protected Resource getResource(String caminho, Resource pasta) throws IOException {
            Resource arquivo = caminho.isEmpty() ? null : super.getResource(caminho, pasta);
            if (arquivo != null) {
                return arquivo;
            }
            if (ehTelaDoSite(caminho)) {
                return super.getResource("index.html", pasta);
            }
            return null;
        }

        /** Endereços da API e arquivos que não existem (ex.: /foto.png) continuam dando 404. */
        static boolean ehTelaDoSite(String caminho) {
            if (caminho.equals("api") || caminho.startsWith("api/")) {
                return false;
            }
            String ultimaParte = caminho.substring(caminho.lastIndexOf('/') + 1);
            return !ultimaParte.contains(".");
        }
    }
}
