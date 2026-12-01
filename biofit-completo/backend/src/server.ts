import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { prisma } from './prisma';
import { autenticar } from './middleware/auth';
import { HttpError } from './utils/http';
import { authRoutes } from './modules/auth/auth.routes';
import { alunosRoutes } from './modules/alunos/alunos.routes';
import { planosRoutes } from './modules/planos/planos.routes';
import { pagamentosRoutes } from './modules/pagamentos/pagamentos.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';

const app = express();

app.set('trust proxy', 1); // atrás do proxy HTTPS da Railway
app.disable('x-powered-by');
app.use(
  cors({
    origin: (origem, cb) => cb(null, !origem || config.corsOrigens.includes(origem)),
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/planos', autenticar, planosRoutes);
app.use('/api/alunos', autenticar, alunosRoutes);
app.use('/api/pagamentos', autenticar, pagamentosRoutes);
app.use('/api/dashboard', autenticar, dashboardRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

/* Site Angular compilado, servido pela própria API (mesmo endereço, sem CORS).
   Qualquer rota fora de /api devolve o index.html para o roteador do Angular. */
const pastaSite = config.pastaFrontend;
if (fs.existsSync(path.join(pastaSite, 'index.html'))) {
  app.use(express.static(pastaSite, { index: false, maxAge: '1y', immutable: true }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(pastaSite, 'index.html'));
  });
  console.log(`Servindo o site a partir de ${pastaSite}`);
}

// No Express 5, erros lançados em rotas assíncronas chegam direto aqui.
app.use((e: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (e instanceof HttpError) {
    res.status(e.status).json({ erro: e.message });
    return;
  }
  if (e instanceof SyntaxError) {
    res.status(400).json({ erro: 'Dados inválidos.' });
    return;
  }
  console.error(e);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

const servidor = app.listen(config.porta, '0.0.0.0', () => {
  console.log(`API do Biofit rodando na porta ${config.porta} (rotas em /api)`);
});

// Encerramento limpo quando a Railway reinicia ou publica uma nova versão.
for (const sinal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(sinal, () => {
    servidor.close(() => {
      prisma.$disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
