# API do delivery (deliverymds-backend)

API em Spring Boot 4 + PostgreSQL que atende o site do cliente e o painel da loja.

## O que você precisa instalado

- **Java 21** (JDK). Para conferir: `java -version`.
- **PostgreSQL** rodando no seu computador.
- Não precisa instalar o Maven: o projeto traz o `mvnw` (Linux/Mac) e o `mvnw.cmd` (Windows).

## Rodar no seu computador

1. Crie o banco no PostgreSQL (uma vez só):
   ```sql
   CREATE DATABASE delivery_db;
   ```
2. Na pasta `deliverymds-backend`, rode:
   - Windows: `mvnw.cmd spring-boot:run`
   - Linux/Mac: `./mvnw spring-boot:run`
3. A API sobe em `http://localhost:8080`. Teste abrindo `http://localhost:8080/api/produtos` no navegador.

Por padrão ela conecta em `delivery_db` com usuário `postgres` e senha `123`. Para usar outra senha:
`set DB_PASSWORD=minhasenha` (Windows) ou `export DB_PASSWORD=minhasenha` (Linux/Mac) antes de rodar.

As tabelas são criadas sozinhas (Flyway, arquivos em `src/main/resources/db/migration`).

### Dados de exemplo

No computador (perfil `dev`, o padrão), se o banco estiver vazio, a API cria alguns produtos, duas
regiões de exemplo e três logins, um de cada cargo:

| Cargo | Login | Senha |
| --- | --- | --- |
| Dono | dono@exemplo.com | dono12345 |
| Administrador | admin@exemplo.com | admin12345 |
| Entregador | entregador@exemplo.com | entrega123 |

Isso **não** acontece em produção. Os dados reais serão cadastrados pelo painel da loja.

## Testes

`mvnw.cmd test` (Windows) ou `./mvnw test`. Os testes usam um banco em memória, não precisam do PostgreSQL.

## Endpoints

### Públicos (site do cliente)

| Método | Caminho | Para quê |
| --- | --- | --- |
| GET | `/api/categorias` | Categorias ativas |
| GET | `/api/produtos?categoriaId=&busca=` | Vitrine (busca ignora acentos) |
| GET | `/api/produtos/{id}` | Um produto |
| GET | `/api/produtos/{id}/foto` | Foto do produto |
| GET | `/api/entrega/bairros` | Bairros atendidos e a taxa de cada um |
| GET | `/api/entrega/frete?bairro=&subtotal=` | Prévia do frete no carrinho |
| GET | `/api/entrega/horario` | Se um pedido feito agora é entregue hoje |
| POST | `/api/pedidos` | Cria o pedido (preço e frete são calculados aqui) |
| GET | `/api/pedidos/{codigo}` | Acompanhar o pedido |
| POST | `/api/pedidos/{codigo}/confirmar` | Cliente aceita entrega no próximo dia útil |
| POST | `/api/pedidos/{codigo}/cancelar` | Cliente cancela (só enquanto aguarda confirmação) |

### Painel da loja (precisa de login)

Faça `POST /api/auth/login` com `{"email": "...", "senha": "..."}` e envie o token recebido no
cabeçalho `Authorization: Bearer <token>`.

