import { UnidadeVenda } from './modelos';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export function reais(valor: number | null | undefined): string {
  return moeda.format(valor ?? 0);
}

export function quantidade(valor: number, unidade: UnidadeVenda): string {
  return unidade === 'KG' ? `${numero.format(valor)} kg` : `${numero.format(valor)} un.`;
}

export function porUnidade(unidade: UnidadeVenda): string {
  return unidade === 'KG' ? '/kg' : '/un.';
}

/** "2026-12-11" → "sexta, 11/12" */
export function dataCurta(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  const data = new Date(a, m - 1, d);
  const dia = data.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  return `${dia}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function dataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Hora com segundos, ex.: "21:07:15". */
export function horaCompleta(data: Date): string {
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Mensagem de erro da API (campo "detail") ou uma genérica. */
export function mensagemDeErro(erro: unknown): string {
  const e = erro as { status?: number; error?: { detail?: string } };
  if (e?.status === 0) {
    return 'Não foi possível falar com a loja. Verifique sua internet e tente de novo.';
  }
  return e?.error?.detail ?? 'Algo deu errado. Tente de novo em instantes.';
}
