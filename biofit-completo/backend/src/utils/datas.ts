/* Datas no formato AAAA-MM-DD, sem horário.
   As contas usam UTC para não sofrer com fuso e horário de verão;
   o "hoje" é calculado no fuso da academia (padrão: America/Sao_Paulo). */

const FUSO = process.env.TZ_ACADEMIA || 'America/Sao_Paulo';
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function isoDeDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function dateDeIso(s: string): Date {
  return new Date(s + 'T00:00:00Z');
}

export function dataValida(s: unknown): s is string {
  return typeof s === 'string' && RE_DATA.test(s) && isoDeDate(dateDeIso(s)) === s;
}

export function hoje(agora: Date = new Date()): string {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(agora);
}

/** Soma meses mantendo o dia, limitado ao último dia do mês (31/01 + 1 = 28/02). */
export function somarMeses(iso: string, meses: number): string {
  const d = dateDeIso(iso);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return isoDeDate(d);
}

/** Mês no formato AAAA-MM, deslocado em n meses a partir de uma data. */
export function mesDeslocado(iso: string, n: number): string {
  const d = dateDeIso(iso.slice(0, 7) + '-01');
  d.setUTCMonth(d.getUTCMonth() + n);
  return isoDeDate(d).slice(0, 7);
}

export type Situacao = 'EM_DIA' | 'INADIMPLENTE' | 'INATIVO';

export function situacao(status: string, vencimento: string | null, ref: string = hoje()): Situacao {
  if (status === 'INATIVO') return 'INATIVO';
  return vencimento && vencimento >= ref ? 'EM_DIA' : 'INADIMPLENTE';
}
