export type Situacao = 'EM_DIA' | 'INADIMPLENTE' | 'INATIVO';
export type StatusAluno = 'ATIVO' | 'INATIVO';

export interface Plano {
  id: number;
  nome: string;
  valor: number;
  meses: number;
  freq: number;
  alunos?: number;
}

export interface Aluno {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  planoId: number | null;
  plano: string | null;
  inicio: string;
  vencimento: string | null;
  status: StatusAluno;
  situacao: Situacao;
}

export interface Pagamento {
  id: number;
  alunoId: number;
  aluno: string;
  planoId: number | null;
  plano: string | null;
  valor: number;
  data: string;
  status: string;
}

export interface Painel {
  receitaMes: number;
  emDia: number;
  inadimplentes: number;
  novosMes: number;
  receitaSeisMeses: { mes: string; total: number }[];
}

export interface Sessao {
  accessToken: string;
  refreshToken: string;
  usuario: { id: number; email: string };
}
