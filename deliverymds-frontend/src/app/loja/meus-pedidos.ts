import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClienteService } from '../core/cliente.service';
import { dataHora, reais } from '../core/formato';

@Component({
  selector: 'app-meus-pedidos',
  imports: [RouterLink],
  template: `
    <div class="conteudo pagina">
      <h1>Meus pedidos</h1>
      @if (cliente.pedidos().length === 0) {
        <div class="vazio">
          <p>Os pedidos feitos neste aparelho aparecem aqui.</p>
          <a routerLink="/produtos" class="botao">Fazer um pedido</a>
        </div>
      } @else {
        <ul>
          @for (p of cliente.pedidos(); track p.codigo) {
            <li>
              <a [routerLink]="['/pedido', p.codigo]">Pedido de {{ dataHora(p.criadoEm) }}</a>
              <span>{{ reais(p.total) }}</span>
            </li>
          }
        </ul>
        <p class="dica">Para ver os pedidos em outro aparelho, guarde o link de cada pedido.</p>
      }
    </div>
  `,
  styles: `
    .pagina { padding-top: 2rem; max-width: 700px; }
    ul { list-style: none; padding: 0; }
    li { display: flex; justify-content: space-between; padding: 0.9rem 0; border-bottom: 1px solid var(--linha); }
    .dica { color: var(--cinza); font-size: 0.9rem; }
  `,
})
export class MeusPedidos {
  protected readonly cliente = inject(ClienteService);
  protected readonly reais = reais;
  protected readonly dataHora = dataHora;
}
