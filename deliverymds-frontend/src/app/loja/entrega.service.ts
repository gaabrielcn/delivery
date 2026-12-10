import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { BairroAtendido } from '../core/modelos';

/** Lista de bairros atendidos, carregada uma vez e compartilhada entre carrinho e checkout. */
@Injectable({ providedIn: 'root' })
export class EntregaService {
  private api = inject(ApiService);
  readonly bairros = signal<BairroAtendido[]>([]);
  readonly erro = signal(false);
  private carregado = false;

  carregar(): void {
    if (this.carregado) return;
    this.carregado = true;
    this.api.bairros().subscribe({
      next: (b) => this.bairros.set(b),
      error: () => {
        this.carregado = false;
        this.erro.set(true);
      },
    });
  }

  buscar(nome: string): BairroAtendido | undefined {
    const chave = semAcento(nome);
    return this.bairros().find((b) => semAcento(b.bairro) === chave);
  }

  /** Mesma regra da API, para mostrar o frete enquanto o cliente monta o carrinho. */
  taxa(bairro: BairroAtendido, subtotal: number): number {
    const minimo = bairro.valorMinimoFreteGratis;
    return minimo !== null && subtotal >= minimo ? 0 : bairro.taxaEntrega;
  }
}

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}
