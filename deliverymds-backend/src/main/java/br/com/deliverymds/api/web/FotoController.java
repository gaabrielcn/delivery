package br.com.deliverymds.api.web;

import br.com.deliverymds.api.servico.FotoService;
import br.com.deliverymds.api.web.dto.ProdutoResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
public class FotoController {

    private final FotoService fotos;

    public FotoController(FotoService fotos) {
        this.fotos = fotos;
    }

    /** Público: a foto que aparece na vitrine. */
    @GetMapping("/api/produtos/{id}/foto")
    public ResponseEntity<byte[]> foto(@PathVariable Long id) {
        return fotos.buscar(id)
                .map(f -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(f.getTipo()))
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
                        .body(f.getConteudo()))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Painel: envia a imagem no corpo da requisição (Content-Type image/jpeg, image/png ou image/webp). */
    @PutMapping(path = "/api/admin/produtos/{id}/foto",
            consumes = {MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE, "image/webp",
                    MediaType.APPLICATION_OCTET_STREAM_VALUE})
    @Transactional
    public ProdutoResponse enviar(@PathVariable Long id, @RequestBody byte[] conteudo) {
        return ProdutoResponse.de(fotos.salvar(id, conteudo));
    }

    @DeleteMapping("/api/admin/produtos/{id}/foto")
    @Transactional
    public ProdutoResponse remover(@PathVariable Long id) {
        return ProdutoResponse.de(fotos.remover(id));
    }
}
