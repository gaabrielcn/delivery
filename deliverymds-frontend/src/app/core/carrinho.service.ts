import { Injectable, computed, effect, signal } from '@angular/core';
import { gravar, ler } from './armazenamento';
import { Produto } from './modelos';

export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}

const CHAVE = 'hortifruti.carrinho';

@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  readonly itens = signal<ItemCarrinho[]>(ler<ItemCarrinho[]>(CHAVE, []));

  readonly quantidadeDeItens = computed(() => this.itens().length);
  readonly subtotal = computed(() =>
    arredondar(this.itens().reduce((soma, i) => soma + i.produto.preco * i.quantidade, 0)),
  );
  /** Itens por kg deixam o total aproximado: o valor final depende da pesagem. */
  readonly aproximado = computed(() => this.itens().some((i) => i.produto.unidadeVenda === 'KG'));

  constructor() {
    effect(() => gravar(CHAVE, this.itens()));
  }

  quantidadeDe(produtoId: number): number {
    return this.itens().find((i) => i.produto.id === produtoId)?.quantidade ?? 0;
  }

  definir(produto: Produto, quantidade: number): void {
    const q = normalizar(produto, quantidade);
    this.itens.update((itens) => {
      const semEle = itens.filter((i) => i.produto.id !== produto.id);
      if (q <= 0) return semEle;
      const existe = itens.some((i) => i.produto.id === produto.id);
      return existe
        ? itens.map((i) => (i.produto.id === produto.id ? { produto, quantidade: q } : i))
        : [...itens, { produto, quantidade: q }];
    });
  }

  somar(produto: Produto, sentido: 1 | -1): void {
    const atual = this.quantidadeDe(produto.id);
    this.definir(produto, atual + sentido * passo(produto));
  }

  remover(produtoId: number): void {
    this.itens.update((itens) => itens.filter((i) => i.produto.id !== produtoId));
  }

  /** Atualiza preço e disponibilidade com os dados mais recentes da loja. */
  atualizarProdutos(produtos: Produto[]): void {
    const porId = new Map(produtos.map((p) => [p.id, p]));
    this.itens.update((itens) =>
      itens
        .filter((i) => porId.has(i.produto.id))
        .map((i) => ({ produto: porId.get(i.produto.id)!, quantidade: i.quantidade })),
    );
  }

  limpar(): void {
    this.itens.set([]);
  }
}

export function passo(produto: Produto): number {
  return produto.unidadeVenda === 'KG' ? 0.5 : 1;
}

function normalizar(produto: Produto, quantidade: number): number {
  if (!Number.isFinite(quantidade) || quantidade <= 0) return 0;
  const max = 999;
  if (produto.unidadeVenda === 'UNIDADE') return Math.min(Math.round(quantidade), max);
  return Math.min(Math.round(quantidade * 1000) / 1000, max);
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}
