package br.com.deliverymds.api.dominio;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

import java.text.Normalizer;
import java.util.Locale;

@Entity
public class Bairro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    /** Nome sem acentos e em minúsculas, para comparar "São Lucas" com "sao lucas". */
    private String chave;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "regiao_id")
    private RegiaoEntrega regiao;

    protected Bairro() {
    }

    Bairro(String nome, RegiaoEntrega regiao) {
        this.nome = nome.trim();
        this.chave = chaveDe(nome);
        this.regiao = regiao;
    }

    public static String chaveDe(String nome) {
        String semAcento = Normalizer.normalize(nome.trim(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public String getChave() { return chave; }
    public RegiaoEntrega getRegiao() { return regiao; }
}
