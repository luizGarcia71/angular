import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { erro } from '../utils/http';

export interface UsuarioToken {
  id: number;
  email: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: UsuarioToken;
    }
  }
}

/** Exige um token de acesso válido no cabeçalho Authorization: Bearer <token>. */
export function autenticar(req: Request, _res: Response, next: NextFunction) {
  const cab = req.headers.authorization || '';
  const [tipo, token] = cab.split(' ');
  if (tipo !== 'Bearer' || !token) return next(erro(401, 'Sessão ausente. Entre novamente.'));
  try {
    const p = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    req.usuario = { id: Number(p.sub), email: String(p.email) };
    next();
  } catch {
    next(erro(401, 'Sessão expirada.'));
  }
}
