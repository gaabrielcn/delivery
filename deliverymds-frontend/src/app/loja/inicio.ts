import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { dataCurta } from '../core/formato';
import { Horario } from '../core/modelos';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  template: `
    <section class="capa">
      <div class="conteudo grade">
        <div class="texto">
          <h1>A feira da Mem de Sá na sua porta</h1>
          <p class="sub">
            Escolha frutas, verduras, legumes e ovos pelo site. A gente separa, pesa e leva até você. Paga só na entrega.
          </p>

          <p class="prazo" [class.fora]="horario() && !horario()!.dentroDoHorario">
            @if (horario(); as h) {
              @if (h.dentroDoHorario) {
                Pedindo agora, você recebe <strong>hoje</strong>.
              } @else {
                Pedindo agora, você recebe <strong>{{ dataCurta(h.dataEntrega) }}</strong>.
              }
            } @else {
              Pedidos até 16h (sábado até 12h) chegam no mesmo dia.
            }
          </p>

          <a routerLink="/produtos" class="botao laranja grande">Escolher produtos</a>
        </div>
        <div class="foto">
          <img src="img/sacolao1.jpg" alt="Banca do Hortifruti Mem de Sá com tomates, verduras e frutas" width="720" height="720" />
        </div>
      </div>
    </section>

    <section class="conteudo regras">
      <div>
        <h2>Entrega</h2>
        <p>
          Entregamos em bairros de Belo Horizonte. Na região mais próxima da loja, compras a partir de R$ 50 não
          pagam entrega. Escolha seu bairro no carrinho para ver o valor.
        </p>
      </div>
      <div>
        <h2>Pagamento</h2>
        <p>Você paga quando o pedido chega: dinheiro, cartão na maquininha ou Pix.</p>
      </div>
      <div>
        <h2>Produtos por quilo</h2>
        <p>
          O preço de itens vendidos por kg é aproximado. O valor final é o da pesagem, feita na hora de separar o seu
          pedido.
        </p>
      </div>
    </section>
  `,
  styles: `
    .capa {
      background: var(--fundo-2);
      padding: 3rem 0 3.5rem;
      overflow: hidden;
    }
    .grade {
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 3rem;
      align-items: center;
    }
    h1 {
      font-size: clamp(2.3rem, 6vw, 4rem);
      max-width: 13ch;
    }
    .sub {
      font-size: 1.2rem;
      max-width: 34em;
    }
    .prazo {
      display: block;
      width: fit-content;
      padding: 0.6rem 1rem;
      border-left: 5px solid var(--folha);
      background: #fff;
      border-radius: 0 var(--raio-pequeno) var(--raio-pequeno) 0;
      margin-bottom: 1.75rem;
    }
    .prazo.fora {
      border-color: var(--laranja);
    }
    .grande {
      min-height: 56px;
      padding-inline: 2rem;
      font-size: 1.1rem;
    }
    .foto {
      position: relative;
      justify-self: center;
      width: min(100%, 440px);
    }
    .foto img {
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 50%;
      border: 14px solid var(--laranja);
    }
    .foto::before {
      content: '';
      position: absolute;
      inset: auto -18px -18px auto;
      width: 38%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--mata);
      z-index: -0;
    }
    .foto img {
      position: relative;
      z-index: 1;
    }
    .regras {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 2rem;
      padding-top: 3rem;
    }
    .regras h2 {
      font-size: 1.4rem;
    }
    @media (max-width: 760px) {
      .grade {
        grid-template-columns: 1fr;
        gap: 2rem;
      }
      .foto {
        width: min(80%, 320px);
        order: -1;
      }
    }
  `,
})
export class Inicio {
  private api = inject(ApiService);
  protected readonly horario = signal<Horario | null>(null);
  protected readonly dataCurta = dataCurta;

  constructor() {
    this.api.horario().subscribe({ next: (h) => this.horario.set(h), error: () => {} });
  }
}
