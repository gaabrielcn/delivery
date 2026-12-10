package br.com.deliverymds.api.servico;

import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.ProdutoFoto;
import br.com.deliverymds.api.repositorio.ProdutoFotoRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/** Fotos enviadas pelo painel. O site já reduz a imagem antes de enviar; aqui só conferimos tipo e tamanho. */
@Service
public class FotoService {

    public static final int TAMANHO_MAXIMO = 2 * 1024 * 1024;

    private final ProdutoRepository produtos;
    private final ProdutoFotoRepository fotos;

    public FotoService(ProdutoRepository produtos, ProdutoFotoRepository fotos) {
        this.produtos = produtos;
        this.fotos = fotos;
    }

    @Transactional
    public Produto salvar(Long produtoId, byte[] conteudo) {
        Produto produto = produtos.findById(produtoId)
                .orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
        if (conteudo == null || conteudo.length == 0) {
            throw new RegraNegocioException("Escolha uma imagem.");
        }
        if (conteudo.length > TAMANHO_MAXIMO) {
            throw new RegraNegocioException("A imagem é muito grande. O limite é 2 MB.");
        }
        String tipo = tipoDaImagem(conteudo);
        if (tipo == null) {
            throw new RegraNegocioException("Formato não aceito. Envie uma foto JPG, PNG ou WebP.");
        }
        ProdutoFoto foto = fotos.findById(produtoId).orElseGet(() -> new ProdutoFoto(produtoId));
        foto.substituir(conteudo, tipo);
        fotos.save(foto);
        // O "v" muda a cada envio para o navegador não mostrar a foto antiga guardada em cache.
        produto.setFotoUrl("/api/produtos/" + produtoId + "/foto?v=" + foto.getAtualizadoEm().toEpochMilli());
        return produto;
    }

    @Transactional
    public Produto remover(Long produtoId) {
        Produto produto = produtos.findById(produtoId)
                .orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
        fotos.findById(produtoId).ifPresent(fotos::delete);
        produto.setFotoUrl(null);
        return produto;
    }

    @Transactional(readOnly = true)
    public Optional<ProdutoFoto> buscar(Long produtoId) {
        return fotos.findById(produtoId);
    }

    /** Confere a assinatura do arquivo, não a extensão nem o que o navegador diz. */
    static String tipoDaImagem(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
