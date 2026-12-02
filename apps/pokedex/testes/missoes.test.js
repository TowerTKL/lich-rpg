import { describe, it, expect } from 'vitest';
import { nivelDe, txpBase, txpPara, MISSOES, cumprida, premiosEntre, premioDe } from '../src/missoes-regras.js';

describe('nível de treinador', () => {
  it('precisa de 100 × nível para subir', () => {
    expect(txpPara(1)).toBe(100); expect(txpPara(5)).toBe(500);
    expect(nivelDe(0)).toMatchObject({ nv: 1, falta: 100 });
    expect(nivelDe(100).nv).toBe(2); expect(nivelDe(299).nv).toBe(2); expect(nivelDe(300).nv).toBe(3);
    expect(txpBase(3)).toBe(300); expect(nivelDe(txpBase(10)).nv).toBe(10);
  });
  it('confere missões automáticas', () => {
    const c = { caps: [1, 144, 145, 146], ins: 1, team: 3, lvMax: 21, shiny: 0, evoluidos: 0 };
    const m = id => MISSOES.find(x => x.id === id);
    expect(cumprida(m('cap1'), c)).toBe(true);
    expect(cumprida(m('aves'), c)).toBe(true);
    expect(cumprida(m('mewtwo'), c)).toBe(false);
    expect(cumprida(m('lv20'), c)).toBe(true);
    expect(cumprida(m('ins4'), c)).toBe(false);
    expect(m('ins4').prog(c)).toEqual([1, 4]);
  });
  it('vai das fáceis até capturar lendários', () => {
    const tiers = new Set(MISSOES.map(x => x.tier));
    expect([...tiers]).toEqual(['facil', 'media', 'dificil', 'lendaria']);
    expect(MISSOES.some(x => x.tier === 'lendaria' && /Mewtwo/.test(x.tx))).toBe(true);
  });
  it('prêmios: itens e Poké Bolas variadas, somados quando sobe vários níveis', () => {
    expect(premioDe(2)).toEqual({ pb: 5, pot: 2 });
    expect(premioDe(15).mb).toBe(1);
    expect(premiosEntre(1, 3)).toEqual({ pb: 5, pot: 4, gb: 3 });
    expect(premiosEntre(4, 4)).toEqual({});
    expect(Object.keys(premioDe(11)).length).toBeGreaterThan(0);
  });
});
