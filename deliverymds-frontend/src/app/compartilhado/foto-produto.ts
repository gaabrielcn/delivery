import { Component, computed, effect, input, signal } from '@angular/core';
import { environment } from '../../environments/environment';

/** Foto do produto em retângulo 4:3 com cantos arredondados. Sem foto, mostra a inicial do nome. */
@Component({
  selector: 'app-foto-produto',
  template: `
    <div class="moldura" [class.pequena]="pequena()">
      @if (url() && !falhou()) {
        <img [src]="endereco()" [alt]="nome()" loading="lazy" (error)="falhou.set(true)" />
      } @else {
        <span class="inicial" aria-hidden="true">{{ inicial() }}</span>
      }
    </div>
  `,
  styles: `
    .moldura {
      aspect-ratio: 4 / 3;
      width: 100%;
      border-radius: 12px;
      background: var(--fundo-2);
      overflow: hidden;
      display: grid;
      place-items: center;
    }
    .moldura.pequena {
      aspect-ratio: 1;
      border-radius: 8px;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .inicial {
      font: 600 clamp(2rem, 6vw, 3rem) var(--fonte-titulo);
      color: var(--folha);
      opacity: 0.6;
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

  constructor() {
    effect(() => {
      this.url();
      this.falhou.set(false);
    });
  }
  /** Fotos enviadas pelo painel ficam na API ("/api/produtos/1/foto"). */
  protected readonly endereco = computed(() => {
    const u = this.url();
    return u && u.startsWith('/api/') ? environment.apiUrl + u : u;
  });
  protected readonly inicial = computed(() => this.nome().trim().charAt(0).toUpperCase());
}
