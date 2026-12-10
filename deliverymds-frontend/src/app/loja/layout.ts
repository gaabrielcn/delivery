import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CarrinhoService } from '../core/carrinho.service';
import { reais } from '../core/formato';

@Component({
  selector: 'app-layout-loja',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="pular" href="#principal">Pular para o conteúdo</a>
    <header class="topo">
      <div class="conteudo barra">
        <a routerLink="/" class="marca">
          <img src="img/logo.jpg" alt="" width="40" height="40" />
          <span>Hortifruti <strong>Mem de Sá</strong></span>
        </a>

        <button
          class="menu"
          type="button"
          [attr.aria-expanded]="menuAberto()"
          aria-controls="navegacao"
          (click)="menuAberto.set(!menuAberto())"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            @if (menuAberto()) {
              <path fill="currentColor" d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/>
            } @else {
              <path fill="currentColor" d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/>
            }
          </svg>
          <span class="visualmente-oculto">Menu</span>
        </button>

        <nav id="navegacao" [class.aberto]="menuAberto()" (click)="menuAberto.set(false)">
          <a routerLink="/produtos" routerLinkActive="ativo">Produtos</a>
          <a routerLink="/meus-pedidos" routerLinkActive="ativo">Meus pedidos</a>
          <a routerLink="/" fragment="contato">Contato</a>
        </nav>

        <a routerLink="/carrinho" class="sacola" [attr.aria-label]="'Carrinho com ' + carrinho.quantidadeDeItens() + ' itens'">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path fill="currentColor" d="M7 7V6a5 5 0 0 1 10 0v1h3l-1.2 13.1A2 2 0 0 1 16.8 22H7.2a2 2 0 0 1-2-1.9L4 7h3Zm2 0h6V6a3 3 0 0 0-6 0v1Z"/>
          </svg>
          <span class="total">{{ carrinho.quantidadeDeItens() ? reais(carrinho.subtotal()) : 'Carrinho' }}</span>
          @if (carrinho.quantidadeDeItens()) {
            <span class="contador">{{ carrinho.quantidadeDeItens() }}</span>
          }
        </a>
      </div>
    </header>

    <main id="principal">
      <router-outlet />
    </main>

    <footer class="rodape" id="contato">
      <div class="conteudo colunas">
        <div>
          <h2>Hortifruti Mem de Sá</h2>
          <p>Frutas, verduras, legumes e ovos entregues em Belo Horizonte.</p>
        </div>
        <div>
          <h3>Entregas</h3>
          <p>Segunda a sexta: pedidos até 16h chegam no mesmo dia.<br />Sábado: pedidos até 12h.<br />Domingo não tem entrega.</p>
        </div>
        <div>
          <h3>Fale com a gente</h3>
          <p>
            <a href="https://wa.me/5531986630941" target="_blank" rel="noopener">WhatsApp (31) 98663-0941</a><br />
            <a href="https://www.instagram.com/hortifrutimemdesa/" target="_blank" rel="noopener">Instagram @hortifrutimemdesa</a>
          </p>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .pular {
      position: absolute;
      left: -999px;
    }
    .pular:focus {
      left: 1rem;
      top: 1rem;
      z-index: 20;
      background: #fff;
      padding: 0.5rem 1rem;
    }
    .topo {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--mata);
      color: #fff;
    }
    .barra {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      min-height: 68px;
    }
    .marca {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      color: #fff;
      text-decoration: none;
      font: 500 1.2rem var(--fonte-titulo);
    }
    .marca img {
      border-radius: 50%;
      background: #fff;
    }
    .marca strong {
      color: var(--laranja);
      font-weight: 600;
    }
    nav {
      display: flex;
      gap: 1.25rem;
      margin-left: auto;
    }
    nav a {
      color: #fff;
      text-decoration: none;
      padding: 0.3rem 0;
      border-bottom: 2px solid transparent;
    }
    nav a:hover,
    nav a.ativo {
      border-color: var(--laranja);
    }
    .menu {
      display: none;
    }
    .sacola {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.45rem 1rem;
      border-radius: 999px;
      background: var(--laranja);
      color: var(--mata);
      font-weight: 700;
      text-decoration: none;
    }
    .contador {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 22px;
      height: 22px;
      border-radius: 11px;
      background: #fff;
      color: var(--mata);
      font-size: 0.8rem;
      display: grid;
      place-items: center;
      border: 2px solid var(--mata);
    }
    main {
      min-height: 60vh;
    }
    .rodape {
      margin-top: 4rem;
      background: var(--mata);
      color: #e6efe8;
      padding: 2.5rem 0;
    }
    .rodape h2,
    .rodape h3 {
      color: #fff;
    }
    .rodape a {
      color: var(--laranja);
    }
    .colunas {
      display: grid;
      gap: 1.5rem;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    }
    @media (max-width: 760px) {
      .barra {
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.5rem 0;
      }
      .menu {
        display: grid;
        place-items: center;
        order: 3;
        width: 44px;
        height: 44px;
        background: transparent;
        border: 1.5px solid rgba(255, 255, 255, 0.6);
        color: #fff;
        border-radius: 50%;
        cursor: pointer;
      }
      .sacola {
        padding: 0.45rem 0.8rem;
      }
      .sacola {
        order: 2;
        margin-left: auto;
      }
      .marca span {
        font-size: 0.95rem;
        line-height: 1.1;
      }
      .marca strong {
        display: block;
      }
      .marca img {
        width: 34px;
        height: 34px;
      }
      nav {
        order: 4;
        display: none;
        flex-direction: column;
        width: 100%;
        gap: 0;
        margin: 0;
      }
      nav.aberto {
        display: flex;
      }
      nav a {
        padding: 0.8rem 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.15);
      }
    }
  `,
})
export class LayoutLoja {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly menuAberto = signal(false);
  protected readonly reais = reais;
}
