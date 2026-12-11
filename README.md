# Delivery - Plataforma de Delivery para Hortifruti

O **Delivery** é uma plataforma de delivery desenvolvida para hortifrutis, permitindo que os clientes realizem pedidos online de produtos frescos. O projeto é composto por duas partes principais:

- **Front-end**: Site do cliente e painel da loja em **Angular 22** (TypeScript).
- **Back-end**: API desenvolvida com **Spring Boot** e **Maven** para gerenciar dependências e build, com a utilização de **PostgreSQL** para persistência dos dados.

## Tabela de Conteúdo

- [Descrição](#descrição)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Como Rodar o Projeto](#como-rodar-o-projeto)
- [Banco de Dados](#banco-de-dados)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Endpoints da API](#endpoints-da-api)
- [Como Contribuir](#como-contribuir)
- [Licença](#licença)

## Descrição

O **Delivery** foi desenvolvido para permitir que os clientes de um hortifruti possam comprar produtos frescos e recebê-los no conforto de suas casas. O projeto está dividido em dois módulos principais:

- **Back-end (API)**: Desenvolvido com **Spring Boot** e **Maven** para gerenciar as dependências do projeto. Ele fornece os endpoints REST para gerenciar as operações de produtos, clientes e pedidos.
- **Front-end**: Desenvolvido com **Angular**, proporcionando uma interface moderna e responsiva para os usuários finais.

Já funcionam a vitrine, o carrinho, o pedido com acompanhamento e o painel da loja (pedidos, produtos com foto, categorias, regiões de entrega e senha).

## Tecnologias Utilizadas

- **Front-end**:
  - Angular
  - HTML
  - CSS
  - JavaScript
  - TypeScript

- **Back-end**:
  - Spring Boot
  - Maven (para gerenciar dependências)
  - PostgreSQL (para persistência de dados)
  
- **Banco de Dados**:
  - PostgreSQL

## Como Rodar o Projeto

### Pré-requisitos

- **Java 21** (para a API)
- **Node.js** (para o front-end)
- **PostgreSQL**

### Back-end (API)

Veja o passo a passo em [`deliverymds-backend/README.md`](deliverymds-backend/README.md).
Resumo: crie o banco `delivery_db` e rode `mvnw.cmd spring-boot:run` (Windows) dentro de `deliverymds-backend`.

### Front-end

Dentro de `deliverymds-frontend`, rode `npm install` e depois `npm start`. O site abre em `http://localhost:4200`
e o painel da loja em `http://localhost:4200/admin`. Detalhes em [`deliverymds-frontend/README.md`](deliverymds-frontend/README.md).

### Publicar (site e API juntos)

O `Dockerfile` na raiz monta o site e a API numa imagem só: o site é servido pelo mesmo endereço da API,
então não é preciso configurar CORS nem dois servidores. A imagem já roda com o perfil `prod` e cabe num
servidor de 512 MB de memória. O `render.yaml` cria o site e o banco no [Render](https://render.com) de uma vez
(New > Blueprint). As variáveis de ambiente estão em
[`deliverymds-backend/README.md`](deliverymds-backend/README.md#produção).

```
docker build -t delivery .
docker run -p 8080:8080 -e DB_URL=... -e DB_USER=... -e DB_PASSWORD=... -e JWT_SEGREDO=... \
  -e DONO_EMAIL=... -e DONO_SENHA=... delivery
```

