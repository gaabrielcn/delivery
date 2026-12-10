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
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
public class Produto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    private String descricao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id")
    private Categoria categoria;

    @Enumerated(EnumType.STRING)
    private UnidadeVenda unidadeVenda;

    private BigDecimal preco;

    private String fotoUrl;

    /** false = "em falta": aparece na vitrine, mas não pode ser comprado. */
    private boolean disponivel = true;

    /** false = removido da loja (não aparece para o cliente). */
    private boolean ativo = true;

    private Instant criadoEm;

    private Instant atualizadoEm;

    protected Produto() {
    }

    public Produto(String nome, Categoria categoria, UnidadeVenda unidadeVenda, BigDecimal preco) {
        this.nome = nome;
        this.categoria = categoria;
        this.unidadeVenda = unidadeVenda;
        this.preco = preco;
    }

    @PrePersist
    void antesDeCriar() {
        criadoEm = Instant.now();
        atualizadoEm = criadoEm;
    }

    @PreUpdate
    void antesDeAtualizar() {
        atualizadoEm = Instant.now();
    }

    public boolean podeSerComprado() {
        return ativo && disponivel && categoria.isAtiva();
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public Categoria getCategoria() { return categoria; }
    public void setCategoria(Categoria categoria) { this.categoria = categoria; }
    public UnidadeVenda getUnidadeVenda() { return unidadeVenda; }
    public void setUnidadeVenda(UnidadeVenda unidadeVenda) { this.unidadeVenda = unidadeVenda; }
    public BigDecimal getPreco() { return preco; }
    public void setPreco(BigDecimal preco) { this.preco = preco; }
    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }
    public boolean isDisponivel() { return disponivel; }
    public void setDisponivel(boolean disponivel) { this.disponivel = disponivel; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
