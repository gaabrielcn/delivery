package br.com.deliverymds.api.web.dto;

import br.com.deliverymds.api.dominio.FormaPagamento;
import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.dominio.PedidoItem;
import br.com.deliverymds.api.dominio.StatusPedido;
import br.com.deliverymds.api.dominio.UnidadeVenda;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record PedidoResponse(
        Long id,
        String codigo,
        StatusPedido status,
        String mensagem,
        String nomeCliente,
        String telefone,
        String cep,
        String logradouro,
        String numero,
        String complemento,
        String bairro,
        String referencia,
        String regiao,
        FormaPagamento formaPagamento,
        BigDecimal trocoPara,
        String observacao,
        List<Item> itens,
        BigDecimal subtotal,
        BigDecimal taxaEntrega,
        BigDecimal total,
        boolean totalAproximado,
        LocalDate dataEntregaPrevista,
        Instant criadoEm,
        Instant atualizadoEm,
        String entregador) {

    public record Item(Long produtoId, String nome, UnidadeVenda unidadeVenda, BigDecimal quantidade,
                       BigDecimal precoUnitario, BigDecimal subtotal) {
        static Item de(PedidoItem i) {
            return new Item(i.getProdutoId(), i.getNomeProduto(), i.getUnidadeVenda(), i.getQuantidade(),
                    i.getPrecoUnitario(), i.getSubtotal());
        }
    }

    public static PedidoResponse de(Pedido p) {
        return new PedidoResponse(p.getId(), p.getCodigo(), p.getStatus(), mensagem(p), p.getNomeCliente(),
                p.getTelefone(), p.getCep(), p.getLogradouro(), p.getNumero(), p.getComplemento(), p.getBairro(),
                p.getReferencia(), p.getRegiao(), p.getFormaPagamento(), p.getTrocoPara(), p.getObservacao(),
                p.getItens().stream().map(Item::de).toList(), p.getSubtotal(), p.getTaxaEntrega(), p.getTotal(),
                p.isTotalAproximado(), p.getDataEntregaPrevista(), p.getCriadoEm(), p.getAtualizadoEm(),
                p.getEntregadorNome());
    }

    private static String mensagem(Pedido p) {
        if (p.getStatus() == StatusPedido.AGUARDANDO_CONFIRMACAO) {
            return "Pedido feito fora do horário de entrega. Ele só poderá ser entregue em "
                    + String.format("%1$td/%1$tm/%1$tY", p.getDataEntregaPrevista())
                    + ". Confirme se deseja aguardar ou cancele o pedido.";
        }
        return null;
    }
}
