package br.com.deliverymds.api.dominio;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "regiao_entrega")
public class RegiaoEntrega {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;

    private BigDecimal taxaEntrega;

    /** Compras a partir deste valor não pagam entrega. Vazio = nunca é grátis. */
    private BigDecimal valorMinimoFreteGratis;

    /** false = a loja não entrega nessa região. */
    private boolean atendida = true;

    @OneToMany(mappedBy = "regiao", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("nome")
    private List<Bairro> bairros = new ArrayList<>();

    protected RegiaoEntrega() {
    }

    public RegiaoEntrega(String nome, BigDecimal taxaEntrega, BigDecimal valorMinimoFreteGratis) {
        this.nome = nome;
        this.taxaEntrega = taxaEntrega;
        this.valorMinimoFreteGratis = valorMinimoFreteGratis;
    }

    public BigDecimal calcularTaxa(BigDecimal subtotal) {
        if (valorMinimoFreteGratis != null && subtotal.compareTo(valorMinimoFreteGratis) >= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return taxaEntrega;
    }

    public void adicionarBairro(String nomeBairro) {
        bairros.add(new Bairro(nomeBairro, this));
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public BigDecimal getTaxaEntrega() { return taxaEntrega; }
    public void setTaxaEntrega(BigDecimal taxaEntrega) { this.taxaEntrega = taxaEntrega; }
    public BigDecimal getValorMinimoFreteGratis() { return valorMinimoFreteGratis; }
    public void setValorMinimoFreteGratis(BigDecimal v) { this.valorMinimoFreteGratis = v; }
    public boolean isAtendida() { return atendida; }
    public void setAtendida(boolean atendida) { this.atendida = atendida; }
    public List<Bairro> getBairros() { return bairros; }
}
