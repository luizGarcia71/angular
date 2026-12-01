import { Router } from 'express';
import { prisma } from '../../prisma';
import { dateDeIso, hoje, mesDeslocado, somarMeses } from '../../utils/datas';

export const dashboardRoutes = Router();

/* Indicadores do painel: receita do mês, alunos em dia, inadimplentes,
   novos alunos no mês e a receita dos últimos seis meses.
   A receita vem sempre dos pagamentos registrados. */
dashboardRoutes.get('/', async (_req, res) => {
  const h = hoje();
  const mesAtual = h.slice(0, 7);
  const inicioMes = dateDeIso(mesAtual + '-01');
  const primeiroMes = mesDeslocado(h, -5);
  const inicioSerie = dateDeIso(primeiroMes + '-01');
  const fimSerie = dateDeIso(somarMeses(mesAtual + '-01', 1));

  const [emDia, inadimplentes, novosMes, pagamentos] = await Promise.all([
    prisma.aluno.count({ where: { status: 'ATIVO', vencimento: { gte: dateDeIso(h) } } }),
    prisma.aluno.count({
      where: { status: 'ATIVO', OR: [{ vencimento: null }, { vencimento: { lt: dateDeIso(h) } }] },
    }),
    prisma.aluno.count({ where: { inicio: { gte: inicioMes, lt: fimSerie } } }),
    prisma.pagamento.findMany({
      where: { data: { gte: inicioSerie, lt: fimSerie } },
      select: { data: true, valor: true },
    }),
  ]);

  const meses = Array.from({ length: 6 }, (_, i) => mesDeslocado(h, i - 5));
  const porMes = new Map(meses.map((m) => [m, 0]));
  for (const p of pagamentos) {
    const m = p.data.toISOString().slice(0, 7);
    if (porMes.has(m)) porMes.set(m, (porMes.get(m) ?? 0) + Number(p.valor));
  }
  const arred = (n: number) => Math.round(n * 100) / 100;

  res.json({
    receitaMes: arred(porMes.get(mesAtual) ?? 0),
    emDia,
    inadimplentes,
    novosMes,
    receitaSeisMeses: meses.map((m) => ({ mes: m, total: arred(porMes.get(m) ?? 0) })),
  });
});
