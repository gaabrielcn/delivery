package br.com.deliverymds.api.dominio;

import org.junit.jupiter.api.Test;

import static br.com.deliverymds.api.dominio.StatusPedido.*;
import static org.assertj.core.api.Assertions.assertThat;

class StatusPedidoTest {

    @Test
    void lojaAvancaUmPassoPorVez() {
        assertThat(RECEBIDO.lojaPodeMudarPara(EM_SEPARACAO)).isTrue();
        assertThat(EM_SEPARACAO.lojaPodeMudarPara(PRONTO_PARA_ENTREGA)).isTrue();
        assertThat(EM_SEPARACAO.lojaPodeMudarPara(SAIU_PARA_ENTREGA)).isFalse();
        assertThat(PRONTO_PARA_ENTREGA.lojaPodeMudarPara(SAIU_PARA_ENTREGA)).isTrue();
        assertThat(PRONTO_PARA_ENTREGA.lojaPodeMudarPara(CANCELADO)).isTrue();
        assertThat(SAIU_PARA_ENTREGA.lojaPodeMudarPara(ENTREGUE)).isTrue();
        assertThat(RECEBIDO.lojaPodeMudarPara(ENTREGUE)).isFalse();
        assertThat(EM_SEPARACAO.lojaPodeMudarPara(RECEBIDO)).isFalse();
    }

    @Test
    void pedidoAguardandoClienteSoPodeSerCanceladoPelaLoja() {
        assertThat(AGUARDANDO_CONFIRMACAO.lojaPodeMudarPara(RECEBIDO)).isFalse();
        assertThat(AGUARDANDO_CONFIRMACAO.lojaPodeMudarPara(CANCELADO)).isTrue();
    }

    @Test
    void pedidosFinalizadosNaoMudam() {
        assertThat(ENTREGUE.lojaPodeMudarPara(CANCELADO)).isFalse();
        assertThat(CANCELADO.lojaPodeMudarPara(RECEBIDO)).isFalse();
    }
}
