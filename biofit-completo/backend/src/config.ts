import 'dotenv/config';
import path from 'node:path';

function obrigatoria(nome: string): string {
  const v = process.env[nome];
  if (!v) throw new Error(`Variável de ambiente ${nome} não definida. Veja o arquivo .env.example.`);
  return v;
}

export const config = {
  porta: Number(process.env.PORT) || 3000,
  jwtSecret: obrigatoria('JWT_SECRET'),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenDias: Number(process.env.REFRESH_TOKEN_DIAS) || 7,
  corsOrigens: (process.env.CORS_ORIGIN || 'http://localhost:4200')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  // Pasta do build do Angular. Padrão: ../frontend/dist/biofit-frontend/browser (a partir de backend/dist).
  pastaFrontend: path.resolve(
    process.env.FRONTEND_DIR || path.join(__dirname, '..', '..', 'frontend', 'dist', 'biofit-frontend', 'browser'),
  ),
};
