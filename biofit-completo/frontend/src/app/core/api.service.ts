import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Aluno, Pagamento, Painel, Plano } from './models';

export type PlanoForm = Omit<Plano, 'id' | 'alunos'>;
export interface AlunoForm {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  planoId: number;
  inicio: string;
  status: 'ATIVO' | 'INATIVO';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  painel(): Observable<Painel> {
    return this.http.get<Painel>(`${this.url}/dashboard`);
  }

  planos(): Observable<Plano[]> {
    return this.http.get<Plano[]>(`${this.url}/planos`);
  }
  salvarPlano(dados: PlanoForm, id?: number): Observable<Plano> {
    return id
      ? this.http.put<Plano>(`${this.url}/planos/${id}`, dados)
      : this.http.post<Plano>(`${this.url}/planos`, dados);
  }
  excluirPlano(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/planos/${id}`);
  }

  alunos(): Observable<Aluno[]> {
    return this.http.get<Aluno[]>(`${this.url}/alunos`);
  }
  salvarAluno(dados: AlunoForm, id?: number): Observable<Aluno> {
    return id
      ? this.http.put<Aluno>(`${this.url}/alunos/${id}`, dados)
      : this.http.post<Aluno>(`${this.url}/alunos`, dados);
  }
  excluirAluno(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/alunos/${id}`);
  }

  pagamentos(): Observable<Pagamento[]> {
    return this.http.get<Pagamento[]>(`${this.url}/pagamentos`);
  }
  registrarPagamento(alunoId: number, valor: number): Observable<{ id: number; vencimento: string }> {
    return this.http.post<{ id: number; vencimento: string }>(`${this.url}/pagamentos`, { alunoId, valor });
  }
}

/** Mensagem de erro amigável a partir da resposta da API. */
export function mensagemErro(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Sem conexão com a API. Verifique se o servidor está rodando.';
    const corpo = e.error as { erro?: string } | null;
    return corpo?.erro || `Erro ${e.status}.`;
  }
  return 'Erro inesperado.';
}
