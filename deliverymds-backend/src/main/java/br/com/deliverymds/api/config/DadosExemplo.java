package br.com.deliverymds.api.config;

import br.com.deliverymds.api.dominio.Categoria;
import br.com.deliverymds.api.dominio.Papel;
import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.dominio.UnidadeVenda;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.CategoriaRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import br.com.deliverymds.api.repositorio.RegiaoEntregaRepository;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Dados de exemplo para testar no computador. Só roda com app.dados-exemplo=true (perfil dev)
 * e só quando o banco está vazio. Nunca é usado em produção.
 */
@Component
@Order(1)
@ConditionalOnProperty(name = "app.dados-exemplo", havingValue = "true")
public class DadosExemplo implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DadosExemplo.class);

    private final CategoriaRepository categorias;
    private final ProdutoRepository produtos;
    private final RegiaoEntregaRepository regioes;
    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;

    public DadosExemplo(CategoriaRepository categorias, ProdutoRepository produtos, RegiaoEntregaRepository regioes,
                        UsuarioRepository usuarios, PasswordEncoder codificador) {
        this.categorias = categorias;
        this.produtos = produtos;
        this.regioes = regioes;
        this.usuarios = usuarios;
        this.codificador = codificador;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categorias.count() == 0) {
            criarCatalogo();
        }
        if (regioes.count() == 0) {
            criarRegioes();
        }
        if (usuarios.count() == 0) {
            usuarios.save(new Usuario("Dono (exemplo)", "dono@exemplo.com", codificador.encode("dono12345"),
                    Papel.DONO));
            usuarios.save(new Usuario("Administrador (exemplo)", "admin@exemplo.com",
                    codificador.encode("admin12345"), Papel.ADMINISTRADOR));
            log.info("Logins de exemplo: dono@exemplo.com / dono12345 e admin@exemplo.com / admin12345");
        }
        if (!usuarios.existsByPapel(Papel.ENTREGADOR)) {
            usuarios.save(new Usuario("Entregador (exemplo)", "entregador@exemplo.com",
                    codificador.encode("entrega123"), Papel.ENTREGADOR));
            log.info("Login de exemplo do entregador: entregador@exemplo.com / entrega123");
        }
    }

    private void criarCatalogo() {
        Categoria frutas = categorias.save(new Categoria("Frutas", 1));
        Categoria legumes = categorias.save(new Categoria("Legumes", 2));
        Categoria verduras = categorias.save(new Categoria("Verduras", 3));
        Categoria ovos = categorias.save(new Categoria("Ovos", 4));

        produtos.saveAll(List.of(
                produto("Banana prata", frutas, UnidadeVenda.KG, "6.99"),
                produto("Maçã gala", frutas, UnidadeVenda.KG, "9.90"),
                produto("Mamão formosa", frutas, UnidadeVenda.KG, "7.49"),
                produto("Abacaxi pérola", frutas, UnidadeVenda.UNIDADE, "8.00"),
                produto("Tomate", legumes, UnidadeVenda.KG, "8.49"),
                produto("Batata inglesa", legumes, UnidadeVenda.KG, "5.99"),
                produto("Cenoura", legumes, UnidadeVenda.KG, "4.99"),
                produto("Alface crespa", verduras, UnidadeVenda.UNIDADE, "3.50"),
                produto("Couve (maço)", verduras, UnidadeVenda.UNIDADE, "4.00"),
                produto("Ovos brancos (dúzia)", ovos, UnidadeVenda.UNIDADE, "12.90")));

        Produto emFalta = produto("Morango (bandeja)", frutas, UnidadeVenda.UNIDADE, "9.00");
        emFalta.setDisponivel(false);
        produtos.save(emFalta);
    }

    private void criarRegioes() {
        RegiaoEntrega centroSul = new RegiaoEntrega("Centro-Sul (exemplo)", new BigDecimal("8.00"),
                new BigDecimal("50.00"));
        List.of("Savassi", "Funcionários", "Lourdes", "Santo Agostinho", "Serra", "Sion", "Centro")
                .forEach(centroSul::adicionarBairro);

        RegiaoEntrega leste = new RegiaoEntrega("Leste (exemplo)", new BigDecimal("8.00"), new BigDecimal("50.00"));
        List.of("Santa Tereza", "Floresta", "Sagrada Família", "Horto", "Santa Efigênia", "Pompeia")
                .forEach(leste::adicionarBairro);

        regioes.saveAll(List.of(centroSul, leste));
    }

    private static Produto produto(String nome, Categoria categoria, UnidadeVenda unidade, String preco) {
        return new Produto(nome, categoria, unidade, new BigDecimal(preco));
    }
}
