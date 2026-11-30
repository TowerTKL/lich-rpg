import { describe, it, expect } from 'vitest';
import D from '../src/data/pokedex.json';
import X from '../src/data/gen1.json';
import { EFEITOS, efeitoDe, newBattle, step, act, agiOf, terrainMods } from '../src/regras-batalha.js';

const P = D.P, byNo = n => P[n - 1], XX = X.X;
const st = (p, L) => { const [h, a, d, sa, sd, sp] = p.b; return { vida: Math.floor(2 * h * L / 100) + L + 10, FOR: 1 + Math.floor(a / 25) + Math.floor(L / 10), INT: 1 + Math.floor(sa / 25) + Math.floor(L / 10), VIG: 1 + Math.floor(d / 25), AGI: 1 + Math.floor(sp / 25), HAB: Math.max(1, Math.floor(L / 5)), CD: 10 + Math.floor((d + sd) / 50) + Math.floor(L / 10) }; };
const mult = (t, defs) => defs.reduce((m, d) => m * ((D.E[t] || {})[d] ?? 1), 1);
const TODOS = X.MV.map((_, i) => i);
const C = { MV: X.MV, st, byNo, mult, SPEC: D.S, knownIdx: () => TODOS, spMod: n => Math.round((255 - XX[n].cr) / 255 * 10), P };
const mon = (n, lv, hp) => { const max = st(byNo(n), lv).vida; return { n, lv, max, hp: hp ?? max, nm: byNo(n).nm }; };
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
const G = nome => { const i = X.MV.findIndex(m => m[0] === nome); if (i < 0) throw new Error('golpe ' + nome); return i; };
// batalha 1 contra 1, vez do jogador (p0); o adversário é o B
function luta(nA, lvA, nB, lvB, ter = 'ginasio') {
  const b = newBattle(C, { kind: 'trein', ter, A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(nA, lvA)] }, B: { nm: 'Rival', i: 0, team: [mon(nB, lvB)] } });
  b.turn = 'p0'; b.ord = ['p0', 'B']; b.k = 0; return b;
}
const usa = (b, side, nome, rnd = seq(.99, .5), extra = {}) => step(C, b, { side, k: 'mv', mv: G(nome), ...extra }, rnd);

