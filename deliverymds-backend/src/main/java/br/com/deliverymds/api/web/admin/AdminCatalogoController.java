package br.com.deliverymds.api.web.admin;

import br.com.deliverymds.api.dominio.Categoria;
import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.UnidadeVenda;
import br.com.deliverymds.api.repositorio.CategoriaRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import br.com.deliverymds.api.servico.NaoEncontradoException;
import br.com.deliverymds.api.servico.RegraNegocioException;
import br.com.deliverymds.api.web.dto.CategoriaResponse;
import br.com.deliverymds.api.web.dto.ProdutoResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

/**
 * Cadastro de categorias e produtos pelo painel da loja.
 * Produtos não são apagados: são desativados, para manter o histórico dos pedidos.
 */
@RestController
@RequestMapping("/api/admin")
@Transactional
public class AdminCatalogoController {

    private final CategoriaRepository categorias;
    private final ProdutoRepository produtos;

    public AdminCatalogoController(CategoriaRepository categorias, ProdutoRepository produtos) {
        this.categorias = categorias;
        this.produtos = produtos;
    }

    public record CategoriaRequest(@NotBlank(message = "Informe o nome.") @Size(max = 80) String nome,
                                   Integer ordem, Boolean ativa) {
    }

    public record ProdutoRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 120) String nome,
            @Size(max = 500) String descricao,
            @NotNull(message = "Escolha a categoria.") Long categoriaId,
            @NotNull(message = "Informe se é vendido por kg ou unidade.") UnidadeVenda unidadeVenda,
            @NotNull(message = "Informe o preço.") @DecimalMin(value = "0.01", message = "Preço inválido.")
            @Digits(integer = 8, fraction = 2, message = "Preço inválido.") BigDecimal preco,
            @Size(max = 500) @Pattern(regexp = "^(https?://|/).*", message = "Endereço da foto inválido.")
            String fotoUrl,
            Boolean disponivel,
            Boolean ativo) {
    }

    public record DisponibilidadeRequest(@NotNull Boolean disponivel) {
    }

    // ---- Categorias ----

    @GetMapping("/categorias")
    @Transactional(readOnly = true)
    public List<CategoriaResponse> listarCategorias() {
        return categorias.findAllByOrderByOrdemAscNomeAsc().stream().map(CategoriaResponse::de).toList();
    }

    @PostMapping("/categorias")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaResponse criarCategoria(@Valid @RequestBody CategoriaRequest req) {
        String nome = req.nome().trim();
        if (categorias.existsByNomeIgnoreCase(nome)) {
            throw new RegraNegocioException("Já existe uma categoria com esse nome.");
        }
        Categoria categoria = new Categoria(nome, req.ordem() == null ? 0 : req.ordem());
        if (req.ativa() != null) {
            categoria.setAtiva(req.ativa());
        }
        return CategoriaResponse.de(categorias.save(categoria));
    }

    @PutMapping("/categorias/{id}")
    public CategoriaResponse editarCategoria(@PathVariable Long id, @Valid @RequestBody CategoriaRequest req) {
        Categoria categoria = categoria(id);
        String nome = req.nome().trim();
        if (categorias.existsByNomeIgnoreCaseAndIdNot(nome, id)) {
            throw new RegraNegocioException("Já existe uma categoria com esse nome.");
        }
        categoria.setNome(nome);
        if (req.ordem() != null) {
            categoria.setOrdem(req.ordem());
        }
        if (req.ativa() != null) {
            categoria.setAtiva(req.ativa());
        }
        return CategoriaResponse.de(categoria);
    }

    // ---- Produtos ----

    @GetMapping("/produtos")
    @Transactional(readOnly = true)
    public List<ProdutoResponse> listarProdutos() {
        return produtos.listarTodosComCategoria().stream().map(ProdutoResponse::de).toList();
    }

    @GetMapping("/produtos/{id}")
    @Transactional(readOnly = true)
    public ProdutoResponse produto(@PathVariable Long id) {
        return ProdutoResponse.de(buscarProduto(id));
    }

    @PostMapping("/produtos")
    @ResponseStatus(HttpStatus.CREATED)
    public ProdutoResponse criarProduto(@Valid @RequestBody ProdutoRequest req) {
        Produto produto = new Produto(req.nome().trim(), categoria(req.categoriaId()), req.unidadeVenda(),
                req.preco().setScale(2));
        aplicar(produto, req);
        return ProdutoResponse.de(produtos.save(produto));
    }

    @PutMapping("/produtos/{id}")
    public ProdutoResponse editarProduto(@PathVariable Long id, @Valid @RequestBody ProdutoRequest req) {
        Produto produto = buscarProduto(id);
        produto.setNome(req.nome().trim());
        produto.setCategoria(categoria(req.categoriaId()));
        produto.setUnidadeVenda(req.unidadeVenda());
        produto.setPreco(req.preco().setScale(2));
        aplicar(produto, req);
        produtos.flush();
        return ProdutoResponse.de(produto);
    }

    /** Atalho para marcar "em falta" ou "disponível" sem abrir o cadastro inteiro. */
    @PatchMapping("/produtos/{id}/disponibilidade")
    public ProdutoResponse disponibilidade(@PathVariable Long id, @Valid @RequestBody DisponibilidadeRequest req) {
        Produto produto = buscarProduto(id);
        produto.setDisponivel(req.disponivel());
        produtos.flush();
        return ProdutoResponse.de(produto);
    }

    private void aplicar(Produto produto, ProdutoRequest req) {
        produto.setDescricao(req.descricao() == null || req.descricao().isBlank() ? null : req.descricao().trim());
        produto.setFotoUrl(req.fotoUrl() == null || req.fotoUrl().isBlank() ? null : req.fotoUrl().trim());
        if (req.disponivel() != null) {
            produto.setDisponivel(req.disponivel());
        }
        if (req.ativo() != null) {
            produto.setAtivo(req.ativo());
        }
    }

    private Categoria categoria(Long id) {
        return categorias.findById(id).orElseThrow(() -> new NaoEncontradoException("Categoria não encontrada."));
    }

    private Produto buscarProduto(Long id) {
        return produtos.findById(id).orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
    }
}
