import { Router } from 'express';
import type { Plano } from '@prisma/client';
import { prisma } from '../../prisma';
import { erro, idDe, inteiroEntre, obrigatorio, valorPositivo } from '../../utils/http';

export const planosRoutes = Router();

export const planoDto = (p: Plano & { _count?: { alunos: number } }) => ({
  id: p.id,
  nome: p.nome,
  valor: Number(p.valor),
  meses: p.meses,
  freq: p.freq,
  alunos: p._count?.alunos ?? undefined,
});

function lerPlano(b: Record<string, unknown> = {}) {
  return {
    nome: obrigatorio(b.nome, 'o nome do plano', 120),
    valor: valorPositivo(b.valor),
    meses: inteiroEntre(b.meses, 1, 36, 'A duração deve ser de 1 a 36 meses.'),
    freq: inteiroEntre(b.freq ?? 3, 1, 7, 'Os treinos por semana devem ser de 1 a 7.'),
  };
}

planosRoutes.get('/', async (_req, res) => {
  const planos = await prisma.plano.findMany({
    orderBy: { id: 'asc' },
    include: { _count: { select: { alunos: true } } },
  });
  res.json(planos.map(planoDto));
});

planosRoutes.post('/', async (req, res) => {
  const p = await prisma.plano.create({ data: lerPlano(req.body) });
  res.status(201).json(planoDto(p));
});

planosRoutes.put('/:id', async (req, res) => {
  const id = idDe(req.params.id);
  if (!(await prisma.plano.findUnique({ where: { id } }))) throw erro(404, 'Plano não encontrado.');
  const p = await prisma.plano.update({ where: { id }, data: lerPlano(req.body) });
  res.json(planoDto(p));
});

planosRoutes.delete('/:id', async (req, res) => {
  const id = idDe(req.params.id);
  const emUso = await prisma.aluno.count({ where: { planoId: id } });
  if (emUso) throw erro(409, `Plano em uso por ${emUso} aluno(s). Mude o plano deles antes.`);
  const r = await prisma.plano.deleteMany({ where: { id } });
  if (!r.count) throw erro(404, 'Plano não encontrado.');
  res.json({ ok: true });
});
