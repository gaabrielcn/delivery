package br.com.deliverymds.api.dominio;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "pedido_item")
public class PedidoItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id")
    private Pedido pedido;

    private Long produtoId;

    /** Nome, unidade e preço copiados do produto no momento da compra. */
    private String nomeProduto;

    @Enumerated(EnumType.STRING)
    private UnidadeVenda unidadeVenda;

    private BigDecimal quantidade;
    private BigDecimal precoUnitario;
    private BigDecimal subtotal;

    protected PedidoItem() {
    }

    public PedidoItem(Produto produto, BigDecimal quantidade, BigDecimal subtotal) {
        this.produtoId = produto.getId();
        this.nomeProduto = produto.getNome();
        this.unidadeVenda = produto.getUnidadeVenda();
        this.precoUnitario = produto.getPreco();
        this.quantidade = quantidade;
        this.subtotal = subtotal;
    }

    void setPedido(Pedido pedido) { this.pedido = pedido; }

    public Long getId() { return id; }
    public Long getProdutoId() { return produtoId; }
    public String getNomeProduto() { return nomeProduto; }
    public UnidadeVenda getUnidadeVenda() { return unidadeVenda; }
    public BigDecimal getQuantidade() { return quantidade; }
    public BigDecimal getPrecoUnitario() { return precoUnitario; }
    public BigDecimal getSubtotal() { return subtotal; }
}
