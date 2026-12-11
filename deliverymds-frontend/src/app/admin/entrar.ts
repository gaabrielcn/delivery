import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { mensagemDeErro } from '../core/formato';

@Component({
  selector: 'app-entrar',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="tela">
      <form class="cartao" (ngSubmit)="entrar()">
        <img src="img/logo.jpg" alt="" width="64" height="64" />
        <h1>Painel da loja</h1>
        <div class="campo">
          <label for="email">E-mail</label>
          <input id="email" name="email" type="email" autocomplete="username" [(ngModel)]="email" required />
        </div>
        <div class="campo">
          <label for="senha">Senha</label>
          <input id="senha" name="senha" type="password" autocomplete="current-password" [(ngModel)]="senha" required />
        </div>
        @if (erro()) {
          <p class="aviso erro" role="alert">{{ erro() }}</p>
        }
        <button class="botao largo" type="submit" [disabled]="enviando()">{{ enviando() ? 'Entrando…' : 'Entrar' }}</button>
        <a routerLink="/" class="voltar">Voltar para o site</a>
      </form>
    </main>
  `,
  styles: `
    .tela { min-height: 100vh; display: grid; place-items: center; background: var(--mata); padding: 1rem; }
    .cartao { width: min(100%, 380px); background: #fff; border-radius: var(--raio); padding: 2rem; }
    img { border-radius: 50%; margin: 0 auto 1rem; }
    h1 { text-align: center; font-size: 1.6rem; }
    .voltar { display: block; text-align: center; margin-top: 1rem; }
  `,
})
export class Entrar {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected email = '';
  protected senha = '';
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal(false);

  constructor() {
    if (this.auth.token()) this.router.navigate(['/admin']);
  }

  entrar(): void {
    if (!this.email.trim() || !this.senha) {
      this.erro.set('Informe e-mail e senha.');
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.auth.entrar(this.email, this.senha).subscribe({
      next: () => this.router.navigate(['/admin']),
      error: (e) => {
        this.erro.set(e?.status === 401 ? 'E-mail ou senha incorretos.' : mensagemDeErro(e));
        this.enviando.set(false);
      },
    });
  }
}
