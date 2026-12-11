export type UnidadeVenda = 'KG' | 'UNIDADE';
export type FormaPagamento = 'DINHEIRO' | 'CARTAO' | 'PIX';
export type StatusPedido =
  | 'AGUARDANDO_CONFIRMACAO'
  | 'RECEBIDO'
  | 'EM_SEPARACAO'
  | 'SAIU_PARA_ENTREGA'
  | 'ENTREGUE'
  | 'CANCELADO';

export interface Categoria {
  id: number;
  nome: string;
  ordem: number;
  ativa: boolean;
}

export interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  categoriaId: number;
  categoria: string;
  unidadeVenda: UnidadeVenda;
  preco: number;
  fotoUrl: string | null;
  disponivel: boolean;
  ativo: boolean;
}

export interface BairroAtendido {
  bairro: string;
  regiao: string;
  taxaEntrega: number;
  valorMinimoFreteGratis: number | null;
}

export interface Frete {
  bairro: string;
  regiao: string;
  subtotal: number;
  taxaEntrega: number;
  valorMinimoFreteGratis: number | null;
  faltaParaFreteGratis: number | null;
}

export interface Horario {
  dentroDoHorario: boolean;
  dataEntrega: string;
  mensagem: string;
}

export interface DadosCliente {
  nome: string;
  telefone: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  referencia: string;
}

export interface NovoPedido {
  cliente: DadosCliente;
  itens: { produtoId: number; quantidade: number }[];
  formaPagamento: FormaPagamento;
  trocoPara: number | null;
  observacao: string | null;
}

export interface ItemPedido {
  produtoId: number;
  nome: string;
  unidadeVenda: UnidadeVenda;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  codigo: string;
  status: StatusPedido;
  mensagem: string | null;
  nomeCliente: string;
  telefone: string;
  cep: string | null;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  referencia: string | null;
  regiao: string;
  formaPagamento: FormaPagamento;
  trocoPara: number | null;
  observacao: string | null;
  itens: ItemPedido[];
  subtotal: number;
  taxaEntrega: number;
  total: number;
  totalAproximado: boolean;
  dataEntregaPrevista: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Regiao {
  id: number;
  nome: string;
  taxaEntrega: number;
  valorMinimoFreteGratis: number | null;
  atendida: boolean;
  bairros: string[];
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  papel: 'DONO' | 'ADMINISTRADOR';
}

/** Login do painel, na tela Equipe (só o dono vê). */
export interface MembroEquipe {
  id: number;
  nome: string;
  email: string;
  papel: 'DONO' | 'ADMINISTRADOR';
  /** É o login de quem está usando o painel agora. */
  voce: boolean;
}

export interface Sessao {
  token: string;
  expiraEm: string;
  usuario: UsuarioLogado;
}

export const NOME_STATUS: Record<StatusPedido, string> = {
  AGUARDANDO_CONFIRMACAO: 'Aguardando sua confirmação',
  RECEBIDO: 'Recebido',
  EM_SEPARACAO: 'Em separação',
  SAIU_PARA_ENTREGA: 'Saiu para entrega',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

export const NOME_PAGAMENTO: Record<FormaPagamento, string> = {
  DINHEIRO: 'Dinheiro',
  CARTAO: 'Cartão (maquininha)',
  PIX: 'Pix na entrega',
};
