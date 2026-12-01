import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const comToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

/** Anexa o token de acesso às requisições. Se a API responder 401, tenta
    renovar a sessão com o refresh token e repete a requisição uma vez. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const rotaDeAuth = /\/auth\/(login|refresh|logout)$/.test(req.url);
  if (rotaDeAuth) return next(req);

  return next(comToken(req, auth.accessToken)).pipe(
    catchError((e: unknown) => {
      if (!(e instanceof HttpErrorResponse) || e.status !== 401 || !auth.logado()) {
        return throwError(() => e);
      }
      return auth.renovar().pipe(
        catchError((falha) => {
          auth.limpar();
          return throwError(() => falha);
        }),
        switchMap((novo) => next(comToken(req, novo))),
      );
    }),
  );
};
