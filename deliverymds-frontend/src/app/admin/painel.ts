import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-painel',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topo">
      <div class="conteudo barra">
        <strong class="nome">Painel da loja</strong>
        <nav aria-label="Seções do painel">
          @if (auth.sessao()?.usuario?.papel === 'ENTREGADOR') {
            <a routerLink="entregas" routerLinkActive="ativo">Entregas</a>
          } @else {
            <a routerLink="pedidos" routerLinkActive="ativo">Pedidos</a>
            <a routerLink="produtos" routerLinkActive="ativo">Produtos</a>
            <a routerLink="categorias" routerLinkActive="ativo">Categorias</a>
            <a routerLink="entrega" routerLinkActive="ativo">Entrega</a>
            @if (auth.sessao()?.usuario?.papel === 'DONO') {
              <a routerLink="equipe" routerLinkActive="ativo">Equipe</a>
            }
          }
        </nav>
        <div class="usuario">
          <a routerLink="conta">{{ auth.sessao()?.usuario?.nome }}</a>
          @if (auth.sessao()?.usuario?.papel !== 'ENTREGADOR') {
            <a routerLink="/" target="_blank">Ver site</a>
          }
          <button type="button" class="link-botao" (click)="auth.sair()">Sair</button>
        </div>
      </div>
    </header>
    <main class="conteudo corpo">
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100vh; background: var(--fundo-2); }
    .topo { background: var(--mata); color: #fff; }
    .barra { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 2rem; min-height: 60px; }
    .nome { font: 600 1.15rem var(--fonte-titulo); color: var(--laranja); }
    nav { display: flex; gap: 0.25rem; flex-wrap: wrap; }
    nav a { color: #fff; text-decoration: none; padding: 0.5rem 0.9rem; border-radius: 999px; }
    nav a.ativo { background: #fff; color: var(--mata); font-weight: 700; }
    .usuario { margin-left: auto; display: flex; gap: 1rem; align-items: center; font-size: 0.92rem; }
    .usuario a, .usuario .link-botao { color: #fff; }
    .corpo { padding: 1.5rem 0 3rem; }
  `,
})
export class Painel {
  protected readonly auth = inject(AuthService);
}
