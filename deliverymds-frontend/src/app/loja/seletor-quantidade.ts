import { Component, computed, inject, input, signal } from '@angular/core';
import { CarrinhoService } from '../core/carrinho.service';
import { quantidade, reais } from '../core/formato';
import { Produto } from '../core/modelos';

const PESOS_RAPIDOS = [0.5, 1, 1.5, 2];

/**
 * Por unidade: "Adicionar" põe 1 no carrinho e − / + ajustam direto.
 * Por kg: o cliente escolhe o peso, vê o preço aproximado e só então adiciona.
 */
@Component({
  selector: 'app-seletor-quantidade',
  template: `
    @if (!produto().disponivel) {
      <button type="button" class="botao largo" disabled>Em falta</button>
    } @else if (produto().unidadeVenda === 'UNIDADE') {
      @if (atual() === 0) {
        <button type="button" class="botao largo" (click)="carrinho.somar(produto(), 1)">Adicionar</button>
      } @else {
        <div class="seletor" role="group" [attr.aria-label]="'Quantidade de ' + produto().nome">
          <button type="button" (click)="carrinho.somar(produto(), -1)" [attr.aria-label]="'Diminuir ' + produto().nome">−</button>
          <span aria-live="polite">{{ texto(atual()) }}</span>
          <button type="button" (click)="carrinho.somar(produto(), 1)" [attr.aria-label]="'Aumentar ' + produto().nome">+</button>
        </div>
      }
    } @else if (atual() > 0 && !editando()) {
      <div class="no-carrinho">
        <span aria-live="polite"><strong>{{ texto(atual()) }}</strong> no carrinho · ≈ {{ reais(produto().preco * atual()) }}</span>
        <span class="acoes">
          <button type="button" class="link-botao" (click)="abrirEdicao()">Alterar</button>
          <button type="button" class="link-botao" (click)="carrinho.remover(produto().id)">Remover</button>
        </span>
      </div>
    } @else {
      <div class="peso" role="group" [attr.aria-label]="'Escolha o peso de ' + produto().nome">
        <span class="legenda">Escolha o peso (kg)</span>
        <div class="rapidos">
          @for (p of pesos; track p) {
            <button type="button" [attr.aria-pressed]="peso() === p" [attr.aria-label]="texto(p)" (click)="peso.set(p)">{{ numero(p) }}</button>
          }
        </div>
        <label class="outro">
          <span>Outro</span>
          <input type="text" inputmode="decimal" placeholder="ex.: 0,8" [value]="pesoPersonalizado()" (input)="digitar($any($event.target).value)" />
        </label>
        <button type="button" class="botao largo adicionar" [disabled]="!peso()" (click)="confirmar()">
          @if (peso(); as p) {
            {{ atual() > 0 ? 'Atualizar' : 'Adicionar' }} · ≈ {{ reais(produto().preco * p) }}
          } @else {
            Escolha o peso
          }
        </button>
        @if (editando()) {
          <button type="button" class="link-botao cancelar" (click)="editando.set(false)">Cancelar</button>
        }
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
    .seletor span { text-align: center; font-weight: 700; }
    .seletor button {
      height: 100%;
      border: 0;
      background: var(--mata);
      color: #fff;
      font-size: 1.4rem;
      cursor: pointer;
    }
    .seletor button:hover { background: var(--mata-2); }
    .peso { display: flex; flex-direction: column; gap: 0.5rem; }
    .rapidos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.3rem; }
    .rapidos button {
      min-height: 38px;
      padding: 0 0.2rem;
      border: 1.5px solid var(--linha);
      border-radius: var(--raio-pequeno);
      background: #fff;
      font: 700 0.85rem var(--fonte-texto);
      color: var(--mata);
      cursor: pointer;
    }
    .rapidos button[aria-pressed='true'] { background: var(--laranja); border-color: var(--laranja); }
    .outro { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: var(--cinza); }
    .outro span { flex: none; }
    .outro input { min-height: 36px; padding: 0.3rem 0.5rem; }
    .legenda { font-size: 0.85rem; color: var(--cinza); text-align: center; }
    .adicionar { white-space: nowrap; font-size: 0.95rem; padding-inline: 0.75rem; }
    .cancelar { align-self: center; font-size: 0.9rem; }
    .no-carrinho {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 0.6rem;
      border-radius: var(--raio-pequeno);
      background: var(--fundo-2);
      text-align: center;
      font-size: 0.95rem;
    }
    .acoes { display: flex; gap: 1rem; font-size: 0.9rem; }
  `,
})
export class SeletorQuantidade {
  protected readonly carrinho = inject(CarrinhoService);
  readonly produto = input.required<Produto>();

  protected readonly pesos = PESOS_RAPIDOS;
  protected readonly peso = signal<number | null>(null);
  protected readonly editando = signal(false);
  protected readonly atual = computed(() => this.carrinho.quantidadeDe(this.produto().id));
  /** Mostra no campo "outro peso" só quando o valor não é um dos botões rápidos. */
  protected readonly pesoPersonalizado = computed(() => {
    const p = this.peso();
    return p !== null && !PESOS_RAPIDOS.includes(p) ? String(p).replace('.', ',') : '';
  });

  protected readonly reais = reais;

  protected texto(valor: number): string {
    return quantidade(valor, this.produto().unidadeVenda);
  }

  protected numero(valor: number): string {
    return String(valor).replace('.', ',');
  }

  protected digitar(valor: string): void {
    const n = Number(String(valor).replace(',', '.'));
    this.peso.set(Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 1000) / 1000, 50) : null);
  }

  protected abrirEdicao(): void {
    this.peso.set(this.atual());
    this.editando.set(true);
  }

  protected confirmar(): void {
    const p = this.peso();
    if (!p) return;
    this.carrinho.definir(this.produto(), p);
    this.editando.set(false);
    this.peso.set(null);
  }
}
