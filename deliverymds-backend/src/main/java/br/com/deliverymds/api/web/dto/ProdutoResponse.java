package br.com.deliverymds.api.web.dto;

import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.UnidadeVenda;

import java.math.BigDecimal;

public record ProdutoResponse(
        Long id,
        String nome,
        String descricao,
        Long categoriaId,
        String categoria,
        UnidadeVenda unidadeVenda,
        BigDecimal preco,
        String fotoUrl,
        boolean disponivel,
        boolean ativo) {

    public static ProdutoResponse de(Produto p) {
        return new ProdutoResponse(p.getId(), p.getNome(), p.getDescricao(), p.getCategoria().getId(),
                p.getCategoria().getNome(), p.getUnidadeVenda(), p.getPreco(), p.getFotoUrl(), p.isDisponivel(),
                p.isAtivo());
    }
}