| Método | Caminho | Para quê |
| --- | --- | --- |
| GET | `/api/auth/eu` | Quem está logado |
| PUT | `/api/auth/senha` | Trocar a própria senha |
| GET/POST | `/api/admin/categorias` | Listar e criar categorias |
| PUT | `/api/admin/categorias/{id}` | Editar categoria |
| GET/POST | `/api/admin/produtos` | Listar e criar produtos |
| GET/PUT | `/api/admin/produtos/{id}` | Ver e editar produto |
| PATCH | `/api/admin/produtos/{id}/disponibilidade` | Marcar "em falta" ou disponível |
| PUT/DELETE | `/api/admin/produtos/{id}/foto` | Enviar (corpo = imagem JPG, PNG ou WebP, até 2 MB) ou remover a foto |
| GET/POST | `/api/admin/regioes` | Listar e criar regiões de entrega |
| PUT | `/api/admin/regioes/{id}` | Editar região (taxa, frete grátis, bairros, atendida) |
| GET | `/api/admin/pedidos?status=` | Fila de pedidos (sem filtro: os em aberto, mais antigos primeiro) |
| GET | `/api/admin/pedidos/{id}` | Detalhe do pedido |
| PATCH | `/api/admin/pedidos/{id}/status` | Avançar status ou cancelar |
| GET/POST | `/api/admin/usuarios` | Equipe: listar e criar logins (`cargo`: `ADMINISTRADOR` ou `ENTREGADOR`). Só o dono |
| PUT | `/api/admin/usuarios/{id}/senha` | Definir nova senha de alguém da equipe. Só o dono |
| DELETE | `/api/admin/usuarios/{id}` | Remover o acesso. Só o dono |

### Entregador (precisa de login com o cargo Entregador)

| Método | Caminho | Para quê |
| --- | --- | --- |
| GET | `/api/entregas` | Pedidos prontos, os que estão com ele e os que ele entregou hoje |
| POST | `/api/entregas/{id}/sair` | Pegar um pedido pronto (só um entregador consegue) |
| POST | `/api/entregas/{id}/entregue` | Marcar como entregue (só quem saiu com o pedido) |

## Regras implementadas

- **Login:** depois de 5 senhas erradas seguidas, o e-mail fica bloqueado por 15 minutos.
- **Fotos:** ficam guardadas no próprio banco. O painel reduz a imagem antes de enviar (até 1000 px).
- **Horário:** pedidos até 16h (segunda a sexta) e até 12h (sábado) são entregues no mesmo dia. Fora disso,
  o pedido fica `AGUARDANDO_CONFIRMACAO` com a data do próximo dia de entrega, e o cliente confirma ou cancela.
  Domingo não tem entrega. Feriados ainda não são considerados.
- **Frete:** cada bairro pertence a uma região com taxa própria. Se a região tem "valor mínimo para frete
  grátis", compras a partir desse valor não pagam entrega. Regiões marcadas como não atendidas recusam o pedido.
- **Produtos por kg:** o total do pedido vem com `totalAproximado: true`, porque depende da pesagem.
- **Status:** Recebido → Em separação → Pronto para entrega → Saiu para entrega → Entregue. A loja pode
  cancelar a qualquer momento antes da entrega. "Pronto para entrega" é só da loja: o site mostra ao cliente
  "Em separação" até o pedido sair.
- **Cargos:** o dono vê tudo e cuida da equipe; o administrador vê o painel menos a equipe; o entregador só
  vê a tela de entregas. Quem tem o login removido sai do painel na hora.

## Produção

Rode com `SPRING_PROFILES_ACTIVE=prod` e defina:

| Variável | O que é |
| --- | --- |
| `DB_URL` (ex.: `jdbc:postgresql://servidor:5432/banco`), ou `DB_HOST`, `DB_PORT` e `DB_NAME`, ou `DATABASE_URL` (ex.: `postgresql://usuario:senha@servidor/banco`, formato do Render) | Onde está o PostgreSQL. Com `DATABASE_URL`, usuário e senha já vêm nela |
| `DB_USER`, `DB_PASSWORD` | Usuário e senha do PostgreSQL |
| `JWT_SEGREDO` | Texto aleatório com pelo menos 32 caracteres, usado para assinar os logins |
| `CORS_ORIGENS` | Só se o site ficar num endereço diferente da API. Com o `Dockerfile` da raiz não é preciso |
| `PORT` | Porta do servidor (a hospedagem costuma definir sozinha; padrão 8080) |
| `DONO_EMAIL`, `DONO_SENHA` | Cria o login do dono na primeira vez (banco sem usuários) |
