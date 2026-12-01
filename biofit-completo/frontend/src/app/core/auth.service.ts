import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sessao } from './models';

const CHAVE = 'biofit.sessao';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sessao = signal<Sessao | null>(this.lerSalva());
  private renovando: Observable<string> | null = null;

  readonly logado = computed(() => this.sessao() !== null);
  readonly email = computed(() => this.sessao()?.usuario.email ?? '');

  get accessToken(): string | null {
    return this.sessao()?.accessToken ?? null;
  }

  login(email: string, senha: string): Observable<void> {
    return this.http
      .post<Sessao>(`${environment.apiUrl}/auth/login`, { email, senha })
      .pipe(map((s) => this.guardar(s)));
  }

  /** Troca o refresh token por um novo par. Várias requisições com 401 ao mesmo
      tempo compartilham uma única renovação. */
  renovar(): Observable<string> {
    if (!this.renovando) {
      const refreshToken = this.sessao()?.refreshToken ?? '';
      this.renovando = this.http
        .post<Sessao>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
        .pipe(
          tap((s) => this.guardar(s)),
          map((s) => s.accessToken),
          finalize(() => (this.renovando = null)),
          shareReplay(1),
        );
    }
    return this.renovando;
  }

  sair(): void {
    const refreshToken = this.sessao()?.refreshToken;
    if (refreshToken) {
      this.http.post(`${environment.apiUrl}/auth/logout`, { refreshToken }).subscribe({ error: () => {} });
    }
    this.limpar();
  }

  limpar(): void {
    this.sessao.set(null);
    try {
      localStorage.removeItem(CHAVE);
    } catch {}
    this.router.navigate(['/login']);
  }

  private guardar(s: Sessao): void {
    this.sessao.set(s);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(s));
    } catch {}
  }

  private lerSalva(): Sessao | null {
    try {
      const t = localStorage.getItem(CHAVE);
      return t ? (JSON.parse(t) as Sessao) : null;
    } catch {
      return null;
    }
  }
}
