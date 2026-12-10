import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CarrinhoService } from '../core/carrinho.service';
import { ClienteService } from '../core/cliente.service';
import { dataCurta, mensagemDeErro, quantidade, reais } from '../core/formato';
import { DadosCliente, FormaPagamento, Horario, NOME_PAGAMENTO } from '../core/modelos';
import { EntregaService } from './entrega.service';

@Component({
  selector: 'app-finalizar',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="conteudo pagina">
      <h1>Dados de entrega</h1>

      @if (carrinho.itens().length === 0) {
        <div class="vazio">
          <p>Seu carrinho está vazio.</p>
          <a routerLink="/produtos" class="botao">Escolher produtos</a>
        </div>
      } @else {
        @if (horario(); as h) {
          @if (!h.dentroDoHorario) {
            <p class="aviso">
              Já passou do horário de entrega de hoje. Se fizer o pedido agora, ele será entregue
              <strong>{{ dataCurta(h.dataEntrega) }}</strong>, e vamos pedir sua confirmação.
            </p>
          }
        }

        <form class="grade" (ngSubmit)="enviar()" novalidate>
          <div>
            <fieldset>
              <legend>Quem recebe</legend>
              <div class="linha-campos">
                <div class="campo">
                  <label for="nome">Nome</label>
                  <input id="nome" name="nome" autocomplete="name" [(ngModel)]="dados.nome" required />
                </div>
                <div class="campo">
                  <label for="telefone">Telefone (WhatsApp)</label>
                  <input id="telefone" name="telefone" type="tel" autocomplete="tel" inputmode="tel" placeholder="(31) 98888-7777" [(ngModel)]="dados.telefone" required />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend>Endereço</legend>
              <div class="campo">
                <label for="bairro">Bairro</label>
                <select id="bairro" name="bairro" [ngModel]="dados.bairro" (ngModelChange)="dados.bairro = $event; bairroAtual.set($event)" required>
                  <option value="">Escolha seu bairro</option>
                  @for (b of entrega.bairros(); track b.bairro) {
                    <option [value]="b.bairro">{{ b.bairro }}</option>
                  }
                </select>
              </div>
              <div class="linha-campos">
                <div class="campo largo">
                  <label for="logradouro">Rua</label>
                  <input id="logradouro" name="logradouro" autocomplete="address-line1" [(ngModel)]="dados.logradouro" required />
                </div>
                <div class="campo">
                  <label for="numero">Número</label>
                  <input id="numero" name="numero" [(ngModel)]="dados.numero" required />
                </div>
              </div>
              <div class="linha-campos">
                <div class="campo">
                  <label for="complemento">Complemento <span class="opcional">(opcional)</span></label>
                  <input id="complemento" name="complemento" placeholder="Apto, bloco" [(ngModel)]="dados.complemento" />
                </div>
                <div class="campo">
                  <label for="cep">CEP <span class="opcional">(opcional)</span></label>
                  <input id="cep" name="cep" inputmode="numeric" autocomplete="postal-code" placeholder="30000-000" [(ngModel)]="dados.cep" />
                </div>
              </div>
              <div class="campo">
                <label for="referencia">Ponto de referência <span class="opcional">(opcional)</span></label>
                <input id="referencia" name="referencia" [(ngModel)]="dados.referencia" />
              </div>
            </fieldset>

            <fieldset>
              <legend>Pagamento na entrega</legend>
              <div class="opcoes">
                @for (f of formas; track f) {
                  <label class="opcao" [class.marcada]="pagamento() === f">
                    <input type="radio" name="pagamento" [value]="f" [checked]="pagamento() === f" (change)="pagamento.set(f)" />
                    {{ nomePagamento[f] }}
                  </label>
                }
              </div>
              @if (pagamento() === 'DINHEIRO') {
                <div class="campo troco">
                  <label for="troco">Troco para quanto? <span class="opcional">(opcional)</span></label>
                  <input id="troco" name="troco" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Ex.: 100" [(ngModel)]="troco" />
                </div>
              }
              <div class="campo">
                <label for="obs">Observações <span class="opcional">(opcional)</span></label>
                <textarea id="obs" name="obs" maxlength="500" placeholder="Ex.: bananas mais verdes, tocar o interfone 12" [(ngModel)]="observacao"></textarea>
              </div>
            </fieldset>

            <label class="lembrar">
              <input type="checkbox" name="lembrar" [(ngModel)]="lembrar" />
              Lembrar meus dados neste aparelho
            </label>
          </div>

          <aside class="resumo">
            <h2>Resumo</h2>
            <ul>
              @for (i of carrinho.itens(); track i.produto.id) {
                <li><span>{{ quantidade(i.quantidade, i.produto.unidadeVenda) }} {{ i.produto.nome }}</span><span>{{ reais(i.produto.preco * i.quantidade) }}</span></li>
              }
            </ul>
            <dl>
              <div><dt>Produtos</dt><dd>{{ reais(carrinho.subtotal()) }}</dd></div>
              <div><dt>Entrega</dt><dd>{{ taxa() === null ? '—' : taxa() === 0 ? 'Grátis' : reais(taxa()!) }}</dd></div>
              <div class="total"><dt>Total{{ carrinho.aproximado() ? ' aproximado' : '' }}</dt><dd>{{ reais(carrinho.subtotal() + (taxa() ?? 0)) }}</dd></div>
            </dl>

            @if (erro()) {
              <p class="aviso erro" role="alert">{{ erro() }}</p>
            }
            <button class="botao laranja largo" type="submit" [disabled]="enviando()">
              {{ enviando() ? 'Enviando pedido…' : 'Fazer pedido' }}
            </button>
            <p class="dica">Você paga só quando receber.</p>
          </aside>
        </form>
      }
    </div>
  `,
  styles: `
    .pagina { padding-top: 2rem; }
    .grade { display: grid; grid-template-columns: 1fr 360px; gap: 2.5rem; align-items: start; }
    fieldset { border: 0; padding: 0; margin: 0 0 1.5rem; }
    legend { font: 600 1.3rem var(--fonte-titulo); color: var(--mata); margin-bottom: 0.75rem; }
    .largo { grid-column: span 2; }
    .opcional { font-weight: 400; color: var(--cinza); }
    .opcoes { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1rem; }
    .opcao { display: flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1rem; border: 1.5px solid var(--linha); border-radius: 999px; cursor: pointer; }
    .opcao.marcada { border-color: var(--mata); background: var(--fundo-2); font-weight: 700; }
    .troco { max-width: 240px; }
    .lembrar { display: flex; gap: 0.5rem; align-items: center; }
    .resumo { position: sticky; top: 90px; background: var(--fundo-2); border-radius: var(--raio); padding: 1.5rem; }
    .resumo h2 { font-size: 1.3rem; }
    ul { list-style: none; padding: 0; margin: 0 0 1rem; font-size: 0.95rem; }
    li, dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0; }
    dl { margin: 0 0 1rem; border-top: 1.5px solid var(--linha); padding-top: 0.5rem; }
    dt, dd { margin: 0; }
    .total { font-weight: 700; font-size: 1.15rem; }
    .dica { font-size: 0.88rem; color: var(--cinza); text-align: center; margin-top: 0.75rem; }
    @media (max-width: 860px) {
      .grade { grid-template-columns: 1fr; }
      .resumo { position: static; }
      .largo { grid-column: auto; }
    }
  `,
})
export class Finalizar {
  private api = inject(ApiService);
  private router = inject(Router);
  private cliente = inject(ClienteService);
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly entrega = inject(EntregaService);

  protected dados: DadosCliente = { ...this.cliente.dados() };
  protected troco: number | null = null;
  protected observacao = '';
  protected lembrar = true;

  protected readonly formas: FormaPagamento[] = ['PIX', 'CARTAO', 'DINHEIRO'];
  protected readonly nomePagamento = NOME_PAGAMENTO;
  protected readonly pagamento = signal<FormaPagamento>('PIX');
  protected readonly horario = signal<Horario | null>(null);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly bairroAtual = signal(this.dados.bairro);

  protected readonly taxa = computed(() => {
    this.entrega.bairros();
    const b = this.entrega.buscar(this.bairroAtual());
    return b ? this.entrega.taxa(b, this.carrinho.subtotal()) : null;
  });

  protected readonly reais = reais;
  protected readonly quantidade = quantidade;
  protected readonly dataCurta = dataCurta;

  constructor() {
    this.entrega.carregar();
    this.api.horario().subscribe({ next: (h) => this.horario.set(h), error: () => {} });
  }

  enviar(): void {
    const faltando = this.validar();
    if (faltando) {
      this.erro.set(faltando);
      return;
    }
    this.erro.set(null);
    this.enviando.set(true);
    const dados = { ...this.dados, cep: this.dados.cep.trim() };
    this.api
      .criarPedido({
        cliente: { ...dados, cep: dados.cep || (null as unknown as string) },
        itens: this.carrinho.itens().map((i) => ({ produtoId: i.produto.id, quantidade: i.quantidade })),
        formaPagamento: this.pagamento(),
        trocoPara: this.pagamento() === 'DINHEIRO' && this.troco ? Number(this.troco) : null,
        observacao: this.observacao.trim() || null,
      })
      .subscribe({
        next: (pedido) => {
          if (this.lembrar) this.cliente.salvarDados(dados);
          else this.cliente.esquecerDados();
          this.cliente.lembrarPedido({ codigo: pedido.codigo, criadoEm: pedido.criadoEm, total: pedido.total });
          this.carrinho.limpar();
          this.router.navigate(['/pedido', pedido.codigo]);
        },
        error: (e) => {
          this.erro.set(mensagemDeErro(e));
          this.enviando.set(false);
        },
      });
  }

  private validar(): string | null {
    const d = this.dados;
    if (!d.nome.trim()) return 'Informe seu nome.';
    const digitos = d.telefone.replace(/\D/g, '');
    if (digitos.length < 10 || digitos.length > 13) return 'Informe um telefone com DDD.';
    if (!d.bairro) return 'Escolha o bairro de entrega.';
    if (!d.logradouro.trim()) return 'Informe a rua.';
    if (!d.numero.trim()) return 'Informe o número.';
    if (d.cep && !/^\d{5}-?\d{3}$/.test(d.cep.trim())) return 'CEP inválido. Use o formato 30000-000.';
    if (this.carrinho.itens().some((i) => !i.produto.disponivel)) return 'Há itens em falta no carrinho.';
    return null;
  }
}
