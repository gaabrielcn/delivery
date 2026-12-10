import { Component, computed, input, signal } from '@angular/core';

/** Foto redonda do produto (no formato da logo). Sem foto, mostra a inicial do nome. */
@Component({
  selector: 'app-foto-produto',
  template: `
    <div class="moldura" [class.pequena]="pequena()">
      @if (url() && !falhou()) {
        <img [src]="url()" [alt]="nome()" loading="lazy" (error)="falhou.set(true)" />
      } @else {
        <span class="inicial" aria-hidden="true">{{ inicial() }}</span>
      }
    </div>
  `,
  styles: `
    .moldura {
      aspect-ratio: 1;
      width: 100%;
      border-radius: 50%;
      border: 6px solid var(--laranja);
      background: var(--fundo-2);
      overflow: hidden;
      display: grid;
      place-items: center;
    }
    .moldura.pequena {
      border-width: 3px;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .inicial {
      font: 600 clamp(2rem, 6vw, 3rem) var(--fonte-titulo);
      color: var(--mata-2);
    }
    .pequena .inicial {
      font-size: 1.2rem;
    }
  `,
})
export class FotoProduto {
  readonly url = input<string | null>(null);
  readonly nome = input.required<string>();
  readonly pequena = input(false);
  protected readonly falhou = signal(false);
  protected readonly inicial = computed(() => this.nome().trim().charAt(0).toUpperCase());
}
