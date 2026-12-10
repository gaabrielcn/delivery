import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensagemDeErro } from '../core/formato';

@Component({
  selector: 'app-conta',
  imports: [FormsModule],
  template: `
    <h1>Minha conta</h1>
    <p>{{ auth.sessao()?.usuario?.nome }} · {{ auth.sessao()?.usuario?.email }}</p>

    <form class="cartao" (ngSubmit)="trocar()">
      <h2>Trocar senha</h2>
      <div class="campo">
        <label for="atual">Senha atual</label>
        <input id="atual" name="atual" type="password" autocomplete="current-password" [(ngModel)]="atual" />
      </div>
      <div class="campo">
        <label for="nova">Nova senha</label>
        <input id="nova" name="nova" type="password" autocomplete="new-password" [(ngModel)]="nova" />
        <span class="dica">Pelo menos 8 caracteres.</span>
      </div>
      <div class="campo">
        <label for="repetir">Repita a nova senha</label>
        <input id="repetir" name="repetir" type="password" autocomplete="new-password" [(ngModel)]="repetir" />
      </div>
      @if (erro()) {
        <p class="aviso erro" role="alert">{{ erro() }}</p>
      }
      @if (ok()) {
        <p class="aviso ok" role="status">Senha trocada. Use a nova senha no próximo login.</p>
      }
      <button class="botao" type="submit" [disabled]="enviando()">{{ enviando() ? 'Salvando…' : 'Trocar senha' }}</button>
    </form>
  `,
  styles: `
    .cartao { background: #fff; border-radius: var(--raio); padding: 1.5rem; max-width: 440px; }
    .cartao h2 { font-size: 1.25rem; }
  `,
})
export class Conta {
  private api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  protected atual = '';
  protected nova = '';
  protected repetir = '';
  protected readonly erro = signal<string | null>(null);
  protected readonly ok = signal(false);
  protected readonly enviando = signal(false);

  trocar(): void {
    this.ok.set(false);
    if (!this.atual || !this.nova) return this.erro.set('Preencha a senha atual e a nova.');
    if (this.nova.length < 8) return this.erro.set('A nova senha precisa ter pelo menos 8 caracteres.');
    if (this.nova !== this.repetir) return this.erro.set('As duas senhas novas não são iguais.');
    this.enviando.set(true);
    this.erro.set(null);
    this.api.trocarSenha(this.atual, this.nova).subscribe({
      next: () => {
        this.ok.set(true);
        this.enviando.set(false);
        this.atual = this.nova = this.repetir = '';
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.enviando.set(false);
      },
    });
  }
}
