import { Injectable, signal } from '@angular/core';
import { gravar, ler } from './armazenamento';
import { DadosCliente } from './modelos';

const CHAVE_DADOS = 'hortifruti.cliente';
const CHAVE_PEDIDOS = 'hortifruti.pedidos';

export interface PedidoSalvo {
  codigo: string;
  criadoEm: string;
  total: number;
}

const VAZIO: DadosCliente = {
  nome: '',
  telefone: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  referencia: '',
};

/** Guarda no próprio navegador os dados de entrega e os pedidos feitos, para não digitar de novo. */
@Injectable({ providedIn: 'root' })
export class ClienteService {
  readonly dados = signal<DadosCliente>({ ...VAZIO, ...ler<Partial<DadosCliente>>(CHAVE_DADOS, {}) });
  readonly pedidos = signal<PedidoSalvo[]>(ler<PedidoSalvo[]>(CHAVE_PEDIDOS, []));

  salvarDados(dados: DadosCliente): void {
    this.dados.set(dados);
    gravar(CHAVE_DADOS, dados);
  }

  esquecerDados(): void {
    this.salvarDados({ ...VAZIO });
  }

  lembrarPedido(pedido: PedidoSalvo): void {
    const lista = [pedido, ...this.pedidos().filter((p) => p.codigo !== pedido.codigo)].slice(0, 20);
    this.pedidos.set(lista);
    gravar(CHAVE_PEDIDOS, lista);
  }
}
