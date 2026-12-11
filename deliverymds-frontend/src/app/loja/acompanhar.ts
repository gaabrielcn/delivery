import { Component, DOCUMENT, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { dataCurta, dataHora, horaCompleta, mensagemDeErro, quantidade, reais } from '../core/formato';
import { NOME_PAGAMENTO, NOME_STATUS, Pedido, StatusPedido } from '../core/modelos';

const ETAPAS: StatusPedido[] = ['RECEBIDO', 'EM_SEPARACAO', 'SAIU_PARA_ENTREGA', 'ENTREGUE'];
/** De quanto em quanto tempo a página busca o status do pedido. */
const INTERVALO_MS = 10_000;
/** Tempo mínimo do ícone girando, para dar para ver que atualizou. */
const GIRO_MINIMO_MS = 700;

@Component({
  selector: 'app-acompanhar',
  imports: [RouterLink],
  template: `
    <div class="conteudo pagina">
      @if (erro() && !pedido()) {
        <h1>Pedido não encontrado</h1>
        <p class="aviso erro">{{ erro() }}</p>
        <a routerLink="/meus-pedidos" class="botao contorno">Ver meus pedidos</a>
      } @else if (pedido(); as p) {
        <h1>{{ titulo() }}</h1>
        <p class="sub">Pedido feito em {{ dataHora(p.criadoEm) }} · entrega {{ dataCurta(p.dataEntregaPrevista) }}</p>

        @if (acompanhando()) {
          <button type="button" class="atualizacao" [class.falha]="semConexao()" (click)="carregar()"
                  title="Atualiza sozinho a cada 10 segundos. Toque para atualizar agora.">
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
        }

        @if (p.status === 'AGUARDANDO_CONFIRMACAO') {
          <div class="confirmar">
            <p>
              Seu pedido chegou depois do horário de entrega de hoje. Podemos entregar
              <strong>{{ dataCurta(p.dataEntregaPrevista) }}</strong>. Quer manter o pedido?
            </p>
            <div class="acoes">
              <button class="botao" type="button" [disabled]="agindo()" (click)="confirmar()">Sim, pode entregar {{ dataCurta(p.dataEntregaPrevista) }}</button>
              <button class="botao perigo" type="button" [disabled]="agindo()" (click)="cancelar()">Cancelar pedido</button>
            </div>
          </div>
        } @else if (p.status === 'CANCELADO') {
          <p class="aviso erro">Este pedido foi cancelado.</p>
        } @else {
          <ol class="etapas">
            @for (etapa of etapas; track etapa; let i = $index) {
              <li [class.feita]="i <= indiceAtual()" [class.atual]="i === indiceAtual()">
                {{ nomeStatus[etapa] }}
              </li>
            }
          </ol>
        }

        @if (erro()) {
          <p class="aviso erro" role="alert">{{ erro() }}</p>
        }

        <div class="detalhes">
          <section>
            <h2>Itens</h2>
            <ul class="itens">
              @for (i of p.itens; track i.produtoId) {
                <li><span>{{ quantidade(i.quantidade, i.unidadeVenda) }} {{ i.nome }}</span><span>{{ reais(i.subtotal) }}</span></li>
              }
            </ul>
            <dl>
              <div><dt>Produtos</dt><dd>{{ reais(p.subtotal) }}</dd></div>
              <div><dt>Entrega</dt><dd>{{ p.taxaEntrega === 0 ? 'Grátis' : reais(p.taxaEntrega) }}</dd></div>
              <div class="total"><dt>Total{{ p.totalAproximado ? ' aproximado' : '' }}</dt><dd>{{ reais(p.total) }}</dd></div>
            </dl>
            @if (p.totalAproximado) {
              <p class="dica">O valor final depende da pesagem dos itens vendidos por kg.</p>
            }
          </section>
          <section>
            <h2>Entrega</h2>
            <p>
              {{ p.nomeCliente }}<br />
              {{ p.logradouro }}, {{ p.numero }}{{ p.complemento ? ' - ' + p.complemento : '' }}<br />
              {{ p.bairro }}
              @if (p.referencia) {<br />{{ p.referencia }}}
            </p>
            <h2>Pagamento</h2>
            <p>
              {{ nomePagamento[p.formaPagamento] }}
              @if (p.trocoPara) {<br />Troco para {{ reais(p.trocoPara) }}}
            </p>
          </section>
        </div>

        <p>Dúvidas? Fale com a loja pelo <a href="https://wa.me/5531986630941" target="_blank" rel="noopener">WhatsApp</a>.</p>
      } @else {
        <p class="vazio">Carregando pedido…</p>
      }
    </div>
  `,
  styles: `
    .pagina { padding-top: 2rem; max-width: 860px; }
    .sub { color: var(--cinza); margin-bottom: 0.25rem; }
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
    .confirmar { background: var(--laranja-claro); border-radius: var(--raio); padding: 1.25rem 1.5rem; margin: 1.5rem 0; }
    .acoes { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .etapas { list-style: none; padding: 0; margin: 2rem 0 0.5rem; display: grid; grid-template-columns: repeat(4, 1fr); counter-reset: etapa; }
    .etapas li { counter-increment: etapa; position: relative; padding-top: 3rem; text-align: center; color: var(--cinza); font-weight: 700; font-size: 0.95rem; }
    .etapas li::before {
      content: counter(etapa);
      position: absolute; top: 0; left: 50%; transform: translateX(-50%); z-index: 1;
      width: 2.4rem; height: 2.4rem; border-radius: 50%;
      display: grid; place-items: center;
      background: #fff; border: 3px solid var(--linha); color: var(--cinza);
    }
    .etapas li + li::after { content: ''; position: absolute; top: 1.2rem; right: 50%; width: 100%; height: 3px; background: var(--linha); }
    .etapas li.feita { color: var(--mata); }
    .etapas li.feita::before { content: '✓'; background: var(--mata); border-color: var(--mata); color: #fff; }
    .etapas li.feita::after { background: var(--mata); }
    .etapas li.atual::before { content: counter(etapa); background: var(--laranja); border-color: var(--laranja); color: var(--mata); }
    .dica { font-size: 0.88rem; color: var(--cinza); }
    .detalhes { display: grid; grid-template-columns: 1.2fr 1fr; gap: 2rem; margin: 2rem 0; }
    .detalhes h2 { font-size: 1.25rem; }
    .itens { list-style: none; padding: 0; margin: 0 0 0.75rem; }
    .itens li, dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0; }
    dl { margin: 0; border-top: 1.5px solid var(--linha); padding-top: 0.4rem; }
    dt, dd { margin: 0; }
    .total { font-weight: 700; }
    @media (max-width: 640px) {
      .detalhes { grid-template-columns: 1fr; }
      .etapas li { font-size: 0.8rem; }
    }
  `,
})
export class Acompanhar {
  private api = inject(ApiService);
  readonly codigo = input.required<string>();

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly agindo = signal(false);
  protected readonly carregando = signal(false);
  protected readonly semConexao = signal(false);
  protected readonly atualizadoEm = signal<Date | null>(null);
  /** Pedido ainda pode mudar de status: a página continua buscando. */
  protected readonly acompanhando = computed(() => {
    const s = this.pedido()?.status;
    return !!s && s !== 'ENTREGUE' && s !== 'CANCELADO';
  });
  protected readonly etapas = ETAPAS;
  protected readonly nomeStatus = NOME_STATUS;
  protected readonly nomePagamento = NOME_PAGAMENTO;
  protected readonly indiceAtual = computed(() => ETAPAS.indexOf(this.pedido()?.status ?? 'RECEBIDO'));
  protected readonly titulo = computed(() => {
    const s = this.pedido()?.status;
    if (s === 'AGUARDANDO_CONFIRMACAO') return 'Confirme seu pedido';
    if (s === 'EM_SEPARACAO') return 'Separando seu pedido';
    if (s === 'SAIU_PARA_ENTREGA') return 'Pedido saiu para entrega';
    if (s === 'ENTREGUE') return 'Pedido entregue';
    if (s === 'CANCELADO') return 'Pedido cancelado';
    return 'Pedido recebido';
  });

  protected readonly reais = reais;
  protected readonly quantidade = quantidade;
  protected readonly dataCurta = dataCurta;
  protected readonly dataHora = dataHora;
  protected readonly horaCompleta = horaCompleta;

  constructor() {
    const documento = inject(DOCUMENT);
    // Com a aba escondida (outro app aberto no celular) não busca; ao voltar, atualiza na hora.
    const seVisivel = () => {
      if (!documento.hidden) this.carregar();
    };
    const relogio = setInterval(seVisivel, INTERVALO_MS);
    documento.addEventListener('visibilitychange', seVisivel);
    documento.defaultView?.addEventListener('online', seVisivel);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(relogio);
      documento.removeEventListener('visibilitychange', seVisivel);
      documento.defaultView?.removeEventListener('online', seVisivel);
    });
    queueMicrotask(() => this.carregar());
  }

  carregar(): void {
    if (this.carregando() || (this.pedido() && !this.acompanhando())) return;
    this.carregando.set(true);
    const inicio = Date.now();
    const terminar = () =>
      setTimeout(() => this.carregando.set(false), Math.max(0, GIRO_MINIMO_MS - (Date.now() - inicio)));
    this.api.pedido(this.codigo()).subscribe({
      next: (p) => {
        this.mostrar(p);
        this.erro.set(null);
        terminar();
      },
      error: (e) => {
        // Se o pedido já está na tela, uma falha passageira só aparece no aviso de atualização.
        if (this.pedido()) this.semConexao.set(true);
        else this.erro.set(mensagemDeErro(e));
        terminar();
      },
    });
  }

  private mostrar(p: Pedido): void {
    this.pedido.set(p);
    this.atualizadoEm.set(new Date());
    this.semConexao.set(false);
  }

  confirmar(): void {
    this.agir(this.api.confirmarPedido(this.codigo()));
  }

  cancelar(): void {
    this.agir(this.api.cancelarPedido(this.codigo()));
  }

  private agir(chamada: ReturnType<ApiService['confirmarPedido']>): void {
    this.agindo.set(true);
    chamada.subscribe({
      next: (p) => {
        this.mostrar(p);
        this.agindo.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.agindo.set(false);
      },
    });
  }
}
