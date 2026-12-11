import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { mensagemDeErro } from '../core/formato';
import { MembroEquipe, NOME_CARGO } from '../core/modelos';

/** Logins do painel. Só o dono vê esta tela: cria o administrador, troca a senha dele e remove o acesso. */
@Component({
  selector: 'app-equipe-admin',
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Equipe</h1>
    <p class="dica">Quem pode entrar no painel. Só o dono vê esta página.</p>

    @if (mensagem()) {
      <p class="aviso ok" role="status">{{ mensagem() }}</p>
    }
    @if (erro()) {
      <p class="aviso erro" role="alert">{{ erro() }}</p>
    }

    <ul class="lista">
      @for (m of equipe(); track m.id) {
        <li class="membro">
          <div class="quem">
            <strong>{{ m.nome }}</strong>
            <span class="etiqueta" [class.dono]="m.papel === 'DONO'" [class.entregador]="m.papel === 'ENTREGADOR'">{{ nomeCargo[m.papel] }}</span>
            @if (m.voce) { <span class="voce">você</span> }
            <span class="email">{{ m.email }}</span>
          </div>

          @if (m.papel === 'DONO') {
            @if (m.voce) {
              <a routerLink="../conta" class="link-botao">Trocar sua senha em Minha conta</a>
            }
          } @else if (trocandoSenha() === m.id) {
            <form class="linha" (ngSubmit)="definirSenha(m)">
              <label class="visualmente-oculto" [for]="'senha' + m.id">Nova senha de {{ m.nome }}</label>
              <input [id]="'senha' + m.id" name="novaSenha" type="text" autocomplete="off" spellcheck="false"
                     placeholder="Nova senha (8 ou mais caracteres)" [(ngModel)]="novaSenha" />
              <button class="botao pequeno" type="submit" [disabled]="ocupado()">Salvar senha</button>
              <button class="link-botao" type="button" (click)="trocandoSenha.set(null)">Cancelar</button>
            </form>
          } @else if (removendo() === m.id) {
            <div class="linha confirmar">
              <span>Remover o acesso de {{ m.nome }}? O painel fecha na hora para essa pessoa.</span>
              <button class="botao perigo pequeno" type="button" [disabled]="ocupado()" (click)="remover(m)">Remover acesso</button>
              <button class="link-botao" type="button" (click)="removendo.set(null)">Voltar</button>
            </div>
          } @else {
            <div class="linha">
              <button class="link-botao" type="button" (click)="abrirSenha(m)">Definir nova senha</button>
              <button class="link-botao perigo-texto" type="button" (click)="removendo.set(m.id); trocandoSenha.set(null)">Remover acesso</button>
            </div>
          }
        </li>
      }
    </ul>

    <form class="cartao" (ngSubmit)="criar()">
      <h2>Novo login</h2>
      <fieldset class="campo cargos">
        <legend>Cargo</legend>
        <label class="opcao" [class.marcada]="cargo === 'ADMINISTRADOR'">
          <input type="radio" name="cargo" value="ADMINISTRADOR" [(ngModel)]="cargo" />
          <span><strong>Administrador</strong><br /><small>Pedidos, produtos, categorias e entrega</small></span>
        </label>
        <label class="opcao" [class.marcada]="cargo === 'ENTREGADOR'">
          <input type="radio" name="cargo" value="ENTREGADOR" [(ngModel)]="cargo" />
          <span><strong>Entregador</strong><br /><small>Só a tela de entregas, no celular</small></span>
        </label>
      </fieldset>
      <div class="campo">
        <label for="n-nome">Nome</label>
        <input id="n-nome" name="nome" maxlength="120" [(ngModel)]="nome" />
      </div>
      <div class="campo">
        <label for="n-email">E-mail</label>
        <input id="n-email" name="email" type="email" autocomplete="off" maxlength="160" [(ngModel)]="email" />
      </div>
      <div class="campo">
        <label for="n-senha">Senha inicial</label>
        <input id="n-senha" name="senha" type="text" autocomplete="off" spellcheck="false" [(ngModel)]="senha" />
        <span class="dica">Pelo menos 8 caracteres. Passe essa senha para a pessoa: ela pode trocar depois em Minha conta.</span>
      </div>
      <button class="botao" type="submit" [disabled]="ocupado()">Criar login</button>
    </form>
  `,
  styles: `
    .dica { color: var(--cinza); }
    .lista { list-style: none; padding: 0; margin: 1rem 0 2rem; max-width: 720px; display: grid; gap: 0.75rem; }
    .membro { background: #fff; border-radius: var(--raio); padding: 1rem 1.25rem; display: grid; gap: 0.6rem; }
    .quem { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.75rem; }
    .email { flex-basis: 100%; color: var(--cinza); font-size: 0.92rem; }
    .etiqueta { font-size: 0.78rem; font-weight: 600; padding: 0.15rem 0.6rem; border-radius: 999px; background: var(--fundo-2); color: var(--mata); }
    .etiqueta.dono { background: var(--laranja-claro); }
    .etiqueta.entregador { background: var(--mata); color: #fff; }
    .cargos { border: 0; padding: 0; margin: 0 0 1rem; display: grid; gap: 0.5rem; }
    .cargos legend { font-weight: 600; margin-bottom: 0.4rem; padding: 0; }
    .opcao { display: flex; gap: 0.6rem; align-items: flex-start; border: 1.5px solid var(--linha); border-radius: var(--raio-pequeno); padding: 0.6rem 0.8rem; cursor: pointer; }
    .opcao.marcada { border-color: var(--mata); background: var(--fundo-2); }
    .opcao input { margin-top: 0.3rem; }
    .opcao small { color: var(--cinza); font-weight: 400; font-size: 0.85rem; }
    .voce { font-size: 0.85rem; color: var(--cinza); }
    .linha { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; }
    .linha input { flex: 1 1 220px; }
    .confirmar span { flex-basis: 100%; }
    .perigo-texto { color: var(--tomate); }
    .cartao { background: #fff; border-radius: var(--raio); padding: 1.5rem; max-width: 440px; }
    .cartao h2 { font-size: 1.25rem; }
  `,
})
export class EquipeAdmin {
  private api = inject(ApiService);
  protected readonly equipe = signal<MembroEquipe[]>([]);
  protected readonly erro = signal<string | null>(null);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly trocandoSenha = signal<number | null>(null);
  protected readonly removendo = signal<number | null>(null);
  protected nome = '';
  protected email = '';
  protected senha = '';
  protected cargo: 'ADMINISTRADOR' | 'ENTREGADOR' = 'ADMINISTRADOR';
  protected readonly nomeCargo = NOME_CARGO;
  protected novaSenha = '';

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.api.adminEquipe().subscribe({
      next: (lista) => this.equipe.set(lista),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  criar(): void {
    const dados = { nome: this.nome.trim(), email: this.email.trim(), senha: this.senha, cargo: this.cargo };
    if (!dados.nome || !dados.email) return this.falhar('Preencha nome e e-mail.');
    if (dados.senha.length < 8) return this.falhar('A senha precisa ter pelo menos 8 caracteres.');
    this.executar(this.api.adminCriarLogin(dados), `Login de ${NOME_CARGO[dados.cargo].toLowerCase()} criado. ${dados.nome} já pode entrar com ${dados.email.toLowerCase()}.`, () => {
      this.nome = this.email = this.senha = '';
    });
  }

  abrirSenha(m: MembroEquipe): void {
    this.novaSenha = '';
    this.removendo.set(null);
    this.trocandoSenha.set(m.id);
  }

  definirSenha(m: MembroEquipe): void {
    if (this.novaSenha.length < 8) return this.falhar('A senha precisa ter pelo menos 8 caracteres.');
    this.executar(this.api.adminDefinirSenha(m.id, this.novaSenha), `Senha trocada. Passe a nova senha para ${m.nome}.`, () => {
      this.trocandoSenha.set(null);
      this.novaSenha = '';
    });
  }

  remover(m: MembroEquipe): void {
    this.executar(this.api.adminRemoverLogin(m.id), `Acesso de ${m.nome} removido.`, () => this.removendo.set(null));
  }

  private executar(chamada: Observable<unknown>, sucesso: string, depois: () => void): void {
    this.ocupado.set(true);
    this.erro.set(null);
    this.mensagem.set(null);
    chamada.subscribe({
      next: () => {
        this.ocupado.set(false);
        this.mensagem.set(sucesso);
        depois();
        this.carregar();
      },
      error: (e) => {
        this.ocupado.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }

  private falhar(texto: string): void {
    this.mensagem.set(null);
    this.erro.set(texto);
  }
}
