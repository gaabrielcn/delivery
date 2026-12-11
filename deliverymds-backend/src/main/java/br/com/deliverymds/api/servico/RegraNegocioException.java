package br.com.deliverymds.api.servico;

/** Pedido ou cadastro que não pode ser aceito por uma regra da loja. */
public class RegraNegocioException extends RuntimeException {
    public RegraNegocioException(String mensagem) {
        super(mensagem);
    }
}
