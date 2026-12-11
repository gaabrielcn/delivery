import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { dataCurta, dataHora, mensagemDeErro, quantidade, reais } from '../core/formato';
import { NOME_PAGAMENTO, NOME_STATUS, Pedido, StatusPedido } from '../core/modelos';

type Filtro = 'abertos' | 'ENTREGUE' | 'CANCELADO';

const PROXIMO: Partial<Record<StatusPedido, { status: StatusPedido; acao: string }>> = {
  RECEBIDO: { status: 'EM_SEPARACAO', acao: 'Começar a separar' },
  EM_SEPARACAO: { status: 'PRONTO_PARA_ENTREGA', acao: 'Pronto para entrega' },
  PRONTO_PARA_ENTREGA: { status: 'SAIU_PARA_ENTREGA', acao: 'Saiu para entrega' },
  SAIU_PARA_ENTREGA: { status: 'ENTREGUE', acao: 'Marcar como entregue' },
};

@Component({
  selector: 'app-pedidos-admin',
  template: `
    <div class="cabecalho">
      <h1>Pedidos</h1>
      <div class="filtros" role="tablist">
        <button type="button" role="tab" [attr.aria-selected]="filtro() === 'abertos'" (click)="mudarFiltro('abertos')">Em aberto</button>
        <button type="button" role="tab" [attr.aria-selected]="filtro() === 'ENTREGUE'" (click)="mudarFiltro('ENTREGUE')">Entregues</button>
        <button type="button" role="tab" [attr.aria-selected]="filtro() === 'CANCELADO'" (click)="mudarFiltro('CANCELADO')">Cancelados</button>
      </div>
      <span class="atualizado">Atualiza a cada 20 segundos</span>
    </div>

    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    @if (filtro() === 'abertos') {
      <div class="colunas">
        @for (coluna of colunas; track coluna.status) {
          <section class="coluna">
            <h2>{{ coluna.titulo }} <span class="qtd">{{ porStatus()[coluna.status]?.length ?? 0 }}</span></h2>
            @for (p of porStatus()[coluna.status] ?? []; track p.id) {
              <ng-container *ngTemplateOutlet="cartao; context: { $implicit: p }" />
            } @empty {
              <p class="nada">Nenhum pedido.</p>
            }
          </section>
        }
      </div>
    } @else {
      <div class="lista">
        @for (p of pedidos(); track p.id) {
          <ng-container *ngTemplateOutlet="cartao; context: { $implicit: p }" />
        } @empty {
          <p class="nada">Nenhum pedido.</p>
        }
      </div>
    }

    <ng-template #cartao let-p>
      <article class="pedido" [class.esperando]="p.status === 'AGUARDANDO_CONFIRMACAO'">
        <header>
          <strong>{{ p.nomeCliente }}</strong>
          <span class="hora">{{ dataHora(p.criadoEm) }}</span>
        </header>
        <p class="entrega">
          Entrega {{ dataCurta(p.dataEntregaPrevista) }} · {{ p.bairro }}<br />
          {{ p.logradouro }}, {{ p.numero }}{{ p.complemento ? ' - ' + p.complemento : '' }}
          @if (p.referencia) {<br /><em>{{ p.referencia }}</em>}
        </p>
        <p><a [href]="'https://wa.me/55' + p.telefone" target="_blank" rel="noopener">{{ telefone(p.telefone) }}</a></p>
        <ul>
          @for (i of p.itens; track i.produtoId) {
            <li>{{ quantidade(i.quantidade, i.unidadeVenda) }} {{ i.nome }}</li>
          }
        </ul>
        @if (p.observacao) {
          <p class="obs">{{ p.observacao }}</p>
        }
        <p class="valores">
          <strong>{{ reais(p.total) }}</strong>{{ p.totalAproximado ? ' (aprox.)' : '' }} · {{ pagamentoDe(p) }}
          @if (p.trocoPara) { · troco para {{ reais(p.trocoPara) }} }
          <br /><span class="frete">Entrega: {{ p.taxaEntrega === 0 ? 'grátis' : reais(p.taxaEntrega) }}</span>
        </p>

        @if (p.status === 'PRONTO_PARA_ENTREGA') {
          <p class="entregador">Esperando um entregador pegar.</p>
        } @else if (p.status === 'SAIU_PARA_ENTREGA' && p.entregador) {
          <p class="entregador">Com {{ p.entregador }}</p>
        } @else if (p.status === 'ENTREGUE' && p.entregador) {
          <p class="entregador">Entregue por {{ p.entregador }}</p>
        }
        @if (p.status === 'AGUARDANDO_CONFIRMACAO') {
          <p class="aviso">Feito fora do horário. Esperando o cliente confirmar a entrega.</p>
        } @else if (p.status === 'ENTREGUE' || p.status === 'CANCELADO') {
          <span class="etiqueta">{{ statusDe(p) }}</span>
        }

        <div class="acoes">
          @if (proximoDe(p); as prox) {
            <button type="button" class="botao" [disabled]="ocupado() === p.id" (click)="mudar(p, prox.status)">{{ prox.acao }}</button>
          }
          @if (p.status !== 'ENTREGUE' && p.status !== 'CANCELADO') {
            @if (confirmandoCancelamento() === p.id) {
              <button type="button" class="botao perigo pequeno" (click)="mudar(p, 'CANCELADO')">Confirmar cancelamento</button>
              <button type="button" class="link-botao" (click)="confirmandoCancelamento.set(null)">Voltar</button>
            } @else {
              <button type="button" class="link-botao cancelar" (click)="confirmandoCancelamento.set(p.id)">Cancelar pedido</button>
            }
          }
        </div>
      </article>
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
  styles: `
    .cabecalho { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 2rem; margin-bottom: 1.25rem; }
    .cabecalho h1 { margin: 0; }
    .filtros { display: flex; gap: 0.4rem; }
    .filtros button { padding: 0.45rem 1rem; border-radius: 999px; border: 1.5px solid var(--linha); background: #fff; font: 700 0.92rem var(--fonte-texto); cursor: pointer; color: var(--mata); }
    .filtros button[aria-selected='true'] { background: var(--mata); color: #fff; border-color: var(--mata); }
    .atualizado { color: var(--cinza); font-size: 0.85rem; margin-left: auto; }
    .colunas { display: grid; grid-template-columns: repeat(5, minmax(200px, 1fr)); gap: 1rem; overflow-x: auto; align-items: start; }
    .coluna h2 { font-size: 1.05rem; display: flex; justify-content: space-between; }
    .qtd { background: var(--mata); color: #fff; border-radius: 999px; min-width: 1.6rem; text-align: center; font-size: 0.85rem; padding: 0.1rem 0.5rem; }
    .lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }
    .pedido { background: #fff; border-radius: var(--raio); padding: 1rem; margin-bottom: 1rem; border-top: 5px solid var(--folha); font-size: 0.95rem; }
    .pedido.esperando { border-top-color: var(--laranja); }
    .pedido header { display: flex; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.5rem; }
    .hora { color: var(--cinza); font-size: 0.85rem; }
    .entregador { font-weight: 600; color: var(--mata); }
    .pedido p { margin: 0 0 0.5rem; }
    .pedido ul { margin: 0 0 0.5rem; padding-left: 1.1rem; }
    .obs { background: var(--laranja-claro); padding: 0.4rem 0.6rem; border-radius: var(--raio-pequeno); }
    .frete { color: var(--cinza); font-size: 0.88rem; }
    .acoes { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; margin-top: 0.75rem; }
    .cancelar { color: var(--tomate); font-size: 0.88rem; }
    .nada { color: var(--cinza); }
  `,
})
export class PedidosAdmin {
  private api = inject(ApiService);

  protected readonly filtro = signal<Filtro>('abertos');
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly erro = signal<string | null>(null);
  protected readonly ocupado = signal<number | null>(null);
  protected readonly confirmandoCancelamento = signal<number | null>(null);

  protected readonly colunas: { status: StatusPedido; titulo: string }[] = [
    { status: 'RECEBIDO', titulo: 'Novos' },
    { status: 'EM_SEPARACAO', titulo: 'Em separação' },
    { status: 'PRONTO_PARA_ENTREGA', titulo: 'Pronto para entrega' },
    { status: 'SAIU_PARA_ENTREGA', titulo: 'Saiu para entrega' },
    { status: 'AGUARDANDO_CONFIRMACAO', titulo: 'Esperando cliente' },
  ];
  protected readonly porStatus = computed(() => {
    const grupos: Partial<Record<StatusPedido, Pedido[]>> = {};
    for (const p of this.pedidos()) (grupos[p.status] ??= []).push(p);
    return grupos;
  });

  protected readonly reais = reais;
  protected readonly quantidade = quantidade;
  protected readonly dataHora = dataHora;
  protected readonly dataCurta = dataCurta;

  constructor() {
    this.carregar();
    const relogio = setInterval(() => this.carregar(), 20_000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }

  mudarFiltro(f: Filtro): void {
    this.filtro.set(f);
    this.pedidos.set([]);
    this.carregar();
  }

  carregar(): void {
    const f = this.filtro();
    this.api.adminPedidos(f === 'abertos' ? [] : [f]).subscribe({
      next: (lista) => {
        // Entregues e cancelados: os mais recentes primeiro.
        this.pedidos.set(f === 'abertos' ? lista : [...lista].reverse());
        this.erro.set(null);
      },
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  mudar(p: Pedido, status: StatusPedido): void {
    this.ocupado.set(p.id);
    this.confirmandoCancelamento.set(null);
    this.api.adminMudarStatus(p.id, status).subscribe({
      next: () => {
        this.ocupado.set(null);
        this.carregar();
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.ocupado.set(null);
      },
    });
  }

  pagamentoDe(p: Pedido): string {
    return NOME_PAGAMENTO[p.formaPagamento];
  }

  statusDe(p: Pedido): string {
    return NOME_STATUS[p.status];
  }

  proximoDe(p: Pedido) {
    return PROXIMO[p.status] ?? null;
  }

  telefone(t: string): string {
    return t.length === 11 ? `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}` : `(${t.slice(0, 2)}) ${t.slice(2, 6)}-${t.slice(6)}`;
  }
}
