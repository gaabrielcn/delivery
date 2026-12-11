import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  BairroAtendido,
  Categoria,
  Frete,
  Entregas,
  Horario,
  MembroEquipe,
  NovoPedido,
  Pedido,
  Produto,
  Regiao,
  Sessao,
  StatusPedido,
} from './modelos';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api`;

  // ---- Loja ----
  categorias() {
    return this.http.get<Categoria[]>(`${this.base}/categorias`);
  }
  produtos() {
    return this.http.get<Produto[]>(`${this.base}/produtos`);
  }
  bairros() {
    return this.http.get<BairroAtendido[]>(`${this.base}/entrega/bairros`);
  }
  frete(bairro: string, subtotal: number) {
    const params = new HttpParams().set('bairro', bairro).set('subtotal', subtotal.toFixed(2));
    return this.http.get<Frete>(`${this.base}/entrega/frete`, { params });
  }
  horario() {
    return this.http.get<Horario>(`${this.base}/entrega/horario`);
  }
  criarPedido(pedido: NovoPedido) {
    return this.http.post<Pedido>(`${this.base}/pedidos`, pedido);
  }
  pedido(codigo: string) {
    return this.http.get<Pedido>(`${this.base}/pedidos/${encodeURIComponent(codigo)}`);
  }
  confirmarPedido(codigo: string) {
    return this.http.post<Pedido>(`${this.base}/pedidos/${encodeURIComponent(codigo)}/confirmar`, {});
  }
  cancelarPedido(codigo: string) {
    return this.http.post<Pedido>(`${this.base}/pedidos/${encodeURIComponent(codigo)}/cancelar`, {});
  }

  // ---- Painel ----
  login(email: string, senha: string) {
    return this.http.post<Sessao>(`${this.base}/auth/login`, { email, senha });
  }
  adminPedidos(status: StatusPedido[] = []) {
    let params = new HttpParams();
    status.forEach((s) => (params = params.append('status', s)));
    return this.http.get<Pedido[]>(`${this.base}/admin/pedidos`, { params });
  }
  adminMudarStatus(id: number, status: StatusPedido) {
    return this.http.patch<Pedido>(`${this.base}/admin/pedidos/${id}/status`, { status });
  }
  adminProdutos() {
    return this.http.get<Produto[]>(`${this.base}/admin/produtos`);
  }
  adminSalvarProduto(id: number | null, dados: Partial<Produto>) {
    return id
      ? this.http.put<Produto>(`${this.base}/admin/produtos/${id}`, dados)
      : this.http.post<Produto>(`${this.base}/admin/produtos`, dados);
  }
  adminDisponibilidade(id: number, disponivel: boolean) {
    return this.http.patch<Produto>(`${this.base}/admin/produtos/${id}/disponibilidade`, { disponivel });
  }
  adminEnviarFoto(id: number, imagem: Blob) {
    return this.http.put<Produto>(`${this.base}/admin/produtos/${id}/foto`, imagem, {
      headers: { 'Content-Type': imagem.type || 'image/jpeg' },
    });
  }
  adminRemoverFoto(id: number) {
    return this.http.delete<Produto>(`${this.base}/admin/produtos/${id}/foto`);
  }
  trocarSenha(senhaAtual: string, novaSenha: string) {
    return this.http.put<void>(`${this.base}/auth/senha`, { senhaAtual, novaSenha });
  }
  adminEquipe() {
    return this.http.get<MembroEquipe[]>(`${this.base}/admin/usuarios`);
  }
  adminCriarLogin(dados: { nome: string; email: string; senha: string; cargo: 'ADMINISTRADOR' | 'ENTREGADOR' }) {
    return this.http.post<MembroEquipe>(`${this.base}/admin/usuarios`, dados);
  }
  adminDefinirSenha(id: number, senha: string) {
    return this.http.put<void>(`${this.base}/admin/usuarios/${id}/senha`, { senha });
  }
  adminRemoverLogin(id: number) {
    return this.http.delete<void>(`${this.base}/admin/usuarios/${id}`);
  }
  entregas() {
    return this.http.get<Entregas>(`${this.base}/entregas`);
  }
  sairParaEntrega(id: number) {
    return this.http.post<Pedido>(`${this.base}/entregas/${id}/sair`, null);
  }
  marcarEntregue(id: number) {
    return this.http.post<Pedido>(`${this.base}/entregas/${id}/entregue`, null);
  }
  adminCategorias() {
    return this.http.get<Categoria[]>(`${this.base}/admin/categorias`);
  }
  adminSalvarCategoria(id: number | null, dados: Partial<Categoria>) {
    return id
      ? this.http.put<Categoria>(`${this.base}/admin/categorias/${id}`, dados)
      : this.http.post<Categoria>(`${this.base}/admin/categorias`, dados);
  }
  adminRegioes() {
    return this.http.get<Regiao[]>(`${this.base}/admin/regioes`);
  }
  adminSalvarRegiao(id: number | null, dados: Omit<Regiao, 'id'>) {
    return id
      ? this.http.put<Regiao>(`${this.base}/admin/regioes/${id}`, dados)
      : this.http.post<Regiao>(`${this.base}/admin/regioes`, dados);
  }
}
