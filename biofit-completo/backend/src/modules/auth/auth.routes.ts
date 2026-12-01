import { Router, type Request } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { prisma } from '../../prisma';
import { autenticar } from '../../middleware/auth';
import { erro, texto } from '../../utils/http';

export const authRoutes = Router();

const DIA = 24 * 60 * 60 * 1000;
const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

function gerarAccessToken(u: { id: number; email: string }) {
  return jwt.sign({ email: u.email }, config.jwtSecret, {
    subject: String(u.id),
    expiresIn: config.accessTokenTtl as jwt.SignOptions['expiresIn'],
  });
}

async function gerarRefreshToken(usuarioId: number) {
  const token = crypto.randomBytes(48).toString('hex');
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(token),
      usuarioId,
      expiraEm: new Date(Date.now() + config.refreshTokenDias * DIA),
    },
  });
  return token;
}

async function sessao(u: { id: number; email: string }) {
  return {
    accessToken: gerarAccessToken(u),
    refreshToken: await gerarRefreshToken(u.id),
    usuario: { id: u.id, email: u.email },
  };
}

/* Bloqueio simples contra força bruta: 10 falhas em 15 minutos por endereço. */
const JANELA = 15 * 60 * 1000;
const falhas = new Map<string, { n: number; desde: number }>();
const ipDe = (req: Request) => req.ip || 'desconhecido';

function verificarLimite(req: Request) {
  const f = falhas.get(ipDe(req));
  if (f && f.n >= 10 && Date.now() - f.desde < JANELA) {
    throw erro(429, 'Muitas tentativas. Aguarde 15 minutos.');
  }
}

function registrarFalha(req: Request) {
  const ip = ipDe(req);
  const f = falhas.get(ip);
  if (!f || Date.now() - f.desde > JANELA) falhas.set(ip, { n: 1, desde: Date.now() });
  else f.n++;
}

authRoutes.post('/login', async (req, res) => {
  verificarLimite(req);
  const email = texto(req.body?.email, 120).toLowerCase();
  const senha = String(req.body?.senha ?? '');
  const u = email ? await prisma.usuario.findUnique({ where: { email } }) : null;
  if (!u || !(await bcrypt.compare(senha, u.senhaHash))) {
    registrarFalha(req);
    throw erro(401, 'E-mail ou senha inválidos.');
  }
  falhas.delete(ipDe(req));
  res.json(await sessao(u));
});

/* Troca um refresh token válido por um novo par de tokens (rotação).
   Se um token já revogado for usado de novo, todas as sessões do usuário são encerradas. */
authRoutes.post('/refresh', async (req, res) => {
  const token = texto(req.body?.refreshToken, 200);
  if (!token) throw erro(401, 'Sessão expirada.');
  const salvo = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { usuario: true },
  });
  if (!salvo) throw erro(401, 'Sessão expirada.');
  if (salvo.revogadoEm) {
    await prisma.refreshToken.updateMany({
      where: { usuarioId: salvo.usuarioId, revogadoEm: null },
      data: { revogadoEm: new Date() },
    });
    throw erro(401, 'Sessão expirada.');
  }
  if (salvo.expiraEm < new Date()) throw erro(401, 'Sessão expirada.');
  await prisma.refreshToken.update({ where: { id: salvo.id }, data: { revogadoEm: new Date() } });
  res.json(await sessao(salvo.usuario));
});

authRoutes.post('/logout', async (req, res) => {
  const token = texto(req.body?.refreshToken, 200);
  if (token) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(token), revogadoEm: null },
      data: { revogadoEm: new Date() },
    });
  }
  res.json({ ok: true });
});

authRoutes.get('/me', autenticar, (req, res) => {
  res.json({ usuario: req.usuario });
});
