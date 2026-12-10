import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemDeErro } from '../core/formato';
import { Categoria } from '../core/modelos';

@Component({
  selector: 'app-categorias-admin',
  imports: [FormsModule],
  template: `
    <h1>Categorias</h1>
    <p class="dica">A ordem define a sequência no site (menor aparece primeiro). Categoria oculta esconde todos os seus produtos.</p>

    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    <form class="nova" (ngSubmit)="criar()">
      <input name="nova" placeholder="Nome da nova categoria" [(ngModel)]="novaNome" aria-label="Nome da nova categoria" />
      <button class="botao laranja" type="submit">Adicionar</button>
    </form>

    <table>
      <thead><tr><th>Nome</th><th>Ordem</th><th>Aparece no site</th><th></th></tr></thead>
      <tbody>
        @for (c of categorias(); track c.id) {
          <tr>
            <td><input [(ngModel)]="c.nome" [name]="'nome' + c.id" [attr.aria-label]="'Nome da categoria ' + c.nome" /></td>
            <td class="ordem"><input type="number" [(ngModel)]="c.ordem" [name]="'ordem' + c.id" aria-label="Ordem" /></td>
            <td><input type="checkbox" [(ngModel)]="c.ativa" [name]="'ativa' + c.id" aria-label="Aparece no site" /></td>
            <td><button type="button" class="botao pequeno" (click)="salvar(c)">{{ salvo() === c.id ? 'Salvo' : 'Salvar' }}</button></td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .dica { color: var(--cinza); }
    .nova { display: flex; gap: 0.75rem; margin: 1rem 0 1.5rem; max-width: 520px; }
    table { width: 100%; max-width: 720px; border-collapse: collapse; background: #fff; border-radius: var(--raio); overflow: hidden; }
    th, td { text-align: left; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--linha); }
    th { font-size: 0.85rem; color: var(--cinza); }
    .ordem { width: 100px; }
  `,
})
export class CategoriasAdmin {
  private api = inject(ApiService);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly erro = signal<string | null>(null);
  protected readonly salvo = signal<number | null>(null);
  protected novaNome = '';

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.api.adminCategorias().subscribe({
      next: (c) => this.categorias.set(c),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  criar(): void {
    const nome = this.novaNome.trim();
    if (!nome) return;
    const ordem = Math.max(0, ...this.categorias().map((c) => c.ordem)) + 1;
    this.api.adminSalvarCategoria(null, { nome, ordem, ativa: true }).subscribe({
      next: () => {
        this.novaNome = '';
        this.erro.set(null);
        this.carregar();
      },
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  salvar(c: Categoria): void {
    this.api.adminSalvarCategoria(c.id, { nome: c.nome, ordem: Number(c.ordem) || 0, ativa: c.ativa }).subscribe({
      next: () => {
        this.erro.set(null);
        this.salvo.set(c.id);
        setTimeout(() => this.salvo.set(null), 2000);
      },
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }
}
