import { describe, it, expect } from 'vitest';
import D from '../src/data/pokedex.json';
import X from '../src/data/gen1.json';
import { newBattle, step, act, captureRoll, parseTeam, aliveIdx } from '../src/regras-batalha.js';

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
    expect(b.turn).toBe(st(byNo(25), 12).AGI >= st(byNo(19), 5).AGI ? 'A' : 'B');
  });
  it('golpe acerta, tira Vida e passa a vez; não deixa agir fora da vez', () => {
    let b = selvagem(); b.turn = 'A';
    const r = step(C, b, { side: 'A', k: 'mv', mv: golpeComDano(25, 12) }, seq(.99, .5, .5, .5));
    expect(r.bat.log.at(-1).fx.k === 'hit' || r.bat.st === 'fim').toBe(true);
    expect(act(r.bat.B).hp).toBeLessThan(act(b.B).max);
    expect(step(C, r.bat, { side: 'A', k: 'mv', mv: golpeComDano(25, 12) }).err || r.bat.st === 'fim').toBeTruthy();
  });
  it('desmaio do adversário selvagem encerra com vitória', () => {
    let b = selvagem(); b.turn = 'A'; act(b.B).hp = 1;
    const r = step(C, b, { side: 'A', k: 'mv', mv: golpeComDano(25, 12) }, seq(.99, .5));
    expect(r.bat.st).toBe('fim'); expect(r.bat.end).toBe('A');
  });
  it('quando o Pokémon do jogador desmaia, ele precisa escolher outro (sem gastar a vez)', () => {
    let b = selvagem(); b.turn = 'B'; act(b.A).hp = 1;
    let r = step(C, b, { side: 'B', k: 'mv', mv: golpeComDano(19, 5) }, seq(.99, .5));
    expect(r.bat.need).toBe('A'); expect(r.fx.find(f => f.k === 'hp').v).toBe(0);
    expect(step(C, r.bat, { side: 'A', k: 'mv', mv: 0 }).err).toMatch(/próximo/);
    r = step(C, r.bat, { side: 'A', k: 'troca', j: 1 });
    expect(r.bat.need).toBe(null); expect(act(r.bat.A).n).toBe(1); expect(r.bat.turn).toBe('A');
  });
  it('treinador do Mestre manda o próximo Pokémon sozinho; perder todos encerra', () => {
    let b = newBattle(C, { kind: 'trein', A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 30)] }, B: { nm: 'Brock', i: 0, team: [mon(74, 5, 1), mon(95, 5, 1)] } });
    b.turn = 'A';
    let r = step(C, b, { side: 'A', k: 'mv', mv: golpeComDano(25, 30, 74) }, seq(.99, .5));
    expect(r.bat.B.i).toBe(1); expect(r.bat.log.at(-1).tx).toContain('Brock enviou');
    r.bat.turn = 'A';
    r = step(C, r.bat, { side: 'A', k: 'mv', mv: golpeComDano(25, 30, 95) }, seq(.99, .5));
    expect(r.bat.st).toBe('fim'); expect(r.bat.end).toBe('A'); expect(aliveIdx(r.bat.B)).toEqual([]);
  });
  it('não dá para fugir nem capturar em batalha de treinador', () => {
    const b = newBattle(C, { kind: 'trein', A: { t: 'ana', nm: 'Ana', i: 0, team: [mon(25, 10)] }, B: { nm: 'Brock', i: 0, team: [mon(74, 10)] } }); b.turn = 'A';
    expect(step(C, b, { side: 'A', k: 'fuga' }).err).toMatch(/fugir/);
    expect(step(C, b, { side: 'A', k: 'bag', it: 'pb' }).err).toMatch(/capturar/);
  });
  it('Poké Bola: captura gasta a bola e registra; falha passa a vez', () => {
    let b = selvagem(); b.turn = 'A';
    const ok = step(C, b, { side: 'A', k: 'bag', it: 'pb' }, seq(.99));
    expect(ok.bat.end).toBe('cap'); expect(ok.fx).toContainEqual({ k: 'bag', t: 'ana', it: 'pb', d: -1 }); expect(ok.fx).toContainEqual({ k: 'cap', t: 'ana', n: 19, lv: 5 });
    const no = step(C, b, { side: 'A', k: 'bag', it: 'pb' }, seq(.3));
    if (no.bat.st !== 'fim') expect(no.bat.turn).toBe('B');
  });
  it('captura fica mais fácil com pouca Vida e Master Ball sempre pega', () => {
    const f = mon(150, 70); expect(captureRoll(C, f, 'mb').ok).toBe(true);
    const cheio = captureRoll(C, f, 'pb', 3, seq(.5)), fraco = captureRoll(C, { ...f, hp: 1 }, 'pb', 3, seq(.5));
    expect(fraco.bonus).toBe(cheio.bonus + 6);
  });
  it('Poção cura e gasta da mochila; Reviver só em desmaiado', () => {
    let b = selvagem(); b.turn = 'A'; act(b.A).hp = 5;
    const r = step(C, b, { side: 'A', k: 'bag', it: 'pot' });
    expect(act(r.bat.A).hp).toBe(Math.min(act(b.A).max, 25)); expect(r.fx).toContainEqual({ k: 'bag', t: 'ana', it: 'pot', d: -1 });
    expect(step(C, b, { side: 'A', k: 'bag', it: 'rev', j: 1 }).err).toMatch(/não está desmaiado/);
  });
  it('fuga depende da Agilidade', () => {
    let b = selvagem(); b.turn = 'A';
    expect(step(C, b, { side: 'A', k: 'fuga' }, seq(.99)).bat.end).toBe('fuga');
    expect(step(C, b, { side: 'A', k: 'fuga' }, seq(0)).bat.turn).toBe('B');
  });
  it('ferramentas do Mestre: ajustar Vida, narrar e passar a vez', () => {
    let b = selvagem(); const t0 = b.turn;
    let r = step(C, b, { side: 'B', k: 'hp', v: 3 }); expect(act(r.bat.B).hp).toBe(3);
    r = step(C, r.bat, { k: 'narra', tx: 'Começa a chover.' }); expect(r.bat.log.at(-1).tx).toBe('Começa a chover.');
    r = step(C, r.bat, { k: 'pass' }); expect(r.bat.turn).not.toBe(t0);
  });
  it('lê o time do treinador do Mestre', () => {
    expect(parseTeam(P, 'Geodude 12, Onix nv 14\npikachu')).toEqual([{ n: 74, lv: 12 }, { n: 95, lv: 14 }, { n: 25, lv: 10 }]);
  });
});
