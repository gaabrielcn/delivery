import { Component, DOCUMENT, DestroyRef, inject, input, output } from '@angular/core';
import { horaCompleta } from '../core/formato';

/** Tempo mínimo do ícone girando, para dar para ver que atualizou. */
export const GIRO_MINIMO_MS = 700;

/**
 * Chama `atualizar` a cada `intervaloMs` enquanto a página está à vista. Com a aba escondida (outro app
 * aberto no celular) não busca; quando a pessoa volta ou a internet volta, atualiza na hora.
 * Use no construtor do componente.
 */
export function atualizarSozinho(intervaloMs: number, atualizar: () => void): void {
  const documento = inject(DOCUMENT);
  const seVisivel = () => {
    if (!documento.hidden) atualizar();
  };
  const relogio = setInterval(seVisivel, intervaloMs);
  documento.addEventListener('visibilitychange', seVisivel);
  documento.defaultView?.addEventListener('online', seVisivel);
  inject(DestroyRef).onDestroy(() => {
    clearInterval(relogio);
    documento.removeEventListener('visibilitychange', seVisivel);
    documento.defaultView?.removeEventListener('online', seVisivel);
  });
}

/** "Atualizado às 21:07:15" com um ícone que gira durante a busca. Tocar atualiza na hora. */
@Component({
  selector: 'app-indicador-atualizacao',
  template: `
    <button type="button" class="atualizacao" [class.falha]="semConexao()" (click)="atualizar.emit()" [title]="dica()">
      <svg [class.girando]="carregando()" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M20 12a8 8 0 1 1-2.34-5.66" />
        <path d="M20 4v5h-5" />
      </svg>
      @if (semConexao()) {
        <span>Sem conexão. Tentando de novo…</span>
      } @else if (atualizadoEm(); as hora) {
        <span>Atualizado às {{ horaCompleta(hora) }}</span>
      } @else {
        <span>Atualizando…</span>
      }
    </button>
  `,
  styles: `
    .atualizacao {
      display: inline-flex; align-items: center; gap: 0.45rem;
      background: none; border: 0; padding: 0.35rem 0; margin: 0;
      font: inherit; font-size: 0.9rem; color: var(--cinza); cursor: pointer;
    }
    .atualizacao:hover span { text-decoration: underline; }
    .atualizacao svg { fill: none; stroke: var(--mata); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; flex: none; }
    .atualizacao.falha { color: var(--tomate); }
    .atualizacao.falha svg { stroke: currentColor; }
    .girando { animation: girar 0.8s linear infinite; }
    @keyframes girar { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .girando { opacity: 0.4; } }
  `,
})
export class IndicadorAtualizacao {
  readonly carregando = input(false);
  readonly semConexao = input(false);
  readonly atualizadoEm = input<Date | null>(null);
  readonly dica = input('Atualiza sozinho a cada 10 segundos. Toque para atualizar agora.');
  readonly atualizar = output<void>();
  protected readonly horaCompleta = horaCompleta;
}
