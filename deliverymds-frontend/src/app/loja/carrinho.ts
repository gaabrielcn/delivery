import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FotoProduto } from '../compartilhado/foto-produto';
import { CarrinhoService } from '../core/carrinho.service';
import { ClienteService } from '../core/cliente.service';
import { porUnidade, reais } from '../core/formato';
import { EntregaService } from './entrega.service';
import { SeletorQuantidade } from './seletor-quantidade';

@Component({
  selector: 'app-carrinho',
  imports: [RouterLink, FotoProduto, SeletorQuantidade],
  template: `
    <div class="conteudo pagina">
      <h1>Seu carrinho</h1>

      @if (carrinho.itens().length === 0) {
        <div class="vazio">
          <p>Seu carrinho está vazio.</p>
          <a routerLink="/produtos" class="botao">Escolher produtos</a>
        </div>
      } @else {
        <div class="grade">
          <ul class="itens">
            @for (item of carrinho.itens(); track item.produto.id) {
              <li>
                <app-foto-produto class="miniatura" [url]="item.produto.fotoUrl" [nome]="item.produto.nome" [pequena]="true" />
                <div class="descricao">
                  <strong>{{ item.produto.nome }}</strong>
                  <span class="unitario">{{ reais(item.produto.preco) }}{{ porUnidade(item.produto.unidadeVenda) }}</span>
                  @if (!item.produto.disponivel) {
                    <span class="etiqueta falta">Em falta: remova para continuar</span>
                  }
                </div>
                <app-seletor-quantidade class="qtd" [produto]="item.produto" />
                <span class="valor">{{ reais(item.produto.preco * item.quantidade) }}</span>
                <button type="button" class="link-botao remover" (click)="carrinho.remover(item.produto.id)">Remover</button>
              </li>
            }
          </ul>

          <aside class="resumo">
            <label class="campo">
              <span class="rotulo">Bairro de entrega</span>
              <select [value]="bairroEscolhido()" (change)="escolherBairro($any($event.target).value)">
                <option value="">Escolha seu bairro</option>
                @for (b of entrega.bairros(); track b.bairro) {
                  <option [value]="b.bairro">{{ b.bairro }}</option>
                }
              </select>
              <span class="dica">Não achou seu bairro? Ainda não entregamos nele.</span>
            </label>

            <dl>
              <div><dt>Produtos</dt><dd>{{ reais(carrinho.subtotal()) }}</dd></div>
              <div>
                <dt>Entrega</dt>
                <dd>
                  @if (bairro(); as b) {
                    {{ taxa() === 0 ? 'Grátis' : reais(taxa()!) }}
                  } @else {
                    escolha o bairro
                  }
                </dd>
              </div>
              <div class="total"><dt>Total{{ carrinho.aproximado() ? ' aproximado' : '' }}</dt><dd>{{ reais(carrinho.subtotal() + (taxa() ?? 0)) }}</dd></div>
            </dl>

            @if (faltaParaGratis(); as falta) {
              <p class="aviso">Faltam {{ reais(falta) }} para a entrega sair grátis.</p>
            }
            @if (carrinho.aproximado()) {
              <p class="dica">Itens por kg são pesados na hora de separar. O valor final pode variar um pouco.</p>
            }

            <a routerLink="/finalizar" class="botao laranja largo" [class.bloqueado]="!podeSeguir()" [attr.aria-disabled]="!podeSeguir()" (click)="!podeSeguir() && $event.preventDefault()">
              Continuar para entrega
            </a>
            @if (temEmFalta()) {
              <p class="dica erro">Remova os itens em falta para continuar.</p>
            }
            <a routerLink="/produtos" class="voltar">Adicionar mais produtos</a>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .pagina {
      padding-top: 2rem;
    }
    .grade {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 2.5rem;
      align-items: start;
    }
    .itens {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .itens li {
      display: grid;
      grid-template-columns: 64px 1fr 170px 100px;
      grid-template-areas: 'foto desc qtd valor' 'foto desc remover remover';
      gap: 0.25rem 1rem;
      align-items: center;
      padding: 1rem 0;
      border-bottom: 1px solid var(--linha);
    }
    .miniatura { grid-area: foto; }
    .descricao { grid-area: desc; display: flex; flex-direction: column; }
    .unitario { color: var(--cinza); font-size: 0.92rem; }
    .qtd { grid-area: qtd; }
    .valor { grid-area: valor; text-align: right; font-weight: 700; }
    .remover { grid-area: remover; justify-self: end; font-size: 0.9rem; }
    .resumo {
      position: sticky;
      top: 90px;
      background: var(--fundo-2);
      border-radius: var(--raio);
      padding: 1.5rem;
    }
    dl { margin: 0 0 1rem; }
    dl div { display: flex; justify-content: space-between; padding: 0.35rem 0; }
    dt, dd { margin: 0; }
    .total { border-top: 1.5px solid var(--linha); margin-top: 0.4rem; padding-top: 0.7rem !important; font-weight: 700; font-size: 1.15rem; }
    .dica { font-size: 0.88rem; color: var(--cinza); }
    .dica.erro { color: var(--tomate); }
    .bloqueado { opacity: 0.5; cursor: not-allowed; }
    .voltar { display: block; text-align: center; margin-top: 1rem; }
    @media (max-width: 860px) {
      .grade { grid-template-columns: 1fr; }
      .resumo { position: static; }
      .itens li {
        grid-template-columns: 52px 1fr auto;
        grid-template-areas: 'foto desc valor' 'qtd qtd remover';
      }
      .qtd { max-width: 190px; }
    }
  `,
})
export class Carrinho {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly entrega = inject(EntregaService);
  private cliente = inject(ClienteService);

  protected readonly bairroEscolhido = computed(() => this.cliente.dados().bairro);
  protected readonly bairro = computed(() => this.entrega.buscar(this.bairroEscolhido()));
  protected readonly taxa = computed(() => {
    const b = this.bairro();
    return b ? this.entrega.taxa(b, this.carrinho.subtotal()) : null;
  });
  protected readonly faltaParaGratis = computed(() => {
    const b = this.bairro();
    if (!b || b.valorMinimoFreteGratis === null) return null;
    const falta = b.valorMinimoFreteGratis - this.carrinho.subtotal();
    return falta > 0 ? Math.round(falta * 100) / 100 : null;
  });
  protected readonly temEmFalta = computed(() => this.carrinho.itens().some((i) => !i.produto.disponivel));
  protected readonly podeSeguir = computed(() => !!this.bairro() && !this.temEmFalta());

  protected readonly reais = reais;
  protected readonly porUnidade = porUnidade;

  constructor() {
    this.entrega.carregar();
  }

  escolherBairro(bairro: string): void {
    this.cliente.salvarDados({ ...this.cliente.dados(), bairro });
  }
}
