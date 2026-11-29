// Gerador de palavras pela fonologia (idiomas inventados) e rolador de dados (campanhas).
import { describe, it, expect } from 'vitest';
import { phonParse, genWord } from '../src/views/idiomas.js';
import { rollExpr } from '../src/views/campanhas.js';

// sorteio previsível: devolve os valores da lista em ordem, em loop
const seq = (a) => { let i = 0; return () => a[i++ % a.length]; };

describe('gerador de palavras', () => {
  it('2 sílabas CV, aceitando dígrafo (th)', () => {
    const w = genWord({ C: 'k th r', V: 'a e', P: 'CV', min: 2, max: 2 }, seq([0, 0, 0, 0.5, 0.9]));
    expect(w).toMatch(/^((k|th|r)(a|e)){2}$/);
  });
  it('500 palavras sempre só com os sons e formatos definidos', () => {
    for (let i = 0; i < 500; i++) {
      expect(genWord({ C: 'p t', V: 'i o', P: 'CVC V', min: 1, max: 3 })).toMatch(/^((p|t)(i|o)(p|t)|(i|o)){1,3}$/);
    }
  });
  it('sem formatos devolve vazio, sem travar', () => {
    expect(genWord({ C: 'p', V: 'a', P: '', min: 1, max: 2 })).toBe('');
  });
  it('mínimo maior que o máximo é corrigido', () => {
    const p = phonParse({ C: 'p', V: 'a', P: 'CV', min: 3, max: 1 });
    expect([p.min, p.max]).toEqual([3, 3]);
  });
  it("letras literais no formato (ex.: CV'V)", () => {
    expect(genWord({ C: 'p t', V: 'a i', P: "CV'V", min: 1, max: 1 })).toMatch(/^[pt][ai]'[ai]$/);
  });
});

describe('dados', () => {
  it('2d6+3 tirando 1 e 6 dá 10', () => expect(rollExpr('2d6+3', seq([0, 0.99])).total).toBe(10));
  it('d20 no máximo dá 20', () => expect(rollExpr('d20', seq([0.999])).total).toBe(20));
  it('expressão com espaços e subtração', () => expect(rollExpr('4d6 - 1d4 + 2', seq([0.5])).total).toBe(4 * 4 - 3 + 2));
  it('expressão inválida devolve null', () => {
    for (const e of ['2d', 'abc', '', '2d6*2']) expect(rollExpr(e)).toBeNull();
  });
  it('limites: 1000d6 e d1 são recusados', () => {
    expect(rollExpr('1000d6')).toBeNull();
    expect(rollExpr('d1')).toBeNull();
  });
  it('3d8 sempre entre 3 e 24 (2000 rolagens)', () => {
    for (let i = 0; i < 2000; i++) {
      const t = rollExpr('3d8').total;
      expect(t).toBeGreaterThanOrEqual(3);
      expect(t).toBeLessThanOrEqual(24);
    }
  });
});
