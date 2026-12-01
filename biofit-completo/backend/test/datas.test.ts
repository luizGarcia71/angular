import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataValida, hoje, mesDeslocado, situacao, somarMeses } from '../src/utils/datas';

test('somarMeses limita ao último dia do mês', () => {
  assert.equal(somarMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(somarMeses('2026-03-31', 1), '2026-04-30');
  assert.equal(somarMeses('2028-01-31', 1), '2028-02-29'); // ano bissexto
  assert.equal(somarMeses('2026-11-30', 3), '2027-02-28');
  assert.equal(somarMeses('2026-08-31', 12), '2027-08-31');
  assert.equal(somarMeses('2026-12-15', 1), '2027-01-15');
});

test('dataValida recusa datas inexistentes', () => {
  assert.equal(dataValida('2026-02-28'), true);
  assert.equal(dataValida('2026-02-30'), false);
  assert.equal(dataValida('30/11/2026'), false);
  assert.equal(dataValida(undefined), false);
});

test('mesDeslocado anda pelos meses', () => {
  assert.equal(mesDeslocado('2026-11-30', -5), '2026-06');
  assert.equal(mesDeslocado('2026-01-10', -1), '2025-12');
});

test('hoje usa o fuso da academia', () => {
  // 01/12/2026 às 01h em UTC ainda é 30/11 em São Paulo (UTC-3)
  assert.equal(hoje(new Date('2026-12-01T01:00:00Z')), '2026-11-30');
});

test('situacao do aluno', () => {
  assert.equal(situacao('INATIVO', '2030-01-01', '2026-11-30'), 'INATIVO');
  assert.equal(situacao('ATIVO', '2026-11-30', '2026-11-30'), 'EM_DIA');
  assert.equal(situacao('ATIVO', '2026-11-29', '2026-11-30'), 'INADIMPLENTE');
  assert.equal(situacao('ATIVO', null, '2026-11-30'), 'INADIMPLENTE');
});
