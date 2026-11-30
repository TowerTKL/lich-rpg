import { describe, it, expect } from 'vitest';
import D from '../src/data/pokedex.json';
import X from '../src/data/gen1.json';
import { newBattle, step, act, captureRoll, parseTeam, aliveIdx, roundOrder, sideOf } from '../src/regras-batalha.js';

const P = D.P, byNo = n => P[n - 1], XX = X.X;
const st = (p, L) => { const [h, a, d, sa, sd, sp] = p.b; return { vida: Math.floor(2 * h * L / 100) + L + 10, FOR: 1 + Math.floor(a / 25) + Math.floor(L / 10), INT: 1 + Math.floor(sa / 25) + Math.floor(L / 10), VIG: 1 + Math.floor(d / 25), AGI: 1 + Math.floor(sp / 25), HAB: Math.max(1, Math.floor(L / 5)), CD: 10 + Math.floor((d + sd) / 50) + Math.floor(L / 10) }; };
const mult = (t, defs) => defs.reduce((m, d) => m * ((D.E[t] || {})[d] ?? 1), 1);
const knownIdx = (n, lv) => { const seen = []; (XX[n] || { ls: [] }).ls.filter(([l]) => l <= lv).forEach(([, i]) => { const k = seen.indexOf(i); if (k >= 0) seen.splice(k, 1); seen.push(i); }); return seen.slice(-4); };
const C = { MV: X.MV, st, byNo, mult, SPEC: D.S, knownIdx, spMod: n => Math.round((255 - XX[n].cr) / 255 * 10), P };
const mon = (n, lv, hp) => { const max = st(byNo(n), lv).vida; return { n, lv, max, hp: hp ?? max, nm: byNo(n).nm }; };
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; }; // sequência fixa de "dados" (0..1)
const golpeComDano = (n, lv, alvo) => knownIdx(n, lv).find(i => X.MV[i][4] && (!alvo || mult(X.MV[i][1], byNo(alvo).t) > 0));

function selvagem() {
  return newBattle(C, { kind: 'selv', A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 12), mon(1, 10)] }, B: { nm: 'Selvagem', i: 0, wild: true, team: [{ ...mon(19, 5), nm: 'Rattata selvagem' }] } });
}

