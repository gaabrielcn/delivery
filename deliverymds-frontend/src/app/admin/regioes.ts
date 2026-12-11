import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemDeErro } from '../core/formato';
import { Regiao } from '../core/modelos';

interface RegiaoEditavel {
  id: number | null;
  nome: string;
  taxaEntrega: number | null;
  valorMinimoFreteGratis: number | null;
  atendida: boolean;
  bairrosTexto: string;
}

@Component({
  selector: 'app-regioes-admin',
  imports: [FormsModule],
  template: `
    <div class="cabecalho">
      <h1>Regiões de entrega</h1>
      <button type="button" class="botao laranja" (click)="adicionar()">Nova região</button>
    </div>
    <p class="dica">
      Cada bairro pertence a uma região. O cliente só consegue pedir para bairros de regiões atendidas.
      Deixe "frete grátis a partir de" vazio se a região sempre paga entrega.
    </p>

    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    <div class="regioes">
      @for (r of regioes(); track $index) {
        <form class="regiao" [class.fora]="!r.atendida" (ngSubmit)="salvar(r)">
          <div class="campo">
            <label [for]="'nome' + $index">Nome da região</label>
            <input [id]="'nome' + $index" [name]="'nome' + $index" [(ngModel)]="r.nome" required />
          </div>
          <div class="linha-campos">
            <div class="campo">
              <label [for]="'taxa' + $index">Taxa de entrega (R$)</label>
              <input [id]="'taxa' + $index" [name]="'taxa' + $index" type="number" min="0" step="0.01" [(ngModel)]="r.taxaEntrega" required />
            </div>
            <div class="campo">
              <label [for]="'min' + $index">Frete grátis a partir de (R$)</label>
              <input [id]="'min' + $index" [name]="'min' + $index" type="number" min="0" step="0.01" [(ngModel)]="r.valorMinimoFreteGratis" />
            </div>
          </div>
          <label class="atendida">
            <input type="checkbox" [name]="'atendida' + $index" [(ngModel)]="r.atendida" />
            Entregamos nesta região
          </label>
          <div class="campo">
            <label [for]="'bairros' + $index">Bairros (um por linha)</label>
            <textarea [id]="'bairros' + $index" [name]="'bairros' + $index" rows="7" [(ngModel)]="r.bairrosTexto"></textarea>
          </div>
          <button type="submit" class="botao">{{ salvo() === $index ? 'Salvo' : 'Salvar região' }}</button>
        </form>
      }
    </div>
  `,
  styles: `
    .cabecalho { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
    .dica { color: var(--cinza); max-width: 70ch; }
    .regioes { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1rem; }
    .regiao { background: #fff; border-radius: var(--raio); padding: 1.25rem; border-top: 5px solid var(--folha); }
    .regiao.fora { border-top-color: var(--tomate); }
    .atendida { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 1rem; font-weight: 700; }
  `,
})
export class RegioesAdmin {
  private api = inject(ApiService);
  protected readonly regioes = signal<RegiaoEditavel[]>([]);
  protected readonly erro = signal<string | null>(null);
  protected readonly salvo = signal<number | null>(null);

  constructor() {
    this.api.adminRegioes().subscribe({
      next: (lista) => this.regioes.set(lista.map(paraEditavel)),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  adicionar(): void {
    this.regioes.update((l) => [
      ...l,
      { id: null, nome: '', taxaEntrega: null, valorMinimoFreteGratis: null, atendida: true, bairrosTexto: '' },
    ]);
  }

  salvar(r: RegiaoEditavel): void {
    if (!r.nome.trim() || r.taxaEntrega === null || r.taxaEntrega === undefined) {
      this.erro.set('Informe o nome e a taxa de entrega da região.');
      return;
    }
    const indice = this.regioes().indexOf(r);
    const bairros = r.bairrosTexto.split('\n').map((b) => b.trim()).filter(Boolean);
    const minimo = r.valorMinimoFreteGratis === null || (r.valorMinimoFreteGratis as unknown) === '' ? null : Number(r.valorMinimoFreteGratis);
    this.api
      .adminSalvarRegiao(r.id, {
        nome: r.nome.trim(),
        taxaEntrega: Number(r.taxaEntrega),
        valorMinimoFreteGratis: minimo,
        atendida: r.atendida,
        bairros,
      })
      .subscribe({
        next: (salva) => {
          this.regioes.update((l) => l.map((x) => (x === r ? paraEditavel(salva) : x)));
          this.erro.set(null);
          this.salvo.set(indice);
          setTimeout(() => this.salvo.set(null), 2000);
        },
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }
}

function paraEditavel(r: Regiao): RegiaoEditavel {
  return {
    id: r.id,
    nome: r.nome,
    taxaEntrega: r.taxaEntrega,
    valorMinimoFreteGratis: r.valorMinimoFreteGratis,
    atendida: r.atendida,
    bairrosTexto: r.bairros.join('\n'),
  };
}
