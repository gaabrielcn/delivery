import { Component, computed, inject, input } from '@angular/core';
import { CarrinhoService } from '../core/carrinho.service';
import { quantidade } from '../core/formato';
import { Produto } from '../core/modelos';

/** Botões − / + para ajustar a quantidade de um produto no carrinho. */
@Component({
  selector: 'app-seletor-quantidade',
  template: `
    @if (atual() === 0) {
      <button type="button" class="botao largo" (click)="carrinho.somar(produto(), 1)" [disabled]="!produto().disponivel">
        {{ produto().disponivel ? 'Adicionar' : 'Em falta' }}
      </button>
    } @else {
      <div class="seletor" role="group" [attr.aria-label]="'Quantidade de ' + produto().nome">
        <button type="button" (click)="carrinho.somar(produto(), -1)" [attr.aria-label]="'Diminuir ' + produto().nome">−</button>
        <span aria-live="polite">{{ texto() }}</span>
        <button type="button" (click)="carrinho.somar(produto(), 1)" [attr.aria-label]="'Aumentar ' + produto().nome">+</button>
      </div>
    }
  `,
  styles: `
    .seletor {
      display: grid;
      grid-template-columns: 46px 1fr 46px;
      align-items: center;
      min-height: 46px;
      border: 2px solid var(--mata);
      border-radius: 999px;
      overflow: hidden;
    }
    .seletor span {
      text-align: center;
      font-weight: 700;
    }
    .seletor button {
      height: 100%;
      border: 0;
      background: var(--mata);
      color: #fff;
      font-size: 1.4rem;
      cursor: pointer;
    }
    .seletor button:hover {
      background: var(--mata-2);
    }
  `,
})
export class SeletorQuantidade {
  protected readonly carrinho = inject(CarrinhoService);
  readonly produto = input.required<Produto>();
  protected readonly atual = computed(() => this.carrinho.quantidadeDe(this.produto().id));
  protected readonly texto = computed(() => quantidade(this.atual(), this.produto().unidadeVenda));
}
