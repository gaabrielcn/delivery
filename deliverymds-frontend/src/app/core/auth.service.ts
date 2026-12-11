import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';
import { apagar, gravar, ler } from './armazenamento';
import { Sessao } from './modelos';

const CHAVE = 'hortifruti.sessao';

/** Login do painel da loja. O token fica salvo neste navegador até expirar ou até sair. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  readonly sessao = signal<Sessao | null>(valida(ler<Sessao | null>(CHAVE, null)));
  readonly logado = computed(() => this.sessao() !== null);

  entrar(email: string, senha: string) {
    return this.api.login(email, senha).pipe(
      tap((sessao) => {
        this.sessao.set(sessao);
        gravar(CHAVE, sessao);
      }),
    );
  }

  sair(): void {
    this.sessao.set(null);
    apagar(CHAVE);
    this.router.navigate(['/admin/entrar']);
  }

  token(): string | null {
    const s = valida(this.sessao());
    if (!s && this.sessao()) this.sessao.set(null);
    return s?.token ?? null;
  }
}

function valida(sessao: Sessao | null): Sessao | null {
  return sessao && new Date(sessao.expiraEm).getTime() > Date.now() ? sessao : null;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ehAdmin =
    req.url.startsWith(`${environment.apiUrl}/api/admin`) ||
    req.url.startsWith(`${environment.apiUrl}/api/entregas`) ||
    req.url.startsWith(`${environment.apiUrl}/api/auth/senha`);
  const token = ehAdmin ? auth.token() : null;
  const pedido = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(pedido).pipe(
    catchError((erro) => {
      if (ehAdmin && erro?.status === 401) auth.sair();
      return throwError(() => erro);
    }),
  );
};

export const somenteLogado: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.token() ? true : inject(Router).createUrlTree(['/admin/entrar']);
};

/** Tela inicial do painel para cada cargo. */
export function telaInicial(): string {
  return inject(AuthService).sessao()?.usuario.papel === 'ENTREGADOR' ? 'entregas' : 'pedidos';
}

/** Pedidos, produtos, categorias e entrega: só a loja (dono e administrador). O entregador vai para as entregas. */
export const somenteLoja: CanActivateFn = () =>
  inject(AuthService).sessao()?.usuario.papel === 'ENTREGADOR' ? inject(Router).createUrlTree(['/admin/entregas']) : true;

/** Tela de entregas: só o entregador. */
export const somenteEntregador: CanActivateFn = () =>
  inject(AuthService).sessao()?.usuario.papel === 'ENTREGADOR' ? true : inject(Router).createUrlTree(['/admin/pedidos']);

/** Equipe: só o dono. */
export const somenteDono: CanActivateFn = () =>
  inject(AuthService).sessao()?.usuario.papel === 'DONO' ? true : inject(Router).createUrlTree(['/admin']);

