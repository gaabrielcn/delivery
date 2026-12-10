import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { FotoProduto } from '../compartilhado/foto-produto';
import { ApiService } from '../core/api.service';
import { CarrinhoService } from '../core/carrinho.service';
import { mensagemDeErro, porUnidade, reais } from '../core/formato';
import { Categoria, Produto } from '../core/modelos';
import { SeletorQuantidade } from './seletor-quantidade';

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

@Component({
  selector: 'app-produtos',
  imports: [FotoProduto, SeletorQuantidade, RouterLink],
  template: `
    <div class="conteudo">
      <div class="cabecalho">
        <h1>Produtos</h1>
        <label class="busca">
          <span class="visualmente-oculto">Buscar produto</span>
          <input type="search" placeholder="Buscar: banana, tomate, ovos…" [value]="busca()" (input)="busca.set($any($event.target).value)" />
        </label>
      </div>

      <div class="categorias" role="tablist" aria-label="Categorias">
        <button type="button" role="tab" [attr.aria-selected]="categoria() === null" (click)="categoria.set(null)">Tudo</button>
        @for (c of categorias(); track c.id) {
          <button type="button" role="tab" [attr.aria-selected]="categoria() === c.id" (click)="categoria.set(c.id)">{{ c.nome }}</button>
        }
      </div>

      @if (erro()) {
        <div class="aviso erro">
          {{ erro() }}
          <button type="button" class="link-botao" (click)="carregar()">Tentar de novo</button>
        </div>
      } @else if (carregando()) {
        <p class="vazio">Carregando produtos…</p>
      } @else if (visiveis().length === 0) {
        <p class="vazio">Nenhum produto encontrado{{ busca() ? ' para "' + busca() + '"' : '' }}.</p>
      }

      <ul class="vitrine">
        @for (p of visiveis(); track p.id) {
          <li class="produto" [class.indisponivel]="!p.disponivel">
            <app-foto-produto [url]="p.fotoUrl" [nome]="p.nome" />
            <div class="info">
              <h2>{{ p.nome }}</h2>
              <p class="preco">
                {{ reais(p.preco) }}<span>{{ porUnidade(p.unidadeVenda) }}</span>
              </p>
              @if (!p.disponivel) {
                <span class="etiqueta falta">Em falta hoje</span>
              } @else if (p.unidadeVenda === 'KG') {
                <span class="dica">Peso aproximado</span>
              }
            </div>
            <app-seletor-quantidade [produto]="p" />
          </li>
        }
      </ul>
    </div>

    @if (carrinho.quantidadeDeItens()) {
      <div class="faixa-carrinho">
        <div class="conteudo">
          <span>{{ carrinho.quantidadeDeItens() }} {{ carrinho.quantidadeDeItens() === 1 ? 'item' : 'itens' }} · {{ reais(carrinho.subtotal()) }}</span>
          <a routerLink="/carrinho" class="botao laranja">Ver carrinho</a>
        </div>
      </div>
    }
  `,
  styles: `
    .cabecalho {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: 1rem;
      padding-top: 2rem;
    }
    .busca {
      flex: 0 1 360px;
    }
    .categorias {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      padding: 1rem 0 1.5rem;
    }
    .categorias button {
      flex: none;
      padding: 0.5rem 1.1rem;
      border-radius: 999px;
      border: 1.5px solid var(--linha);
      background: #fff;
      font: 700 0.95rem var(--fonte-texto);
      color: var(--mata);
      cursor: pointer;
    }
    .categorias button[aria-selected='true'] {
      background: var(--mata);
      border-color: var(--mata);
      color: #fff;
    }
    .vitrine {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 2rem 1.5rem;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    }
    .produto {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .produto app-foto-produto {
      width: 78%;
      align-self: center;
    }
    .indisponivel app-foto-produto {
      filter: grayscale(0.8);
      opacity: 0.7;
    }
    .info {
      flex: 1;
      text-align: center;
    }
    .info h2 {
      font-size: 1.15rem;
      margin-bottom: 0.2rem;
      color: var(--tinta);
    }
    .preco {
      font: 600 1.35rem var(--fonte-titulo);
      color: var(--mata);
      margin: 0;
    }
    .preco span {
      font-size: 0.95rem;
      color: var(--cinza);
      margin-left: 0.15rem;
    }
    .dica {
      font-size: 0.85rem;
      color: var(--cinza);
    }
    .faixa-carrinho {
      position: sticky;
      bottom: 0;
      margin-top: 2rem;
      background: var(--mata);
      color: #fff;
      padding: 0.75rem 0;
    }
    .faixa-carrinho .conteudo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      font-weight: 700;
    }
    @media (max-width: 520px) {
      .vitrine {
        grid-template-columns: repeat(2, 1fr);
        gap: 1.5rem 1rem;
      }
    }
  `,
})
export class Produtos {
  private api = inject(ApiService);
  protected readonly carrinho = inject(CarrinhoService);

  protected readonly produtos = signal<Produto[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly categoria = signal<number | null>(null);
  protected readonly busca = signal('');
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly visiveis = computed(() => {
    const termo = semAcento(this.busca().trim());
    const cat = this.categoria();
    return this.produtos().filter(
      (p) => (cat === null || p.categoriaId === cat) && (!termo || semAcento(p.nome).includes(termo)),
    );
  });

  protected readonly reais = reais;
  protected readonly porUnidade = porUnidade;

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    forkJoin([this.api.produtos(), this.api.categorias()]).subscribe({
      next: ([produtos, categorias]) => {
        this.produtos.set(produtos);
        this.categorias.set(categorias);
        this.carrinho.atualizarProdutos(produtos);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }
}
