import { Routes } from '@angular/router';
import { somenteLogado } from './core/auth.service';

export const routes: Routes = [
  {
    path: 'admin/entrar',
    title: 'Entrar no painel | Hortifruti Mem de Sá',
    loadComponent: () => import('./admin/entrar').then((m) => m.Entrar),
  },
  {
    path: 'admin',
    canActivate: [somenteLogado],
    loadComponent: () => import('./admin/painel').then((m) => m.Painel),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pedidos' },
      {
        path: 'pedidos',
        title: 'Pedidos | Painel',
        loadComponent: () => import('./admin/pedidos').then((m) => m.PedidosAdmin),
      },
      {
        path: 'produtos',
        title: 'Produtos | Painel',
        loadComponent: () => import('./admin/produtos').then((m) => m.ProdutosAdmin),
      },
      {
        path: 'categorias',
        title: 'Categorias | Painel',
        loadComponent: () => import('./admin/categorias').then((m) => m.CategoriasAdmin),
      },
      {
        path: 'conta',
        title: 'Minha conta | Painel',
        loadComponent: () => import('./admin/conta').then((m) => m.Conta),
      },
      {
        path: 'equipe',
        title: 'Equipe | Painel',
        loadComponent: () => import('./admin/equipe').then((m) => m.EquipeAdmin),
      },
      {
        path: 'entrega',
        title: 'Regiões de entrega | Painel',
        loadComponent: () => import('./admin/regioes').then((m) => m.RegioesAdmin),
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./loja/layout').then((m) => m.LayoutLoja),
    children: [
      {
        path: '',
        title: 'Hortifruti Mem de Sá | Delivery',
        loadComponent: () => import('./loja/inicio').then((m) => m.Inicio),
      },
      {
        path: 'produtos',
        title: 'Produtos | Hortifruti Mem de Sá',
        loadComponent: () => import('./loja/produtos').then((m) => m.Produtos),
      },
      {
        path: 'carrinho',
        title: 'Carrinho | Hortifruti Mem de Sá',
        loadComponent: () => import('./loja/carrinho').then((m) => m.Carrinho),
      },
      {
        path: 'finalizar',
        title: 'Finalizar pedido | Hortifruti Mem de Sá',
        loadComponent: () => import('./loja/finalizar').then((m) => m.Finalizar),
      },
      {
        path: 'pedido/:codigo',
        title: 'Seu pedido | Hortifruti Mem de Sá',
        loadComponent: () => import('./loja/acompanhar').then((m) => m.Acompanhar),
      },
      {
        path: 'meus-pedidos',
        title: 'Meus pedidos | Hortifruti Mem de Sá',
        loadComponent: () => import('./loja/meus-pedidos').then((m) => m.MeusPedidos),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
