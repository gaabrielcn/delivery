package br.com.deliverymds.api;

import br.com.deliverymds.api.dominio.Categoria;
import br.com.deliverymds.api.dominio.Papel;
import br.com.deliverymds.api.dominio.Produto;
import br.com.deliverymds.api.dominio.RegiaoEntrega;
import br.com.deliverymds.api.dominio.UnidadeVenda;
import br.com.deliverymds.api.dominio.Usuario;
import br.com.deliverymds.api.repositorio.CategoriaRepository;
import br.com.deliverymds.api.repositorio.PedidoRepository;
import br.com.deliverymds.api.repositorio.ProdutoRepository;
import br.com.deliverymds.api.repositorio.RegiaoEntregaRepository;
import br.com.deliverymds.api.repositorio.UsuarioRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegracaoTest {

    static final ZoneId BH = ZoneId.of("America/Sao_Paulo");
    // Segunda-feira, 10h: dentro do horário. Segunda, 18h: fora.
    static final LocalDateTime DENTRO = LocalDateTime.of(2026, 12, 7, 10, 0);
    static final LocalDateTime FORA = LocalDateTime.of(2026, 12, 7, 18, 0);

    @TestConfiguration
    static class Relogio {
        @Bean
        @Primary
        RelogioAjustavel relogioAjustavel() {
            return new RelogioAjustavel(BH);
        }
    }

    @Autowired MockMvc mvc;
    @Autowired RelogioAjustavel relogio;
    @Autowired PedidoRepository pedidos;
    @Autowired br.com.deliverymds.api.repositorio.ProdutoFotoRepository fotos;
    @Autowired ProdutoRepository produtos;
    @Autowired CategoriaRepository categorias;
    @Autowired RegiaoEntregaRepository regioes;
    @Autowired UsuarioRepository usuarios;
    @Autowired PasswordEncoder codificador;

    Produto banana;
    Produto abacaxi;
    Produto morango;

    @BeforeEach
    void prepararDados() {
        pedidos.deleteAll();
        fotos.deleteAll();
        produtos.deleteAll();
        categorias.deleteAll();
        regioes.deleteAll();
        usuarios.deleteAll();

        Categoria frutas = categorias.save(new Categoria("Frutas", 1));
        banana = produtos.save(new Produto("Banana prata", frutas, UnidadeVenda.KG, new BigDecimal("6.99")));
        abacaxi = produtos.save(new Produto("Abacaxi", frutas, UnidadeVenda.UNIDADE, new BigDecimal("8.00")));
        Produto m = new Produto("Morango", frutas, UnidadeVenda.UNIDADE, new BigDecimal("9.00"));
        m.setDisponivel(false);
        morango = produtos.save(m);

        RegiaoEntrega perto = new RegiaoEntrega("Centro-Sul", new BigDecimal("8.00"), new BigDecimal("50.00"));
        perto.adicionarBairro("Savassi");
        RegiaoEntrega longe = new RegiaoEntrega("Longe", new BigDecimal("15.00"), null);
        longe.adicionarBairro("Venda Nova");
        RegiaoEntrega bloqueada = new RegiaoEntrega("Bloqueada", new BigDecimal("0.00"), null);
        bloqueada.setAtendida(false);
        bloqueada.adicionarBairro("Barreiro");
        regioes.save(perto);
        regioes.save(longe);
        regioes.save(bloqueada);

        usuarios.save(new Usuario("Admin", "admin@teste.com", codificador.encode("senha12345"), Papel.ADMINISTRADOR));

        relogio.definir(DENTRO.atZone(BH));
    }

    // ---------- Vitrine ----------

    @Test
    void vitrineMostraProdutosEBuscaIgnoraAcentos() throws Exception {
        mvc.perform(get("/api/produtos")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/produtos").param("busca", "ABACAXÍ"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Abacaxi"));
    }

    @Test
    void bairrosListadosSoOsAtendidos() throws Exception {
        mvc.perform(get("/api/entrega/bairros"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].bairro").value("Savassi"));
    }

    @Test
    void siteNoNavegadorPodeChamarAApi() throws Exception {
        mvc.perform(get("/api/produtos").header("Origin", "http://localhost:4200"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
        mvc.perform(options("/api/admin/pedidos").header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "PATCH")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isOk());
    }

    // ---------- Pedido do cliente ----------

    @Test
    void pedidoDentroDoHorarioCalculaPrecoEFreteNoServidor() throws Exception {
        // 1,5 kg de banana (10,49) + 2 abacaxis (16,00) = 26,49 + frete 8,00
        criarPedido("Savassi", item(banana, "1.5") + "," + item(abacaxi, "2"), "PIX", null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.subtotal").value(26.49))
                .andExpect(jsonPath("$.taxaEntrega").value(8.00))
                .andExpect(jsonPath("$.total").value(34.49))
                .andExpect(jsonPath("$.totalAproximado").value(true))
                .andExpect(jsonPath("$.dataEntregaPrevista").value("2026-12-07"))
                .andExpect(jsonPath("$.telefone").value("31988887777"));
    }

    @Test
    void freteGratisAPartirDoValorMinimoNaRegiaoProxima() throws Exception {
        criarPedido("savassi", item(abacaxi, "7"), "CARTAO", null) // 56,00
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taxaEntrega").value(0))
                .andExpect(jsonPath("$.total").value(56.00))
                .andExpect(jsonPath("$.totalAproximado").value(false));
    }

    @Test
    void regiaoLongeSemprePagaTaxa() throws Exception {
        criarPedido("Venda Nova", item(abacaxi, "10"), "PIX", null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taxaEntrega").value(15.00));
    }

    @Test
    void recusaBairroNaoAtendidoOuBloqueado() throws Exception {
        criarPedido("Pampulha", item(abacaxi, "1"), "PIX", null).andExpect(status().isUnprocessableContent());
        criarPedido("Barreiro", item(abacaxi, "1"), "PIX", null).andExpect(status().isUnprocessableContent());
    }

    @Test
    void recusaProdutoEmFaltaEUnidadeFracionada() throws Exception {
        criarPedido("Savassi", item(morango, "1"), "PIX", null)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Morango está em falta no momento."));
        criarPedido("Savassi", item(abacaxi, "1.5"), "PIX", null).andExpect(status().isUnprocessableContent());
    }

    @Test
    void validaDadosDoCliente() throws Exception {
        mvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("""
                        {"cliente":{"nome":"","telefone":"31988887777","logradouro":"Rua A","numero":"1","bairro":"Savassi"},
                         "itens":[], "formaPagamento":"PIX"}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['cliente.nome']").value("Informe seu nome."))
                .andExpect(jsonPath("$.campos.itens").value("O carrinho está vazio."));
    }

    @Test
    void trocoPrecisaCobrirOTotal() throws Exception {
        criarPedido("Savassi", item(abacaxi, "2"), "DINHEIRO", "10").andExpect(status().isUnprocessableContent());
        criarPedido("Savassi", item(abacaxi, "2"), "DINHEIRO", "50")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.trocoPara").value(50.00));
    }

    @Test
    void pedidoForaDoHorarioAguardaClienteAceitarOuCancelar() throws Exception {
        relogio.definir(FORA.atZone(BH));

        String codigo = codigo(criarPedido("Savassi", item(abacaxi, "1"), "PIX", null)
                .andExpect(jsonPath("$.status").value("AGUARDANDO_CONFIRMACAO"))
                .andExpect(jsonPath("$.dataEntregaPrevista").value("2026-12-08"))
                .andExpect(jsonPath("$.mensagem").isNotEmpty()));
        mvc.perform(post("/api/pedidos/{c}/confirmar", codigo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RECEBIDO"));
        mvc.perform(post("/api/pedidos/{c}/cancelar", codigo)).andExpect(status().isUnprocessableContent());

        String outro = codigo(criarPedido("Savassi", item(abacaxi, "1"), "PIX", null));
        mvc.perform(post("/api/pedidos/{c}/cancelar", outro))
                .andExpect(jsonPath("$.status").value("CANCELADO"));
        mvc.perform(get("/api/pedidos/{c}", outro)).andExpect(jsonPath("$.status").value("CANCELADO"));
    }

    @Test
    void pedidoInexistente() throws Exception {
        mvc.perform(get("/api/pedidos/nao-existe")).andExpect(status().isNotFound());
    }

    // ---------- Painel da loja ----------

    @Test
    void painelExigeLogin() throws Exception {
        mvc.perform(get("/api/admin/pedidos")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@teste.com\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void lojaAcompanhaFilaEMudaStatus() throws Exception {
        String token = entrar();
        String codigo = codigo(criarPedido("Savassi", item(abacaxi, "1"), "PIX", null));
        Long id = pedidos.findByCodigo(codigo).orElseThrow().getId();

        mvc.perform(get("/api/admin/pedidos").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mudarStatus(token, id, "ENTREGUE").andExpect(status().isUnprocessableContent());
        mudarStatus(token, id, "EM_SEPARACAO").andExpect(jsonPath("$.status").value("EM_SEPARACAO"));
        mudarStatus(token, id, "SAIU_PARA_ENTREGA").andExpect(status().isUnprocessableContent());
        mudarStatus(token, id, "PRONTO_PARA_ENTREGA").andExpect(status().isOk());
        // A loja também pode marcar a saída pelo painel (sem entregador ligado ao pedido).
        mudarStatus(token, id, "SAIU_PARA_ENTREGA").andExpect(jsonPath("$.entregador").doesNotExist());
        mudarStatus(token, id, "ENTREGUE").andExpect(status().isOk());

        // Entregue sai da fila padrão.
        mvc.perform(get("/api/admin/pedidos").header("Authorization", token))
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/admin/pedidos").param("status", "ENTREGUE").header("Authorization", token))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void lojaCadastraProdutoEMarcaEmFalta() throws Exception {
        String token = entrar();
        Long categoriaId = categorias.findAll().getFirst().getId();
        String resposta = mvc.perform(post("/api/admin/produtos").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"nome":"Laranja pera","categoriaId":%d,"unidadeVenda":"KG","preco":4.5}
                                """.formatted(categoriaId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.preco").value(4.50))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(resposta, "$.id");

        mvc.perform(patch("/api/admin/produtos/{id}/disponibilidade", id).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"disponivel\":false}"))
                .andExpect(jsonPath("$.disponivel").value(false));
    }

    @Test
    void bairroNaoPodeEstarEmDuasRegioes() throws Exception {
        String token = entrar();
        Long longe = regioes.findAll().stream().filter(r -> r.getNome().equals("Longe")).findFirst()
                .orElseThrow().getId();
        mvc.perform(put("/api/admin/regioes/{id}", longe).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"nome":"Longe","taxaEntrega":15,"atendida":true,"bairros":["Venda Nova","SAVASSI"]}
                                """))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(put("/api/admin/regioes/{id}", longe).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"nome":"Longe","taxaEntrega":12,"atendida":true,"bairros":["Venda Nova","Pampulha"]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bairros.length()").value(2));
        criarPedido("Pampulha", item(abacaxi, "1"), "PIX", null)
                .andExpect(jsonPath("$.taxaEntrega").value(12.00));
    }

    @Test
    void lojaEnviaFotoEClienteVe() throws Exception {
        String token = entrar();
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};

        mvc.perform(put("/api/admin/produtos/{id}/foto", banana.getId()).contentType(MediaType.IMAGE_JPEG)
                        .content(jpeg))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/admin/produtos/{id}/foto", banana.getId()).header("Authorization", token)
                        .contentType(MediaType.IMAGE_JPEG).content("isto não é imagem".getBytes()))
                .andExpect(status().isUnprocessableContent());

        String resposta = mvc.perform(put("/api/admin/produtos/{id}/foto", banana.getId())
                        .header("Authorization", token).contentType(MediaType.IMAGE_JPEG).content(jpeg))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(resposta, "$.fotoUrl");
        org.assertj.core.api.Assertions.assertThat(url).startsWith("/api/produtos/" + banana.getId() + "/foto?v=");

        mvc.perform(get("/api/produtos/{id}/foto", banana.getId()))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().bytes(jpeg));

        mvc.perform(delete("/api/admin/produtos/{id}/foto", banana.getId()).header("Authorization", token))
                .andExpect(jsonPath("$.fotoUrl").doesNotExist());
        mvc.perform(get("/api/produtos/{id}/foto", banana.getId())).andExpect(status().isNotFound());
    }

    @Test
    void trocaDeSenha() throws Exception {
        String token = entrar();
        mvc.perform(put("/api/auth/senha").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"errada\",\"novaSenha\":\"novaSenha123\"}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(put("/api/auth/senha").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"senha12345\",\"novaSenha\":\"curta\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/auth/senha").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"senha12345\",\"novaSenha\":\"novaSenha123\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@teste.com\",\"senha\":\"novaSenha123\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void bloqueiaDepoisDeCincoSenhasErradas() throws Exception {
        usuarios.save(new Usuario("Outro", "outro@teste.com", codificador.encode("senha12345"), Papel.DONO));
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"outro@teste.com\",\"senha\":\"errada\"}"))
                    .andExpect(status().isUnauthorized());
        }
        // Mesmo com a senha certa, fica bloqueado por um tempo.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"outro@teste.com\",\"senha\":\"senha12345\"}"))
                .andExpect(status().isTooManyRequests());
        relogio.definir(DENTRO.plusMinutes(16).atZone(BH));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"outro@teste.com\",\"senha\":\"senha12345\"}"))
                .andExpect(status().isOk());
    }

    // ---------- Equipe (logins do painel) ----------

    @Test
    void donoCriaAdministradorQueEntraNoPainel() throws Exception {
        String dono = entrarComoDono();
        mvc.perform(post("/api/admin/usuarios").header("Authorization", dono).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"João\",\"email\":\"Joao@Loja.com\",\"senha\":\"joao12345\",\"cargo\":\"ADMINISTRADOR\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("joao@loja.com"))
                .andExpect(jsonPath("$.papel").value("ADMINISTRADOR"));
        mvc.perform(get("/api/admin/usuarios").header("Authorization", dono))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].papel").value("DONO"))
                .andExpect(jsonPath("$[0].voce").value(true));
        String joao = entrarComo("joao@loja.com", "joao12345");
        mvc.perform(get("/api/admin/pedidos").header("Authorization", joao)).andExpect(status().isOk());
        // E-mail repetido e senha curta são recusados.
        mvc.perform(post("/api/admin/usuarios").header("Authorization", dono).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Outro\",\"email\":\"JOAO@loja.com\",\"senha\":\"outra12345\",\"cargo\":\"ENTREGADOR\"}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(post("/api/admin/usuarios").header("Authorization", dono).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Outro\",\"email\":\"outro@loja.com\",\"senha\":\"curta\",\"cargo\":\"ENTREGADOR\"}"))
                .andExpect(status().isBadRequest());
        // Sem cargo, ou tentando criar outro dono, é recusado.
        mvc.perform(post("/api/admin/usuarios").header("Authorization", dono).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Outro\",\"email\":\"outro@loja.com\",\"senha\":\"outra12345\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/admin/usuarios").header("Authorization", dono).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Outro\",\"email\":\"outro@loja.com\",\"senha\":\"outra12345\",\"cargo\":\"DONO\"}"))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void administradorNaoMexeNaEquipe() throws Exception {
        String admin = entrar();
        mvc.perform(get("/api/admin/usuarios").header("Authorization", admin)).andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/usuarios").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"X\",\"email\":\"x@loja.com\",\"senha\":\"senha12345\",\"cargo\":\"ENTREGADOR\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void donoDefineNovaSenhaDoAdministradorMesmoBloqueado() throws Exception {
        String dono = entrarComoDono();
        Long adminId = usuarios.findByEmailIgnoreCase("admin@teste.com").orElseThrow().getId();
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"admin@teste.com\",\"senha\":\"esqueci\"}"));
        }
        mvc.perform(put("/api/admin/usuarios/{id}/senha", adminId).header("Authorization", dono)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"senha\":\"recomeco123\"}"))
                .andExpect(status().isNoContent());
        entrarComo("admin@teste.com", "recomeco123");
    }

    @Test
    void removerAdministradorCortaOAcessoNaHora() throws Exception {
        String dono = entrarComoDono();
        String admin = entrar();
        Long adminId = usuarios.findByEmailIgnoreCase("admin@teste.com").orElseThrow().getId();
        mvc.perform(delete("/api/admin/usuarios/{id}", adminId).header("Authorization", dono))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/pedidos").header("Authorization", admin)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@teste.com\",\"senha\":\"senha12345\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginDoDonoNaoPodeSerRemovidoNemTerSenhaTrocadaPelaEquipe() throws Exception {
        String dono = entrarComoDono();
        Long donoId = usuarios.findByEmailIgnoreCase("dona@teste.com").orElseThrow().getId();
        mvc.perform(delete("/api/admin/usuarios/{id}", donoId).header("Authorization", dono))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(put("/api/admin/usuarios/{id}/senha", donoId).header("Authorization", dono)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"senha\":\"outra12345\"}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(delete("/api/admin/usuarios/{id}", 999999).header("Authorization", dono))
                .andExpect(status().isNotFound());
    }

    // ---------- Entregador ----------

    @Test
    void entregadorSoVeAsEntregasEALojaNaoVeATelaDele() throws Exception {
        String entregador = criarEntregador("Zé", "ze@loja.com");
        mvc.perform(get("/api/admin/pedidos").header("Authorization", entregador)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/produtos").header("Authorization", entregador)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/eu").header("Authorization", entregador))
                .andExpect(jsonPath("$.papel").value("ENTREGADOR"));
        mvc.perform(get("/api/entregas").header("Authorization", entrar())).andExpect(status().isForbidden());
    }

    @Test
    void entregadorPegaPedidoProntoSaiEEntrega() throws Exception {
        String loja = entrar();
        String ze = criarEntregador("Zé", "ze@loja.com");
        String bia = criarEntregador("Bia", "bia@loja.com");
        String codigo = codigo(criarPedido("Savassi", item(abacaxi, "1"), "DINHEIRO", "50"));
        Long id = pedidos.findByCodigo(codigo).orElseThrow().getId();

        // Em separação ainda não aparece para o entregador.
        mudarStatus(loja, id, "EM_SEPARACAO");
        mvc.perform(get("/api/entregas").header("Authorization", ze)).andExpect(jsonPath("$.prontos.length()").value(0));
        mvc.perform(post("/api/entregas/{id}/sair", id).header("Authorization", ze))
                .andExpect(status().isUnprocessableContent());

        // Pronto para entrega: aparece para todos os entregadores.
        mudarStatus(loja, id, "PRONTO_PARA_ENTREGA");
        mvc.perform(get("/api/entregas").header("Authorization", bia))
                .andExpect(jsonPath("$.prontos.length()").value(1))
                .andExpect(jsonPath("$.prontos[0].trocoPara").value(50));
        // Para o cliente o pedido continua aparecendo (o site mostra como "em separação").
        mvc.perform(get("/api/pedidos/{codigo}", codigo)).andExpect(jsonPath("$.status").value("PRONTO_PARA_ENTREGA"));

        // O Zé sai com ele; a Bia chega tarde.
        mvc.perform(post("/api/entregas/{id}/sair", id).header("Authorization", ze))
                .andExpect(jsonPath("$.status").value("SAIU_PARA_ENTREGA"))
                .andExpect(jsonPath("$.entregador").value("Zé"));
        mvc.perform(post("/api/entregas/{id}/sair", id).header("Authorization", bia))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(get("/api/entregas").header("Authorization", bia))
                .andExpect(jsonPath("$.prontos.length()").value(0))
                .andExpect(jsonPath("$.comigo.length()").value(0));
        mvc.perform(get("/api/entregas").header("Authorization", ze))
                .andExpect(jsonPath("$.comigo.length()").value(1));
        mvc.perform(get("/api/admin/pedidos/{id}", id).header("Authorization", loja))
                .andExpect(jsonPath("$.entregador").value("Zé"));

        // Só quem saiu com o pedido marca como entregue.
        mvc.perform(post("/api/entregas/{id}/entregue", id).header("Authorization", bia))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(post("/api/entregas/{id}/entregue", id).header("Authorization", ze))
                .andExpect(jsonPath("$.status").value("ENTREGUE"));
        mvc.perform(get("/api/entregas").header("Authorization", ze))
                .andExpect(jsonPath("$.comigo.length()").value(0))
                .andExpect(jsonPath("$.entreguesHoje.length()").value(1));
        mvc.perform(get("/api/pedidos/{codigo}", codigo)).andExpect(jsonPath("$.status").value("ENTREGUE"));

        // Se o login do Zé for removido, o pedido continua dizendo quem entregou.
        Long zeId = usuarios.findByEmailIgnoreCase("ze@loja.com").orElseThrow().getId();
        mvc.perform(delete("/api/admin/usuarios/{id}", zeId).header("Authorization", entrarComoDono()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/pedidos/{id}", id).header("Authorization", loja))
                .andExpect(jsonPath("$.entregador").value("Zé"));
        mvc.perform(post("/api/entregas/{id}/sair", 999999).header("Authorization", bia))
                .andExpect(status().isNotFound());
    }

    // ---------- Auxiliares ----------

    private String criarEntregador(String nome, String email) throws Exception {
        usuarios.save(new Usuario(nome, email, codificador.encode("entrega123"), Papel.ENTREGADOR));
        return entrarComo(email, "entrega123");
    }

    private String entrarComoDono() throws Exception {
        usuarios.save(new Usuario("Dona", "dona@teste.com", codificador.encode("senha12345"), Papel.DONO));
        return entrarComo("dona@teste.com", "senha12345");
    }

    private String entrarComo(String email, String senha) throws Exception {
        String resposta = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(resposta, "$.token");
    }

    private ResultActions criarPedido(String bairro, String itens, String pagamento, String troco) throws Exception {
        String json = """
                {"cliente":{"nome":"Maria","telefone":"(31) 98888-7777","logradouro":"Rua A","numero":"10",
                            "bairro":"%s"},
                 "itens":[%s], "formaPagamento":"%s", "trocoPara":%s}
                """.formatted(bairro, itens, pagamento, troco == null ? "null" : troco);
        return mvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static String item(Produto p, String quantidade) {
        return "{\"produtoId\":%d,\"quantidade\":%s}".formatted(p.getId(), quantidade);
    }

    private static String codigo(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.codigo");
    }

    private String entrar() throws Exception {
        String resposta = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ADMIN@teste.com\",\"senha\":\"senha12345\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(resposta, "$.token");
    }

    private ResultActions mudarStatus(String token, Long id, String status) throws Exception {
        return mvc.perform(patch("/api/admin/pedidos/{id}/status", id).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}"));
    }
}
