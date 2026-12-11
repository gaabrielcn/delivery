package br.com.deliverymds.api.dominio;

import java.util.EnumSet;
import java.util.Set;

public enum StatusPedido {
    /** Feito fora do horário: o cliente precisa confirmar que aceita a entrega no próximo dia útil. */
    AGUARDANDO_CONFIRMACAO,
    RECEBIDO,
    EM_SEPARACAO,
    /** Separado e embalado: aparece para os entregadores. O cliente continua vendo "Em separação". */
    PRONTO_PARA_ENTREGA,
    SAIU_PARA_ENTREGA,
    ENTREGUE,
    CANCELADO;

    private static final Set<StatusPedido> FINAIS = EnumSet.of(ENTREGUE, CANCELADO);

    public boolean isFinal() {
        return FINAIS.contains(this);
    }

    /** Transições que a loja pode fazer pelo painel. */
    public boolean lojaPodeMudarPara(StatusPedido novo) {
        if (isFinal() || novo == this) {
            return false;
        }
        if (novo == CANCELADO) {
            return true;
        }
        return switch (this) {
            case RECEBIDO -> novo == EM_SEPARACAO;
            case EM_SEPARACAO -> novo == PRONTO_PARA_ENTREGA;
            case PRONTO_PARA_ENTREGA -> novo == SAIU_PARA_ENTREGA;
            case SAIU_PARA_ENTREGA -> novo == ENTREGUE;
            default -> false;
        };
    }
}
