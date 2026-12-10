package br.com.deliverymds.api.dominio;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "produto_foto")
public class ProdutoFoto {

    @Id
    private Long produtoId;

    @Column(columnDefinition = "bytea")
    private byte[] conteudo;

    private String tipo;

    private Instant atualizadoEm;

    protected ProdutoFoto() {
    }

    public ProdutoFoto(Long produtoId) {
        this.produtoId = produtoId;
    }

    public void substituir(byte[] conteudo, String tipo) {
        this.conteudo = conteudo;
        this.tipo = tipo;
        this.atualizadoEm = Instant.now();
    }

    public Long getProdutoId() { return produtoId; }
    public byte[] getConteudo() { return conteudo; }
    public String getTipo() { return tipo; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
