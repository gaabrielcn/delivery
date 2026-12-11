package br.com.deliverymds.api.web;

import br.com.deliverymds.api.dominio.Bairro;
import br.com.deliverymds.api.repositorio.CategoriaRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import br.com.deliverymds.api.servico.NaoEncontradoException;
import br.com.deliverymds.api.web.dto.CategoriaResponse;
import br.com.deliverymds.api.web.dto.ProdutoResponse;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Vitrine pública: o que o cliente vê. */
@RestController
@RequestMapping("/api")
public class CatalogoController {

    private final CategoriaRepository categorias;
    private final ProdutoRepository produtos;

    public CatalogoController(CategoriaRepository categorias, ProdutoRepository produtos) {
        this.categorias = categorias;
        this.produtos = produtos;
    }

    @GetMapping("/categorias")
    public List<CategoriaResponse> categorias() {
        return categorias.findByAtivaTrueOrderByOrdemAscNomeAsc().stream().map(CategoriaResponse::de).toList();
    }

    @GetMapping("/produtos")
    @Transactional(readOnly = true)
    public List<ProdutoResponse> produtos(@RequestParam(required = false) Long categoriaId,
                                          @RequestParam(required = false) String busca) {
        // Busca sem diferenciar acentos: "maca" encontra "Maçã". O catálogo é pequeno, então filtra aqui.
        String termo = busca == null || busca.isBlank() ? null : Bairro.chaveDe(busca);
        return produtos.buscarVitrine(categoriaId).stream()
                .filter(p -> termo == null || Bairro.chaveDe(p.getNome()).contains(termo))
                .map(ProdutoResponse::de)
                .toList();
    }

    @GetMapping("/produtos/{id}")
    @Transactional(readOnly = true)
    public ProdutoResponse produto(@PathVariable Long id) {
        return produtos.findById(id)
                .filter(p -> p.isAtivo() && p.getCategoria().isAtiva())
                .map(ProdutoResponse::de)
                .orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
    }
}
