import { Router } from 'express';
import type { Aluno, Plano } from '@prisma/client';
import { prisma } from '../../prisma';
import { dataValida, dateDeIso, isoDeDate, situacao, somarMeses } from '../../utils/datas';
import { cpfFormatado, emailValido, erro, idDe, obrigatorio, texto } from '../../utils/http';

export const alunosRoutes = Router();

export const alunoDto = (a: Aluno & { plano?: Plano | null }) => {
  const venc = a.vencimento ? isoDeDate(a.vencimento) : null;
  return {
    id: a.id,
    nome: a.nome,
    cpf: a.cpf,
    telefone: a.telefone,
    email: a.email,
    planoId: a.planoId,
    plano: a.plano ? a.plano.nome : null,
    inicio: isoDeDate(a.inicio),
    vencimento: venc,
    status: a.status,
    situacao: situacao(a.status, venc),
  };
};

async function lerAluno(b: Record<string, unknown> = {}, id?: number) {
  const nome = obrigatorio(b.nome, 'o nome', 120);
  const cpf = cpfFormatado(b.cpf);
  const repetido = await prisma.aluno.findFirst({ where: { cpf, NOT: id ? { id } : undefined } });
  if (repetido) throw erro(409, 'CPF já cadastrado.');
  const email = texto(b.email, 120).toLowerCase();
  if (email && !emailValido(email)) throw erro(400, 'Informe um e-mail válido.');
  const plano = await prisma.plano.findUnique({ where: { id: Number(b.planoId) || 0 } });
  if (!plano) throw erro(400, 'Escolha um plano válido.');
  const inicio = b.inicio;
  if (!dataValida(inicio)) throw erro(400, 'Data de início inválida.');
  return {
    nome,
    cpf,
    telefone: texto(b.telefone, 40),
    email,
    plano,
    inicio,
    status: b.status === 'INATIVO' ? ('INATIVO' as const) : ('ATIVO' as const),
  };
}

alunosRoutes.get('/', async (_req, res) => {
  const alunos = await prisma.aluno.findMany({ orderBy: { nome: 'asc' }, include: { plano: true } });
  res.json(alunos.map(alunoDto));
});

alunosRoutes.get('/:id', async (req, res) => {
  const a = await prisma.aluno.findUnique({
    where: { id: idDe(req.params.id) },
    include: { plano: true },
  });
  if (!a) throw erro(404, 'Aluno não encontrado.');
  res.json(alunoDto(a));
});

alunosRoutes.post('/', async (req, res) => {
  const d = await lerAluno(req.body);
  const a = await prisma.aluno.create({
    data: {
      nome: d.nome,
      cpf: d.cpf,
      telefone: d.telefone,
      email: d.email,
      planoId: d.plano.id,
      inicio: dateDeIso(d.inicio),
      vencimento: dateDeIso(somarMeses(d.inicio, d.plano.meses)),
      status: d.status,
    },
    include: { plano: true },
  });
  res.status(201).json(alunoDto(a));
});

/* O vencimento só é recalculado quando o plano ou a data de início mudam. */
alunosRoutes.put('/:id', async (req, res) => {
  const id = idDe(req.params.id);
  const atual = await prisma.aluno.findUnique({ where: { id } });
  if (!atual) throw erro(404, 'Aluno não encontrado.');
  const d = await lerAluno(req.body, id);
  const mudou = atual.planoId !== d.plano.id || isoDeDate(atual.inicio) !== d.inicio;
  const a = await prisma.aluno.update({
    where: { id },
    data: {
      nome: d.nome,
      cpf: d.cpf,
      telefone: d.telefone,
      email: d.email,
      planoId: d.plano.id,
      inicio: dateDeIso(d.inicio),
      vencimento: mudou ? dateDeIso(somarMeses(d.inicio, d.plano.meses)) : atual.vencimento,
      status: d.status,
    },
    include: { plano: true },
  });
  res.json(alunoDto(a));
});

/* Os pagamentos do aluno são removidos junto (onDelete: Cascade no esquema). */
alunosRoutes.delete('/:id', async (req, res) => {
  const r = await prisma.aluno.deleteMany({ where: { id: idDe(req.params.id) } });
  if (!r.count) throw erro(404, 'Aluno não encontrado.');
  res.json({ ok: true });
});
