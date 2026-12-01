/* Erros e validação de entrada usados por todas as rotas. */

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const erro = (status: number, mensagem: string) => new HttpError(status, mensagem);

export function texto(v: unknown, max = 200): string {
  return String(v ?? '').trim().slice(0, max);
}

export function obrigatorio(v: unknown, campo: string, max = 200): string {
  const t = texto(v, max);
  if (!t) throw erro(400, `Informe ${campo}.`);
  return t;
}

export function numero(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

export function inteiroEntre(v: unknown, min: number, max: number, mensagem: string): number {
  const n = numero(v);
  if (!Number.isInteger(n) || n < min || n > max) throw erro(400, mensagem);
  return n;
}

export function valorPositivo(v: unknown): number {
  const n = numero(v);
  if (!(n > 0)) throw erro(400, 'Informe um valor maior que zero.');
  return Math.round(n * 100) / 100;
}

export function idDe(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw erro(400, 'Identificador inválido.');
  return n;
}

export function cpfFormatado(v: unknown): string {
  const d = String(v ?? '').replace(/\D/g, '');
  if (d.length !== 11) throw erro(400, 'CPF deve ter 11 dígitos.');
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export const emailValido = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
