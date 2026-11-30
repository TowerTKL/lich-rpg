import { describe, it, expect } from 'vitest';
import { ganhoEssencia, validarSacrificio, comTreinador, comProfessor, ativoDe, mesmaFamilia, LIMITE } from '../src/estoque-regras.js';

describe('essência (regra escondida do Mestre)', () => {
  it('segue os exemplos do Mestre', () => {
    expect(ganhoEssencia(10)).toBe(1);   // 10%
    expect(ganhoEssencia(20)).toBe(3);   // 15%
    expect(ganhoEssencia(30)).toBe(6);   // 20%
    expect(ganhoEssencia(40)).toBe(10);  // 25%
    expect(ganhoEssencia(50)).toBe(15);  // 30%
  });
  it('acima do 50 fica em 30%', () => {
    expect(ganhoEssencia(100)).toBe(30);
    expect(ganhoEssencia(60)).toBe(18);
  });
  it('níveis pequenos dão pouco', () => { expect(ganhoEssencia(5)).toBe(0); expect(ganhoEssencia(0)).toBe(0); });
});

describe('sacrifício', () => {
  const E = { a: { n: 16, lv: 7, at: 'eu', ativo: 1 }, b: { n: 16, lv: 9, at: 'eu', ativo: 0 }, c: { n: 16, lv: 12, at: 'prof', ativo: 0 }, d: { n: 19, lv: 4, at: 'eu', ativo: 0 } };
  it('soma os níveis de iguais', () => { expect(validarSacrificio(E, ['b', 'c'])).toMatchObject({ ok: true, n: 16, lv: 21 }); });
  it('não aceita o que está em uso, espécies diferentes nem mais de 5', () => {
    expect(validarSacrificio(E, ['a', 'b']).ok).toBe(false);
    expect(validarSacrificio(E, ['b', 'd']).ok).toBe(false);
    expect(validarSacrificio(E, []).ok).toBe(false);
    const M = Object.fromEntries(Array.from({ length: 6 }, (_, i) => ['x' + i, { n: 16, lv: 2, at: 'eu' }]));
    expect(validarSacrificio(M, Object.keys(M)).ok).toBe(false);
    expect(validarSacrificio(M, Object.keys(M).slice(0, 5))).toMatchObject({ ok: true, lv: 10 });
  });
  it('conta vagas e acha o exemplar em uso', () => {
    expect(comTreinador(E)).toBe(3); expect(comProfessor(E)).toBe(1); expect(LIMITE).toBe(20);
    expect(ativoDe(E, 16)[0]).toBe('a'); expect(ativoDe(E, 19)).toBeUndefined();
  });
  it('essência só para a mesma família', () => {
    const P = []; P[15] = { r: 'pidgey' }; P[16] = { r: 'pidgey' }; P[18] = { r: 'rattata' };
    expect(mesmaFamilia(P, 16, 17)).toBe(true); expect(mesmaFamilia(P, 16, 19)).toBe(false);
  });
});
