import { describe, it, expect } from 'vitest';
import { xpPara, aplicarXP, sugestaoXP, evolucoesAlcancadas } from '../src/xp-regras.js';

describe('XP dos Pokémon', () => {
  it('precisa de base × nível para subir', () => {
    expect(xpPara(10)).toBe(100); expect(xpPara(5, 20)).toBe(100); expect(xpPara(0)).toBe(10);
  });
  it('soma e sobe vários níveis de uma vez, guardando a sobra', () => {
    expect(aplicarXP(5, 0, 49)).toEqual({ lv: 5, xp: 49, subiu: 0 });
    expect(aplicarXP(5, 49, 1)).toEqual({ lv: 6, xp: 0, subiu: 1 });
    expect(aplicarXP(5, 0, 50 + 60 + 15)).toEqual({ lv: 7, xp: 15, subiu: 2 });
  });
  it('para no nível 100', () => { expect(aplicarXP(99, 0, 999999)).toMatchObject({ lv: 100, xp: 0 }); });
  it('sugere XP pela força do adversário', () => {
    expect(sugestaoXP({ kind: 'selv', B: { lv: 10 } })).toBe(15);
    expect(sugestaoXP({ kind: 'trein', B: { team: [{ lv: 12 }, { lv: 14 }] } })).toBe(52);
    expect(sugestaoXP({ kind: 'boss', B: { lv: 30 } })).toBe(90);
  });
  it('avisa a evolução só quando passa do nível dela', () => {
    const ev = [{ nm: 'Pidgeotto', lv: 18 }];
    expect(evolucoesAlcancadas(ev, 17, 18).length).toBe(1);
    expect(evolucoesAlcancadas(ev, 18, 19).length).toBe(0);
    expect(evolucoesAlcancadas([{ nm: 'Vaporeon', lv: 0 }], 1, 50).length).toBe(0);
  });
});
