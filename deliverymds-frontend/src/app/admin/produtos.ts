import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { FotoProduto } from '../compartilhado/foto-produto';
import { compactarImagem } from '../compartilhado/imagem';
import { ApiService } from '../core/api.service';
import { mensagemDeErro, porUnidade, reais } from '../core/formato';
import { Categoria, Produto, UnidadeVenda } from '../core/modelos';

interface Formulario {
  id: number | null;
  nome: string;
  descricao: string;
  categoriaId: number | null;
  unidadeVenda: UnidadeVenda;
  preco: number | null;
  fotoUrl: string;
  disponivel: boolean;
  ativo: boolean;
}

@Component({
  selector: 'app-produtos-admin',
  imports: [FormsModule, FotoProduto],
  template: `
    <div class="cabecalho">
      <h1>Produtos</h1>
      <input type="search" placeholder="Buscar produto" [value]="busca()" (input)="busca.set($any($event.target).value)" aria-label="Buscar produto" />
      <button type="button" class="botao laranja" (click)="novo()">Novo produto</button>
    </div>

    @if (mensagem()) {
      <p class="aviso ok" role="status">{{ mensagem() }}</p>
    }
    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    @if (form(); as f) {
      <form class="editor" (ngSubmit)="salvar()">
        <h2>{{ f.id ? 'Editar ' + f.nome : 'Novo produto' }}</h2>
        @if (categorias().length === 0) {
          <p class="aviso">Cadastre uma categoria antes de criar produtos.</p>
        }
        <div class="linha-campos">
          <div class="campo">
            <label for="p-nome">Nome</label>
            <input id="p-nome" name="nome" [(ngModel)]="f.nome" required maxlength="120" />
          </div>
          <div class="campo">
            <label for="p-cat">Categoria</label>
            <select id="p-cat" name="categoria" [(ngModel)]="f.categoriaId" required>
              <option [ngValue]="null">Escolha</option>
              @for (c of categorias(); track c.id) {
                <option [ngValue]="c.id">{{ c.nome }}</option>
              }
            </select>
          </div>
        </div>
        <div class="linha-campos">
          <div class="campo">
            <span class="rotulo">Vendido por</span>
            <div class="opcoes">
              <label><input type="radio" name="unidade" value="KG" [(ngModel)]="f.unidadeVenda" /> Quilo (kg)</label>
              <label><input type="radio" name="unidade" value="UNIDADE" [(ngModel)]="f.unidadeVenda" /> Unidade</label>
            </div>
          </div>
          <div class="campo">
            <label for="p-preco">Preço {{ f.unidadeVenda === 'KG' ? 'do kg' : 'da unidade' }} (R$)</label>
            <input id="p-preco" name="preco" type="number" min="0.01" step="0.01" inputmode="decimal" [(ngModel)]="f.preco" required />
          </div>
        </div>
        <div class="campo">
          <span class="rotulo">Foto</span>
          <div class="foto-editor">
            <app-foto-produto class="previa" [url]="previa() ?? (removerFoto() ? null : f.fotoUrl || null)" [nome]="f.nome || '?'" />
            <div class="foto-acoes">
              <label class="botao contorno pequeno">
                {{ temFoto(f) ? 'Trocar foto' : 'Escolher foto' }}
                <input type="file" accept="image/*" class="visualmente-oculto" (change)="escolherFoto($event)" />
              </label>
              @if (temFoto(f)) {
                <button type="button" class="link-botao" (click)="tirarFoto()">Remover foto</button>
              }
              <span class="dica">Tire a foto com fundo limpo e boa luz. Ela é reduzida automaticamente antes de enviar.</span>
            </div>
          </div>
        </div>
        <div class="campo">
          <label for="p-desc">Descrição <span class="opcional">(opcional)</span></label>
          <textarea id="p-desc" name="descricao" maxlength="500" [(ngModel)]="f.descricao"></textarea>
        </div>
        <div class="opcoes">
          <label><input type="checkbox" name="disponivel" [(ngModel)]="f.disponivel" /> Disponível hoje (desmarque se estiver em falta)</label>
          <label><input type="checkbox" name="ativo" [(ngModel)]="f.ativo" /> Aparece no site</label>
        </div>
        <div class="acoes">
          <button type="submit" class="botao" [disabled]="salvando() || preparandoFoto()">
            {{ salvando() ? 'Salvando…' : preparandoFoto() ? 'Preparando foto…' : 'Salvar produto' }}
          </button>
          <button type="button" class="botao contorno" (click)="form.set(null)">Cancelar</button>
        </div>
      </form>
    }

    <table>
      <thead>
        <tr><th></th><th>Produto</th><th>Categoria</th><th>Preço</th><th>Disponível</th><th>No site</th><th></th></tr>
      </thead>
      <tbody>
        @for (p of visiveis(); track p.id) {
          <tr [class.inativo]="!p.ativo">
            <td class="foto"><app-foto-produto [url]="p.fotoUrl" [nome]="p.nome" [pequena]="true" /></td>
            <td><strong>{{ p.nome }}</strong></td>
            <td>{{ p.categoria }}</td>
            <td>{{ reais(p.preco) }}{{ porUnidade(p.unidadeVenda) }}</td>
            <td>
              <label class="chave">
                <input type="checkbox" [checked]="p.disponivel" (change)="alternarDisponivel(p)" [attr.aria-label]="'Disponível: ' + p.nome" />
                {{ p.disponivel ? 'Sim' : 'Em falta' }}
              </label>
            </td>
            <td>{{ p.ativo ? 'Sim' : 'Não' }}</td>
            <td><button type="button" class="link-botao" (click)="editar(p)">Editar</button></td>
          </tr>
        } @empty {
          <tr><td colspan="7" class="nada">Nenhum produto cadastrado.</td></tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .cabecalho { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin-bottom: 1.25rem; }
    .cabecalho h1 { margin: 0 auto 0 0; }
    .cabecalho input { max-width: 260px; }
    .editor { background: #fff; border-radius: var(--raio); padding: 1.5rem; margin-bottom: 1.5rem; border: 2px solid var(--laranja); }
    .foto-editor { display: flex; gap: 1.25rem; align-items: center; flex-wrap: wrap; }
    .previa { width: 180px; }
    .foto-acoes { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; max-width: 320px; }
    .dica { font-size: 0.85rem; color: var(--cinza); }
    .opcoes { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; min-height: 46px; align-items: center; }
    .opcoes label { display: flex; gap: 0.4rem; align-items: center; }
    .opcional { font-weight: 400; color: var(--cinza); }
    .acoes { display: flex; gap: 0.75rem; margin-top: 1rem; }
    table { width: 100%; border-collapse: collapse; background: #fff; border-radius: var(--raio); overflow: hidden; }
    th, td { text-align: left; padding: 0.6rem 0.75rem; border-bottom: 1px solid var(--linha); }
    th { font-size: 0.85rem; color: var(--cinza); }
    .foto { width: 56px; }
    .foto app-foto-produto { display: block; width: 40px; }
    .inativo { opacity: 0.55; }
    .chave { display: flex; gap: 0.4rem; align-items: center; cursor: pointer; }
    .nada { color: var(--cinza); text-align: center; }
    @media (max-width: 700px) {
      th:nth-child(3), td:nth-child(3), th:nth-child(6), td:nth-child(6) { display: none; }
    }
  `,
})
export class ProdutosAdmin {
  private api = inject(ApiService);
  protected readonly produtos = signal<Produto[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly form = signal<Formulario | null>(null);
  protected readonly busca = signal('');
  protected readonly erro = signal<string | null>(null);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly salvando = signal(false);
  protected readonly preparandoFoto = signal(false);
  protected readonly previa = signal<string | null>(null);
  protected readonly removerFoto = signal(false);
  private novaFoto: Blob | null = null;

  protected readonly visiveis = computed(() => {
    const termo = semAcento(this.busca());
    return this.produtos().filter((p) => semAcento(p.nome).includes(termo));
  });

  protected readonly reais = reais;
  protected readonly porUnidade = porUnidade;

  constructor() {
    forkJoin([this.api.adminProdutos(), this.api.adminCategorias()]).subscribe({
      next: ([p, c]) => {
        this.produtos.set(p);
        this.categorias.set(c);
      },
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  novo(): void {
    this.mensagem.set(null);
    this.limparFoto();
    this.form.set({
      id: null, nome: '', descricao: '', categoriaId: null, unidadeVenda: 'KG',
      preco: null, fotoUrl: '', disponivel: true, ativo: true,
    });
    window.scrollTo({ top: 0 });
  }

  editar(p: Produto): void {
    this.mensagem.set(null);
    this.limparFoto();
    this.form.set({
      id: p.id, nome: p.nome, descricao: p.descricao ?? '', categoriaId: p.categoriaId, unidadeVenda: p.unidadeVenda,
      preco: p.preco, fotoUrl: p.fotoUrl ?? '', disponivel: p.disponivel, ativo: p.ativo,
    });
    window.scrollTo({ top: 0 });
  }

  salvar(): void {
    // A foto ainda está sendo reduzida: salvar agora deixaria o produto sem ela.
    if (this.preparandoFoto()) return;
    const f = this.form()!;
    if (!f.nome.trim() || !f.categoriaId || !f.preco || f.preco <= 0) {
      this.erro.set('Preencha nome, categoria e preço.');
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    const { id, ...dados } = f;
    this.api
      .adminSalvarProduto(id, {
        ...dados,
        categoriaId: f.categoriaId,
        preco: Math.round(Number(f.preco) * 100) / 100,
        fotoUrl: this.removerFoto() ? null : f.fotoUrl.trim() || null,
        descricao: f.descricao.trim() || null,
      })
      .subscribe({
        next: (salvo) => {
          const foto = this.novaFoto
            ? this.api.adminEnviarFoto(salvo.id, this.novaFoto)
            : this.removerFoto() && f.fotoUrl
              ? this.api.adminRemoverFoto(salvo.id)
              : null;
          if (!foto) {
            this.concluir(id, salvo);
            return;
          }
          foto.subscribe({
            next: (comFoto) => this.concluir(id, comFoto),
            error: (e) => {
              this.concluir(id, salvo);
              this.erro.set(`${salvo.nome} foi salvo, mas a foto não: ${mensagemDeErro(e)}`);
            },
          });
        },
        error: (e) => {
          this.erro.set(mensagemDeErro(e));
          this.salvando.set(false);
        },
      });
  }

  private concluir(id: number | null, salvo: Produto): void {
    this.produtos.update((lista) =>
      id ? lista.map((p) => (p.id === id ? salvo : p)) : [...lista, salvo].sort((a, b) => a.nome.localeCompare(b.nome)),
    );
    this.form.set(null);
    this.salvando.set(false);
    this.limparFoto();
    this.mensagem.set(`${salvo.nome} salvo.`);
  }

  temFoto(f: Formulario): boolean {
    return !!this.previa() || (!!f.fotoUrl && !this.removerFoto());
  }

  async escolherFoto(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    this.preparandoFoto.set(true);
    try {
      const imagem = await compactarImagem(arquivo);
      this.limparFoto();
      this.novaFoto = imagem;
      this.previa.set(URL.createObjectURL(imagem));
      this.erro.set(null);
    } catch (e) {
      this.erro.set(e instanceof Error ? e.message : 'Não foi possível ler a imagem.');
    } finally {
      this.preparandoFoto.set(false);
    }
  }

  tirarFoto(): void {
    this.limparFoto();
    this.removerFoto.set(true);
  }

  private limparFoto(): void {
    const atual = this.previa();
    if (atual) URL.revokeObjectURL(atual);
    this.previa.set(null);
    this.novaFoto = null;
    this.removerFoto.set(false);
  }

  alternarDisponivel(p: Produto): void {
    this.api.adminDisponibilidade(p.id, !p.disponivel).subscribe({
      next: (salvo) => this.produtos.update((lista) => lista.map((x) => (x.id === p.id ? salvo : x))),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }
}

function semAcento(t: string): string {
  return t.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}
