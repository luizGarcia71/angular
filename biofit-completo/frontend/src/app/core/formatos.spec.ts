import { dataBr, mascaraCpf, mesCurto, moeda } from './formatos';

describe('formatos', () => {
  it('formata datas no padrão brasileiro', () => {
    expect(dataBr('2026-11-30')).toBe('30/11/2026');
    expect(dataBr(null)).toBe('—');
  });

  it('aplica a máscara de CPF durante a digitação', () => {
    expect(mascaraCpf('123')).toBe('123');
    expect(mascaraCpf('1234567')).toBe('123.456.7');
    expect(mascaraCpf('12345678901')).toBe('123.456.789-01');
    expect(mascaraCpf('123.456.789-0199')).toBe('123.456.789-01');
  });

  it('abrevia o mês', () => {
    expect(mesCurto('2026-06')).toBe('jun/26');
  });

  it('formata valores em reais', () => {
    expect(moeda(1420).replace(/\s/g, ' ')).toBe('R$ 1.420,00');
  });
});
