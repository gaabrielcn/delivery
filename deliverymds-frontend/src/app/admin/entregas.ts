import { Component, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { GIRO_MINIMO_MS, IndicadorAtualizacao, atualizarSozinho } from '../compartilhado/atualizacao';
import { ApiService } from '../core/api.service';
import { mensagemDeErro, reais } from '../core/formato';
import { Entregas, NOME_PAGAMENTO, Pedido } from '../core/modelos';

const INTERVALO_MS = 10_000;

/** Tela do entregador, feita para o celular: pega pedidos prontos, abre o Waze e marca a entrega. */
@Component({
  selector: 'app-entregas',
  imports: [IndicadorAtualizacao],
  template: `
    <div class="topo">
      <h1>Entregas</h1>
      <app-indicador-atualizacao [carregando]="carregando()" [semConexao]="semConexao()"
                                 [atualizadoEm]="atualizadoEm()" (atualizar)="carregar()" />
    </div>

    @if (mensagem()) {
      <p class="aviso ok" role="status">{{ mensagem() }}</p>
    }
    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    <section>
      <h2>Com você <span class="qtd">{{ comigo().length }}</span></h2>
      @for (p of comigo(); track p.id) {
        <article class="entrega comigo">
          <p class="bairro">{{ p.bairro }}</p>
          <p class="cliente">{{ p.nomeCliente }}</p>
          <p class="endereco">
            {{ p.logradouro }}, {{ p.numero }}{{ p.complemento ? ' - ' + p.complemento : '' }}
            @if (p.referencia) {<br /><span class="ref">{{ p.referencia }}</span>}
          </p>
          <div class="cobranca">
            <p><strong>{{ reais(p.total) }}</strong>{{ p.totalAproximado ? ' (aproximado)' : '' }} · {{ pagamento[p.formaPagamento] }}</p>
            @if (p.trocoPara) {
              <p>Troco para {{ reais(p.trocoPara) }}: levar {{ p.totalAproximado ? 'cerca de ' : '' }}{{ reais(p.trocoPara - p.total) }}</p>
            }
          </div>
          @if (p.observacao) {
            <p class="obs">{{ p.observacao }}</p>
          }
          <a class="botao largo waze" [href]="waze(p)" target="_blank" rel="noopener">Abrir no Waze</a>
          <div class="contatos">
            <a class="botao contorno" [href]="'tel:+55' + p.telefone">Ligar</a>
            <a class="botao contorno" [href]="'https://wa.me/55' + p.telefone" target="_blank" rel="noopener">WhatsApp</a>
          </div>
          @if (confirmando() === p.id) {
            <div class="confirmar">
              <p>Confirmar que {{ p.nomeCliente }} recebeu o pedido?</p>
              <button type="button" class="botao largo" [disabled]="ocupado() === p.id" (click)="entregar(p)">Sim, entreguei</button>
              <button type="button" class="link-botao" (click)="confirmando.set(null)">Voltar</button>
            </div>
          } @else {
            <button type="button" class="botao largo entregue" (click)="confirmando.set(p.id)">Entregue</button>
          }
        </article>
      } @empty {
        <p class="nada">Nenhum pedido com você agora.</p>
      }
    </section>

    <section>
      <h2>Prontos para sair <span class="qtd laranja">{{ prontos().length }}</span></h2>
      @for (p of prontos(); track p.id) {
        <article class="entrega">
          <p class="bairro">{{ p.bairro }}</p>
          <p class="cliente">{{ p.nomeCliente }}</p>
          <p class="endereco">{{ p.logradouro }}, {{ p.numero }}{{ p.complemento ? ' - ' + p.complemento : '' }}</p>
          <p class="resumo">
            {{ volumes(p) }} · {{ reais(p.total) }}{{ p.totalAproximado ? ' (aprox.)' : '' }} · {{ pagamento[p.formaPagamento] }}
          </p>
          <button type="button" class="botao laranja largo" [disabled]="ocupado() === p.id" (click)="sair(p)">Saí para entrega</button>
        </article>
      } @empty {
        <p class="nada">Nenhum pedido pronto. Quando a loja deixar um pronto, ele aparece aqui sozinho.</p>
      }
    </section>

    @if (entregues().length) {
      <details class="entregues">
        <summary>Entregues hoje por você ({{ entregues().length }})</summary>
        <ul>
          @for (p of entregues(); track p.id) {
            <li><span class="hora">{{ hora(p.atualizadoEm) }}</span> {{ p.nomeCliente }} · {{ p.bairro }}</li>
          }
        </ul>
      </details>
    }
  `,
  styles: `
    :host { display: block; max-width: 560px; }
    .topo { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 1rem; }
    .topo h1 { margin-bottom: 0.25rem; }
    section { margin-top: 1.5rem; }
    h2 { font-size: 1.15rem; display: flex; align-items: center; gap: 0.5rem; }
    .qtd { background: var(--mata); color: #fff; border-radius: 999px; min-width: 1.6rem; text-align: center; font-size: 0.85rem; padding: 0.1rem 0.5rem; }
    .qtd.laranja { background: var(--laranja); color: var(--mata); }
    .entrega { background: #fff; border-radius: var(--raio); padding: 1rem 1.1rem 1.1rem; margin-bottom: 1rem; border-left: 6px solid var(--laranja); }
    .entrega.comigo { border-left-color: var(--mata); }
    .entrega p { margin: 0 0 0.35rem; }
    .bairro { font-weight: 700; color: var(--folha); font-size: 0.95rem; }
    .cliente { font-weight: 700; font-size: 1.15rem; }
    .endereco { font-size: 1.05rem; line-height: 1.4; }
    .ref { color: var(--cinza); }
    .cobranca { background: var(--fundo-2); border-radius: var(--raio-pequeno); padding: 0.6rem 0.75rem; margin: 0.6rem 0; }
    .cobranca p:last-child { margin-bottom: 0; }
    .obs { background: var(--laranja-claro); border-radius: var(--raio-pequeno); padding: 0.5rem 0.75rem; }
    .resumo { color: var(--cinza); margin-bottom: 0.8rem !important; }
    .botao.largo { width: 100%; justify-content: center; margin-top: 0.4rem; }
    .waze { background: #33ccff; border-color: #33ccff; color: #0b2a3a; }
    .contatos { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-top: 0.5rem; }
    .contatos .botao { justify-content: center; }
    .entregue { margin-top: 0.9rem !important; }
    .confirmar { margin-top: 0.9rem; border-top: 1.5px solid var(--linha); padding-top: 0.75rem; text-align: center; }
    .confirmar p { font-weight: 600; }
    .nada { color: var(--cinza); }
    .entregues { margin-top: 1.5rem; background: #fff; border-radius: var(--raio); padding: 0.8rem 1rem; }
    .entregues summary { cursor: pointer; font-weight: 600; }
    .entregues ul { list-style: none; padding: 0; margin: 0.6rem 0 0; }
    .entregues li { padding: 0.3rem 0; border-top: 1px solid var(--linha); }
    .hora { color: var(--cinza); font-variant-numeric: tabular-nums; margin-right: 0.4rem; }
  `,
})
export class EntregasEntregador {
  private api = inject(ApiService);
  private readonly dados = signal<Entregas>({ prontos: [], comigo: [], entreguesHoje: [] });
  protected readonly prontos = computed(() => this.dados().prontos);
  protected readonly comigo = computed(() => this.dados().comigo);
  protected readonly entregues = computed(() => [...this.dados().entreguesHoje].reverse());
  protected readonly carregando = signal(false);
  protected readonly semConexao = signal(false);
  protected readonly atualizadoEm = signal<Date | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly ocupado = signal<number | null>(null);
  protected readonly confirmando = signal<number | null>(null);
  protected readonly pagamento = NOME_PAGAMENTO;
  protected readonly reais = reais;

  constructor() {
    atualizarSozinho(INTERVALO_MS, () => this.carregar());
    queueMicrotask(() => this.carregar());
  }

  carregar(): void {
    if (this.carregando()) return;
    this.carregando.set(true);
    const inicio = Date.now();
    const terminar = () =>
      setTimeout(() => this.carregando.set(false), Math.max(0, GIRO_MINIMO_MS - (Date.now() - inicio)));
    this.api.entregas().subscribe({
      next: (e) => {
        this.dados.set(e);
        this.atualizadoEm.set(new Date());
        this.semConexao.set(false);
        terminar();
      },
      error: (e) => {
        if (this.atualizadoEm()) this.semConexao.set(true);
        else this.erro.set(mensagemDeErro(e));
        terminar();
      },
    });
  }

  sair(p: Pedido): void {
    this.agir(p, this.api.sairParaEntrega(p.id), `Pedido de ${p.nomeCliente} está com você. Boa entrega!`);
  }

  entregar(p: Pedido): void {
    this.agir(p, this.api.marcarEntregue(p.id), `Entrega para ${p.nomeCliente} confirmada.`);
  }

  /** Link do Waze que já abre navegando até o endereço do cliente. */
  waze(p: Pedido): string {
    const endereco = `${p.logradouro}, ${p.numero}, ${p.bairro}, Belo Horizonte - MG${p.cep ? ', ' + p.cep : ''}`;
    return `https://waze.com/ul?q=${encodeURIComponent(endereco)}&navigate=yes`;
  }

  volumes(p: Pedido): string {
    return p.itens.length === 1 ? '1 item' : `${p.itens.length} itens`;
  }

  hora(iso: string): string {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  private agir(p: Pedido, chamada: Observable<Pedido>, sucesso: string): void {
    this.ocupado.set(p.id);
    this.erro.set(null);
    this.mensagem.set(null);
    chamada.subscribe({
      next: () => {
        this.ocupado.set(null);
        this.confirmando.set(null);
        this.mensagem.set(sucesso);
        this.carregar();
      },
      error: (e) => {
        this.ocupado.set(null);
        this.erro.set(mensagemDeErro(e));
        this.carregar();
      },
    });
  }
}
