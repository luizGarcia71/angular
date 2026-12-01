import { Router } from 'express';
import { prisma } from '../../prisma';
import { dateDeIso, hoje, isoDeDate, somarMeses } from '../../utils/datas';
import { erro, idDe, valorPositivo } from '../../utils/http';

export const pagamentosRoutes = Router();

pagamentosRoutes.get('/', async (_req, res) => {
  const pags = await prisma.pagamento.findMany({
    orderBy: [{ data: 'desc' }, { id: 'desc' }],
    include: { aluno: { select: { nome: true } }, plano: { select: { nome: true } } },
  });
  res.json(
    pags.map((p) => ({
      id: p.id,
      alunoId: p.alunoId,
      aluno: p.aluno.nome,
      planoId: p.planoId,
      plano: p.plano?.nome ?? null,
      valor: Number(p.valor),
      data: isoDeDate(p.data),
      status: p.status,
    })),
  );
});

/* Registra o pagamento e renova o vencimento na mesma transação.
   Em dia: soma a partir do vencimento atual (quem paga antes não perde dias).
   Atrasado: soma a partir de hoje (não cobra o período sem plano). */
pagamentosRoutes.post('/', async (req, res) => {
  const alunoId = idDe(req.body?.alunoId);
  const valor = valorPositivo(req.body?.valor);
  const h = hoje();
  const resultado = await prisma.$transaction(async (tx) => {
    const a = await tx.aluno.findUnique({ where: { id: alunoId }, include: { plano: true } });
    if (!a) throw erro(404, 'Aluno não encontrado.');
    if (!a.plano) throw erro(400, 'Aluno sem plano.');
    const venc = a.vencimento ? isoDeDate(a.vencimento) : null;
    const base = venc && venc >= h ? venc : h;
    const novoVenc = somarMeses(base, a.plano.meses);
    await tx.aluno.update({ where: { id: a.id }, data: { vencimento: dateDeIso(novoVenc) } });
    const p = await tx.pagamento.create({
      data: { alunoId: a.id, planoId: a.plano.id, valor, data: dateDeIso(h), status: 'PAGO' },
    });
    return { id: p.id, vencimento: novoVenc };
  });
  res.status(201).json(resultado);
});