describe('batalha de RPG', () => {
  it('começa com apresentação e quem tem mais Agilidade age primeiro', () => {
    const b = selvagem();
    expect(b.log[0].tx).toContain('selvagem apareceu');
    expect(b.turn).toBe(st(byNo(25), 12).AGI >= st(byNo(19), 5).AGI ? 'p0' : 'B');
  });
  it('golpe acerta, tira Vida e passa a vez; não deixa agir fora da vez', () => {
    let b = selvagem(); b.turn = 'p0';
    const r = step(C, b, { side: 'p0', k: 'mv', mv: golpeComDano(25, 12) }, seq(.99, .5, .5, .5));
    expect(r.bat.log.some(l => l.fx && l.fx.k === 'hit' && l.fx.s === 'p0') || r.bat.st === 'fim').toBe(true);
    expect(act(r.bat.B).hp).toBeLessThan(act(b.B).max);
    expect(step(C, r.bat, { side: 'p0', k: 'mv', mv: golpeComDano(25, 12) }).err || r.bat.st === 'fim').toBeTruthy();
  });
  it('desmaio do adversário selvagem encerra com vitória', () => {
    let b = selvagem(); b.turn = 'p0'; act(b.B).hp = 1;
    const r = step(C, b, { side: 'p0', k: 'mv', mv: golpeComDano(25, 12) }, seq(.99, .5));
    expect(r.bat.st).toBe('fim'); expect(r.bat.end).toBe('P');
  });
  it('quando o Pokémon do jogador desmaia, ele precisa escolher outro (sem gastar a vez)', () => {
    let b = selvagem(); b.turn = 'B'; act(b.P[0]).hp = 1;
    let r = step(C, b, { side: 'B', k: 'mv', mv: golpeComDano(19, 5) }, seq(.99, .5));
    expect(r.bat.need).toEqual(['p0']); expect(r.fx.find(f => f.k === 'hp').v).toBe(0);
    expect(step(C, r.bat, { side: 'p0', k: 'mv', mv: 0 }).err).toMatch(/próximo/);
    r = step(C, r.bat, { side: 'p0', k: 'troca', j: 1 });
    expect(r.bat.need).toEqual([]); expect(act(r.bat.P[0]).n).toBe(1);
  });
  it('treinador do Mestre manda o próximo Pokémon sozinho; perder todos encerra', () => {
    let b = newBattle(C, { kind: 'trein', A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 30)] }, B: { nm: 'Brock', i: 0, team: [mon(74, 5, 1), mon(95, 5, 1)] } });
    b.turn = 'p0';
    let r = step(C, b, { side: 'p0', k: 'mv', mv: golpeComDano(25, 30, 74) }, seq(.99, .5));
    expect(r.bat.B.i).toBe(1); expect(r.bat.log.at(-1).tx).toContain('Brock enviou');
    r.bat.turn = 'p0';
    r = step(C, r.bat, { side: 'p0', k: 'mv', mv: golpeComDano(25, 30, 95) }, seq(.99, .5));
    expect(r.bat.st).toBe('fim'); expect(r.bat.end).toBe('P'); expect(aliveIdx(r.bat.B)).toEqual([]);
  });
  it('não dá para fugir nem capturar em batalha de treinador', () => {
    const b = newBattle(C, { kind: 'trein', A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 10)] }, B: { nm: 'Brock', i: 0, team: [mon(74, 10)] } }); b.turn = 'p0';
    expect(step(C, b, { side: 'p0', k: 'fuga' }).err).toMatch(/fugir/);
    expect(step(C, b, { side: 'p0', k: 'bag', it: 'pb' }).err).toMatch(/capturar/);
  });
  it('Poké Bola: captura gasta a bola e registra; falha passa a vez', () => {
    let b = selvagem(); b.turn = 'p0';
    const ok = step(C, b, { side: 'p0', k: 'bag', it: 'pb' }, seq(.99));
    expect(ok.bat.end).toBe('cap'); expect(ok.fx).toContainEqual({ k: 'bag', t: 'ana', it: 'pb', d: -1 }); expect(ok.fx).toContainEqual({ k: 'cap', t: 'ana', n: 19, lv: 5 });
    const no = step(C, b, { side: 'p0', k: 'bag', it: 'pb' }, seq(.3));
    if (no.bat.st !== 'fim') expect(no.bat.turn).not.toBe('p0');
  });
  it('captura fica mais fácil com pouca Vida e Master Ball sempre pega', () => {
    const f = mon(150, 70); expect(captureRoll(C, f, 'mb').ok).toBe(true);
    const cheio = captureRoll(C, f, 'pb', 3, seq(.5)), fraco = captureRoll(C, { ...f, hp: 1 }, 'pb', 3, seq(.5));
    expect(fraco.bonus).toBe(cheio.bonus + 6);
  });
  it('Poção cura e gasta da mochila; Reviver só em desmaiado', () => {
    let b = selvagem(); b.turn = 'p0'; act(b.P[0]).hp = 5;
    const r = step(C, b, { side: 'p0', k: 'bag', it: 'pot' });
    expect(act(r.bat.P[0]).hp).toBe(Math.min(act(b.P[0]).max, 25)); expect(r.fx).toContainEqual({ k: 'bag', t: 'ana', it: 'pot', d: -1 });
    expect(step(C, b, { side: 'p0', k: 'bag', it: 'rev', j: 1 }).err).toMatch(/não está desmaiado/);
  });
  it('fuga depende da Agilidade', () => {
    let b = selvagem(); b.turn = 'p0';
    expect(step(C, b, { side: 'p0', k: 'fuga' }, seq(.99)).bat.end).toBe('fuga');
    expect(step(C, b, { side: 'p0', k: 'fuga' }, seq(0)).bat.turn).not.toBe('p0');
  });
  it('ferramentas do Mestre: ajustar Vida, narrar e passar a vez', () => {
    let b = selvagem(); const t0 = b.turn;
    let r = step(C, b, { side: 'B', k: 'hp', v: 3 }); expect(act(r.bat.B).hp).toBe(3);
    r = step(C, r.bat, { k: 'narra', tx: 'Começa a chover.' }); expect(r.bat.log.at(-1).tx).toBe('Começa a chover.');
    r = step(C, r.bat, { k: 'pass' }); expect(r.bat.turn).not.toBe(t0);
  });
  it('grupo contra BOSS: todos agem na rodada, o BOSS age mais vezes e escolhe o alvo', () => {
    const boss = { ...mon(150, 40), nm: 'Mewtwo' }; boss.max *= 3; boss.hp = boss.max;
    let b = newBattle(C, { kind: 'boss', P: [{ t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 30)] }, { t: 'bia', nm: 'Bia', i: 0, team: [mon(6, 36)] }], B: { nm: 'Mewtwo', i: 0, wild: true, acts: 2, team: [boss] } });
    expect(b.log[0].tx).toContain('BOSS');
    expect(b.ord.filter(k => k === 'B')).toHaveLength(2); expect(b.ord).toContain('p0'); expect(b.ord).toContain('p1');
    expect(step(C, b, { side: b.turn === 'p0' ? 'p1' : 'p0', k: 'mv', mv: 0 }).err).toMatch(/vez/);
    expect(step(C, { ...b, turn: 'p0' }, { side: 'p0', k: 'fuga' }).err).toMatch(/BOSS/);
    // o BOSS ataca a Bia (alvo escolhido)
    const bb = { ...b, turn: 'B' }; const r = step(C, bb, { side: 'B', k: 'mv', mv: golpeComDano(150, 40, 6), tg: 1 }, seq(.99, .5));
    expect(r.bat.log.at(-1).fx?.d || r.bat.log.find(l => l.fx && l.fx.s === 'B' && l.fx.d)?.fx.d).toBe('p1');
    expect(act(r.bat.P[1]).hp).toBeLessThan(act(b.P[1]).max);
  });
  it('grupo: quem perde todos os Pokémon sai; a batalha só acaba quando todos caem', () => {
    let b = newBattle(C, { kind: 'boss', P: [{ t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 10, 1)] }, { t: 'bia', nm: 'Bia', i: 0, team: [mon(4, 10)] }], B: { nm: 'Onix', i: 0, wild: true, team: [mon(95, 30)] } });
    b.turn = 'B';
    let r = step(C, b, { side: 'B', k: 'mv', mv: golpeComDano(95, 30, 25), tg: 0 }, seq(.99, .5));
    expect(r.bat.st).toBe('on'); expect(r.bat.log.some(l => /Ana não tem mais/.test(l.tx))).toBe(true);
    expect(r.bat.turn).not.toBe('p0'); expect(roundOrder(C, r.bat)).not.toContain('p0');
    act(r.bat.P[1]).hp = 1; r.bat.turn = 'B';
    r = step(C, r.bat, { side: 'B', k: 'mv', mv: golpeComDano(95, 30, 4) }, seq(.99, .5));
    expect(r.bat.st).toBe('fim'); expect(r.bat.end).toBe('B');
  });
  it('capturar um BOSS é mais difícil e ele não foge', () => {
    const f = { ...mon(150, 40), boss: true }, n = { ...mon(150, 40) };
    expect(captureRoll(C, f, 'pb', 3, seq(.5)).dc).toBe(captureRoll(C, n, 'pb', 3, seq(.5)).dc + 5);
    expect(captureRoll(C, f, 'pb', 3, seq(0)).flee).toBe(false);
  });
  it('lê o time do treinador do Mestre', () => {
    expect(parseTeam(P, 'Geodude 12, Onix nv 14\npikachu')).toEqual([{ n: 74, lv: 12 }, { n: 95, lv: 14 }, { n: 25, lv: 10 }]);
  });
});
