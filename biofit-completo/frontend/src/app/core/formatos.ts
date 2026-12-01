import { Situacao } from './models';

const moedaBr = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function moeda(v: number): string {
  return moedaBr.format(v);
}

/** 2026-11-30 → 30/11/2026 */
export function dataBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/** 2026-06 → jun/26 */
export function mesCurto(aaaamm: string): string {
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const [a, m] = aaaamm.split('-');
  return `${nomes[Number(m) - 1]}/${a.slice(2)}`;
}

export const SITUACAO: Record<Situacao, { texto: string; classe: string }> = {
  EM_DIA: { texto: 'Em dia', classe: 'em-dia' },
  INADIMPLENTE: { texto: 'Inadimplente', classe: 'inadimplente' },
  INATIVO: { texto: 'Inativo', classe: 'inativo' },
};

/** Formata o CPF enquanto é digitado: 12345678901 → 123.456.789-01 */
export function mascaraCpf(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function hojeIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
