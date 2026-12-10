package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.dominio.FormaPagamento;
import br.com.deliverymds.api.dominio.Pedido;
import br.com.deliverymds.api.dominio.PedidoItem;
import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.dominio.StatusPedido;
import br.com.deliverymds.api.dominio.UnidadeVenda;
import br.com.deliverymds.api.repositorio.PedidoRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import br.com.deliverymds.api.web.dto.NovoPedidoRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PedidoService {

    private final PedidoRepository pedidos;
    private final ProdutoRepository produtos;
    private final FreteService frete;
    private final HorarioEntregaService horario;

    public PedidoService(PedidoRepository pedidos, ProdutoRepository produtos, FreteService frete,
                         HorarioEntregaService horario) {
        this.pedidos = pedidos;
        this.produtos = produtos;
        this.frete = frete;
        this.horario = horario;
    }

    /** Cria o pedido. Preços e frete são sempre recalculados aqui, nunca vêm do navegador. */
    @Transactional
    public Pedido criar(NovoPedidoRequest req) {
        NovoPedidoRequest.Cliente cliente = req.cliente();
        Pedido pedido = new Pedido();
        pedido.setNomeCliente(cliente.nome().trim());
        pedido.setTelefone(normalizarTelefone(cliente.telefone()));
        pedido.setCep(cliente.cep() == null || cliente.cep().isBlank() ? null : cliente.cep().replace("-", ""));
        pedido.setLogradouro(cliente.logradouro().trim());
        pedido.setNumero(cliente.numero().trim());
        pedido.setComplemento(vazioParaNulo(cliente.complemento()));
        pedido.setBairro(cliente.bairro().trim());
        pedido.setReferencia(vazioParaNulo(cliente.referencia()));
        pedido.setObservacao(vazioParaNulo(req.observacao()));
        pedido.setFormaPagamento(req.formaPagamento());

        RegiaoEntrega regiao = frete.regiaoDoBairro(cliente.bairro());
        pedido.setRegiao(regiao.getNome());

        adicionarItens(pedido, req.itens());

        BigDecimal subtotal = pedido.getItens().stream().map(PedidoItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxa = frete.taxa(regiao, subtotal);
        BigDecimal total = subtotal.add(taxa);
        pedido.setSubtotal(subtotal);
        pedido.setTaxaEntrega(taxa);
        pedido.setTotal(total);
        pedido.setTotalAproximado(pedido.getItens().stream().anyMatch(i -> i.getUnidadeVenda() == UnidadeVenda.KG));

        if (req.trocoPara() != null) {
            if (req.formaPagamento() != FormaPagamento.DINHEIRO) {
                throw new RegraNegocioException("Troco só pode ser informado para pagamento em dinheiro.");
            }
            if (req.trocoPara().compareTo(total) < 0) {
                throw new RegraNegocioException("O valor para troco deve ser maior ou igual ao total do pedido.");
            }
            pedido.setTrocoPara(req.trocoPara().setScale(2, RoundingMode.HALF_UP));
        }

        JanelaEntrega janela = horario.agora();
        pedido.setDataEntregaPrevista(janela.dataEntrega());
        pedido.setStatus(janela.dentroDoHorario() ? StatusPedido.RECEBIDO : StatusPedido.AGUARDANDO_CONFIRMACAO);

        return pedidos.save(pedido);
    }

    private void adicionarItens(Pedido pedido, List<NovoPedidoRequest.Item> itens) {
        Set<Long> ids = new HashSet<>();
        for (NovoPedidoRequest.Item item : itens) {
            if (!ids.add(item.produtoId())) {
                throw new RegraNegocioException("O mesmo produto aparece mais de uma vez no carrinho.");
            }
        }
        Map<Long, Produto> porId = produtos.findAllById(ids).stream()
                .collect(Collectors.toMap(Produto::getId, Function.identity()));

        for (NovoPedidoRequest.Item item : itens) {
            Produto produto = porId.get(item.produtoId());
            if (produto == null || !produto.isAtivo() || !produto.getCategoria().isAtiva()) {
                throw new RegraNegocioException("Um dos produtos do carrinho não está mais à venda.");
            }
            if (!produto.isDisponivel()) {
                throw new RegraNegocioException(produto.getNome() + " está em falta no momento.");
            }
            BigDecimal quantidade = validarQuantidade(produto, item.quantidade());
            BigDecimal subtotal = produto.getPreco().multiply(quantidade).setScale(2, RoundingMode.HALF_UP);
            pedido.adicionarItem(new PedidoItem(produto, quantidade, subtotal));
        }
    }

    private BigDecimal validarQuantidade(Produto produto, BigDecimal quantidade) {
        if (produto.getUnidadeVenda() == UnidadeVenda.UNIDADE) {
            if (quantidade.stripTrailingZeros().scale() > 0) {
                throw new RegraNegocioException(produto.getNome() + " é vendido por unidade: use um número inteiro.");
            }
            return quantidade.setScale(0, RoundingMode.UNNECESSARY).setScale(3);
        }
        return quantidade.setScale(3, RoundingMode.UNNECESSARY);
    }

    @Transactional(readOnly = true)
    public Pedido buscarPorCodigo(String codigo) {
        return pedidos.findByCodigo(codigo)
                .orElseThrow(() -> new NaoEncontradoException("Pedido não encontrado."));
    }

    /** O cliente aceita receber no próximo dia de entrega. */
    @Transactional
    public Pedido confirmarPeloCliente(String codigo) {
        Pedido pedido = buscarPorCodigo(codigo);
        if (pedido.getStatus() != StatusPedido.AGUARDANDO_CONFIRMACAO) {
            throw new RegraNegocioException("Este pedido não está aguardando confirmação.");
        }
        pedido.setStatus(StatusPedido.RECEBIDO);
        return pedido;
    }

    /** O cliente só cancela sozinho enquanto o pedido aguarda confirmação. */
    @Transactional
    public Pedido cancelarPeloCliente(String codigo) {
        Pedido pedido = buscarPorCodigo(codigo);
        if (pedido.getStatus() != StatusPedido.AGUARDANDO_CONFIRMACAO) {
            throw new RegraNegocioException(
                    "Este pedido já foi confirmado. Para cancelar, fale com a loja.");
        }
        pedido.setStatus(StatusPedido.CANCELADO);
        return pedido;
    }

    @Transactional(readOnly = true)
    public List<Pedido> fila(Set<StatusPedido> status) {
        Set<StatusPedido> filtro = status == null || status.isEmpty()
                ? EnumSet.complementOf(EnumSet.of(StatusPedido.ENTREGUE, StatusPedido.CANCELADO))
                : status;
        return pedidos.findByStatusInOrderByCriadoEmAsc(filtro);
    }

    @Transactional(readOnly = true)
    public Pedido buscarPorId(Long id) {
        return pedidos.findWithItensById(id)
                .orElseThrow(() -> new NaoEncontradoException("Pedido não encontrado."));
    }

    @Transactional
    public Pedido mudarStatusPelaLoja(Long id, StatusPedido novo) {
        Pedido pedido = buscarPorId(id);
        if (!pedido.getStatus().lojaPodeMudarPara(novo)) {
            throw new RegraNegocioException(
                    "Não é possível mudar o pedido de " + pedido.getStatus() + " para " + novo + ".");
        }
        pedido.setStatus(novo);
        return pedido;
    }

    static String normalizarTelefone(String telefone) {
        String digitos = telefone.replaceAll("\\D", "");
        if (digitos.startsWith("55") && digitos.length() > 11) {
            digitos = digitos.substring(2);
        }
        if (digitos.length() < 10 || digitos.length() > 11) {
            throw new RegraNegocioException("Telefone inválido. Use DDD + número, por exemplo (31) 98888-7777.");
        }
        return digitos;
    }

    private static String vazioParaNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
