import { TestBed } from '@angular/core/testing';
import { CarrinhoService } from './carrinho.service';
import { Produto } from './modelos';

function produto(id: number, unidadeVenda: 'KG' | 'UNIDADE', preco: number): Produto {
  return { id, nome: `P${id}`, descricao: null, categoriaId: 1, categoria: 'Frutas', unidadeVenda, preco, fotoUrl: null, disponivel: true, ativo: true };
}

describe('CarrinhoService', () => {
  let carrinho: CarrinhoService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    carrinho = TestBed.inject(CarrinhoService);
  });

  it('soma de meio em meio quilo e de um em um', () => {
    const banana = produto(1, 'KG', 6.99);
    const abacaxi = produto(2, 'UNIDADE', 8);
    carrinho.somar(banana, 1);
    carrinho.somar(banana, 1);
    carrinho.somar(abacaxi, 1);
    expect(carrinho.quantidadeDe(1)).toBe(1);
    expect(carrinho.quantidadeDe(2)).toBe(1);
    expect(carrinho.subtotal()).toBe(14.99);
    expect(carrinho.aproximado()).toBe(true);
  });

  it('remove o item quando a quantidade chega a zero', () => {
    const abacaxi = produto(2, 'UNIDADE', 8);
    carrinho.somar(abacaxi, 1);
    carrinho.somar(abacaxi, -1);
    expect(carrinho.itens()).toEqual([]);
  });

  it('arredonda unidades para número inteiro', () => {
    const abacaxi = produto(2, 'UNIDADE', 8);
    carrinho.definir(abacaxi, 2.4);
    expect(carrinho.quantidadeDe(2)).toBe(2);
  });

  it('atualiza preços e tira produtos que saíram da loja', () => {
    carrinho.somar(produto(1, 'KG', 6.99), 1);
    carrinho.somar(produto(2, 'UNIDADE', 8), 1);
    carrinho.atualizarProdutos([produto(1, 'KG', 7.5)]);
    expect(carrinho.itens().length).toBe(1);
    expect(carrinho.subtotal()).toBe(3.75);
  });
});
