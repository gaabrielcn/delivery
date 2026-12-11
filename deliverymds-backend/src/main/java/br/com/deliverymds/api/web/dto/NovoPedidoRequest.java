package br.com.deliverymds.api.web.dto;

import br.com.deliverymds.api.dominio.FormaPagamento;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record NovoPedidoRequest(
        @NotNull(message = "Informe os dados de entrega.") @Valid Cliente cliente,
        @NotEmpty(message = "O carrinho está vazio.") @Size(max = 60, message = "Máximo de 60 itens por pedido.")
        List<@Valid Item> itens,
        @NotNull(message = "Escolha a forma de pagamento.") FormaPagamento formaPagamento,
        @DecimalMin(value = "0.01", message = "Valor do troco inválido.") @Digits(integer = 8, fraction = 2)
        BigDecimal trocoPara,
        @Size(max = 500, message = "Observação muito longa.") String observacao) {

    public record Cliente(
            @NotBlank(message = "Informe seu nome.") @Size(max = 120) String nome,
            @NotBlank(message = "Informe seu telefone.") String telefone,
            @Pattern(regexp = "^\\d{5}-?\\d{3}$", message = "CEP inválido.") String cep,
            @NotBlank(message = "Informe a rua.") @Size(max = 160) String logradouro,
            @NotBlank(message = "Informe o número.") @Size(max = 20) String numero,
            @Size(max = 120) String complemento,
            @NotBlank(message = "Informe o bairro.") @Size(max = 120) String bairro,
            @Size(max = 200) String referencia) {
    }

    public record Item(
            @NotNull(message = "Produto não informado.") Long produtoId,
            @NotNull(message = "Informe a quantidade.")
            @DecimalMin(value = "0.001", message = "A quantidade deve ser maior que zero.")
            @DecimalMax(value = "999", message = "Quantidade muito alta.")
            @Digits(integer = 3, fraction = 3, message = "Quantidade inválida.")
            BigDecimal quantidade) {
    }
}
