# Site do delivery (deliverymds-frontend)

Site do cliente e painel da loja, em Angular 22.

## Rodar no seu computador

1. Deixe a API rodando (veja `../deliverymds-backend/README.md`).
2. Nesta pasta, rode `npm install` (só na primeira vez) e depois `npm start`.
3. Abra:
   - Site do cliente: http://localhost:4200
   - Painel da loja: http://localhost:4200/admin (logins de exemplo: `dono@exemplo.com` / `dono12345`,
     `admin@exemplo.com` / `admin12345` e, para a tela do entregador, `entregador@exemplo.com` / `entrega123`)

O endereço da API fica em `src/environments/environment.development.ts` (no computador) e
`src/environments/environment.ts` (site publicado).

## Páginas

| Endereço | O que é |
| --- | --- |
| `/` | Início, com o prazo de entrega de hoje |
| `/produtos` | Vitrine com busca e categorias |
| `/carrinho` | Carrinho com o frete pelo bairro |
| `/finalizar` | Dados de entrega e pagamento |
| `/pedido/:codigo` | Acompanhar o pedido, confirmar ou cancelar pedido feito fora do horário |
| `/meus-pedidos` | Pedidos feitos neste aparelho |
| `/admin/pedidos` | Fila de pedidos da loja |
| `/admin/produtos` | Cadastro de produtos, preço e "em falta" |
| `/admin/categorias` | Categorias e ordem no site |
| `/admin/entrega` | Regiões, taxas e bairros atendidos |
| `/admin/conta` | Trocar a própria senha |
| `/admin/equipe` | Logins da equipe e cargos (só o dono) |
| `/admin/entregas` | Tela do entregador, para o celular (só o cargo Entregador) |

## Testes

`npm test`
