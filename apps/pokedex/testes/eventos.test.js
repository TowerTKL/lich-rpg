import { describe, it, expect } from 'vitest';
import { comprar, usarItem, LOJA } from '../src/eventos-regras.js';

describe('Poké Mart', () => {
  it('compra com o dinheiro da mochila', () => {
    const r = comprar({ money: 1000, pb: 1 }, { pb: 2, pot: 1 });
    expect(r).toMatchObject({ ok: true, total: 700 });
    expect(r.bag).toMatchObject({ money: 300, pb: 3, pot: 1 });
  });
  it('não deixa comprar sem dinheiro, nada ou o que não vende', () => {
    expect(comprar({ money: 100 }, { pb: 1 }).ok).toBe(false);
    expect(comprar({ money: 9999 }, {}).ok).toBe(false);
    expect(comprar({ money: 9999 }, { mb: 1 }).ok).toBe(false);
    expect(LOJA.some(x => x[0] === 'mb')).toBe(false);
  });
});
describe('itens fora da batalha', () => {
  it('Poção cura até o máximo e gasta o item', () => {
    expect(usarItem({ pot: 1 }, 'pot', 10, 25)).toMatchObject({ ok: true, hp: 25, bag: { pot: 0 } });
    expect(usarItem({ hpot: 1 }, 'hpot', 1, 40).hp).toBe(40);
  });
  it('regras do Reviver e da Vida cheia', () => {
    expect(usarItem({ rev: 1 }, 'rev', 0, 30)).toMatchObject({ ok: true, hp: 15 });
    expect(usarItem({ rev: 1 }, 'rev', 5, 30).ok).toBe(false);
    expect(usarItem({ pot: 1 }, 'pot', 0, 30).ok).toBe(false);
    expect(usarItem({ pot: 1 }, 'pot', 30, 30).ok).toBe(false);
    expect(usarItem({}, 'pot', 3, 30).ok).toBe(false);
  });
});