describe('efeitos dos golpes', () => {
  it('todo texto de golpe da Pokédex tem uma regra de batalha', () => {
    const sem = X.MV.filter(m => !efeitoDe(m)).map(m => `${m[0]}: "${m[5]}"`);
    expect(sem).toEqual([]);
    expect(Object.keys(EFEITOS).length).toBeGreaterThanOrEqual(79);
  });
  it('Rosnado: o alvo passa a causar −2 de dano', () => {
    const r = usa(luta(25, 10, 19, 10), 'p0', 'Rosnado');
    expect(act(r.bat.B).m.dmg).toBe(-2);
  });
  it('Chicote de Cauda acumula −1 na CD do alvo', () => {
    let r = usa(luta(7, 10, 19, 10), 'p0', 'Chicote de Cauda');
    r.bat.turn = 'p0'; r = usa(r.bat, 'p0', 'Chicote de Cauda');
    expect(act(r.bat.B).m.cd).toBe(-2);
  });
  it('Pó do Sono: falhou no teste, dorme e perde as próximas ações', () => {
    let r = usa(luta(1, 10, 19, 10), 'p0', 'Pó do Sono', seq(0, 0));   // teste de Vigor 1 → falha; sono 1d4
    const alvo = act(r.bat.B); expect(alvo.sn).toBeGreaterThan(1);
    r.bat.turn = 'B'; r = step(C, r.bat, { side: 'B', k: 'mv', mv: G('Investida') }, seq(.99));
    expect(r.bat.log.some(l => /está dormindo/.test(l.tx))).toBe(true);
    expect(act(r.bat.P[0]).hp).toBe(act(r.bat.P[0]).max);
  });
  it('Veneno tira Vida no fim de cada ação de quem está envenenado', () => {
    const b = luta(1, 10, 19, 10); act(b.B).s = 'ev'; b.turn = 'B';
    const r = step(C, b, { side: 'B', k: 'mv', mv: G('Rosnado') }, seq(.5, .99));
    expect(r.bat.log.some(l => /dano do veneno/.test(l.tx))).toBe(true);
    expect(act(r.bat.B).hp).toBeLessThan(act(b.B).max);
  });
  it('Veneno não pega em Pokémon do tipo Veneno', () => {
    const r = usa(luta(1, 10, 23, 10), 'p0', 'Pó Venenoso', seq(0, 0));
    expect(act(r.bat.B).s).toBeUndefined(); expect(r.bat.log.at(-1).tx).toMatch(/Não afeta/);
  });
  it('Paralisia tira 4 de Agilidade', () => {
    const b = luta(25, 10, 19, 10); const antes = agiOf(C, act(b.B));
    const r = usa(b, 'p0', 'Onda de Trovão');
    expect(act(r.bat.B).s).toBe('pa'); expect(agiOf(C, act(r.bat.B))).toBe(antes - 4);
  });
  it('Onda de Trovão não afeta tipo Terra', () => {
    const r = usa(luta(25, 10, 27, 10), 'p0', 'Onda de Trovão');
    expect(act(r.bat.B).s).toBeUndefined();
  });
  it('Absorver cura metade do dano causado', () => {
    const b = luta(43, 20, 19, 10); act(b.P[0]).hp = 5;
    const r = usa(b, 'p0', 'Absorver');
    expect(act(r.bat.P[0]).hp).toBeGreaterThan(5);
  });
  it('Raio Solar carrega numa rodada e acerta na seguinte, mesmo escolhendo outro golpe', () => {
    let r = usa(luta(1, 30, 19, 10), 'p0', 'Raio Solar');
    expect(act(r.bat.P[0]).car).toBe(G('Raio Solar')); expect(act(r.bat.B).hp).toBe(act(r.bat.B).max);
    r.bat.turn = 'p0'; r = usa(r.bat, 'p0', 'Investida');
    expect(r.bat.log.some(l => /usou Raio Solar/.test(l.tx))).toBe(true);
    expect(act(r.bat.B).hp).toBeLessThan(act(r.bat.B).max);
  });
  it('Hiper Raio: o usuário perde a ação seguinte', () => {
    let r = usa(luta(19, 30, 74, 30), 'p0', 'Hiper Raio');
    r.bat.turn = 'p0'; r = usa(r.bat, 'p0', 'Investida');
    expect(r.bat.log.some(l => /precisa recarregar/.test(l.tx))).toBe(true);
  });
  it('Tapa Duplo acerta de 2 a 5 vezes', () => {
    const r = usa(luta(35, 30, 74, 40), 'p0', 'Tapa Duplo', seq(.99, .5, .99, .5, .5, .5, .5, .5));
    expect(r.bat.log.find(l => /Tapa Duplo/.test(l.tx)).tx).toMatch(/Acertou [2-5] vezes/);
  });
  it('Dança das Espadas dá +2 no dano físico', () => {
    const r = usa(luta(15, 30, 19, 10), 'p0', 'Dança das Espadas');
    expect(act(r.bat.P[0]).m.dF).toBe(2);
  });
  it('Recuperação cura metade da Vida máxima', () => {
    const b = luta(137, 20, 19, 10); act(b.P[0]).hp = 1;
    const r = usa(b, 'p0', 'Recuperação');
    expect(act(r.bat.P[0]).hp).toBe(1 + Math.ceil(act(b.P[0]).max / 2));
  });
  it('Fúria do Dragão causa sempre 12', () => {
    const b = luta(148, 30, 74, 40); const r = usa(b, 'p0', 'Fúria do Dragão');
    expect(act(b.B).max - act(r.bat.B).hp).toBe(12);
  });
  it('Explosão: o usuário desmaia', () => {
    const r = usa(luta(74, 30, 19, 10), 'p0', 'Explosão');
    expect(act(r.bat.P[0]).hp).toBe(0);
  });
  it('Reflexo corta o dano físico pela metade por 5 rodadas', () => {
    const r = usa(luta(122, 30, 19, 10), 'p0', 'Reflexo');
    expect(r.bat.sf.P.ref).toBe(r.bat.round + 5 - (r.bat.round - 1)); // rodada em que foi usado + 5
  });
  it('Neblina anula bônus e penalidades', () => {
    let r = usa(luta(109, 30, 19, 10), 'p0', 'Dança das Espadas');
    r.bat.turn = 'p0'; r = usa(r.bat, 'p0', 'Neblina');
    expect(act(r.bat.P[0]).m).toBeUndefined();
  });
  it('Metrônomo usa outro golpe sorteado', () => {
    const r = usa(luta(35, 30, 19, 10), 'p0', 'Metrônomo', seq(.3, .99, .5));
    expect(r.bat.log.some(l => /Saiu /.test(l.tx))).toBe(true);
  });
  it('terreno: Água dá +2 a golpes de Água e −2 a Fogo; Noite tira 1 dos acertos', () => {
    expect(terrainMods('agua', 'Água').dmg).toBe(2); expect(terrainMods('agua', 'Fogo').dmg).toBe(-2);
    expect(terrainMods('noite', 'Normal').hit).toBe(-1); expect(terrainMods('noite', 'Fantasma').hit).toBe(0);
    expect(terrainMods('ginasio', 'Fogo')).toEqual({ dmg: 0, hit: 0 });
  });
  it('terreno aparece na rolagem do golpe', () => {
    const r = usa(luta(7, 20, 19, 10, 'agua'), 'p0', 'Bolhas');
    expect(r.bat.log.find(l => l.fx && l.fx.roll && /Bolhas/.test(l.tx)).fx.roll).toMatch(/terreno \+2 no dano/);
  });
});
