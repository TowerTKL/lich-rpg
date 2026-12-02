import { describe, it, expect } from 'vitest';
import DATA from '../src/data/pokedex.json';
import { extrasDoCeu, trocaMato, terrenoDoCeu, faltaMO, bloqueiosDe, MOS, BLOQUEIOS, sortearEncontro, rivalEquipe, rocketEquipe, ROCKET, conquistasNovas, proximaConquista, CONQUISTAS, resumoTexto } from '../src/aventura-regras.js';
import { parseTeam } from '../src/regras-batalha.js';
import * as fonte from '../src/aventura-regras.js?raw';

const NOMES = new Set(DATA.P.map(p => p.nm));
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('céu no Mato', () => {
  it('todos os Pokémon das listas existem na Pokédex', () => {
    for (const h of ['manha', 'dia', 'tarde', 'noite']) for (const c of ['limpo', 'chuva', 'tempestade', 'neblina', 'neve', 'sol']) for (const t of ['grama', 'caverna', 'agua'])
      for (const nm of extrasDoCeu({ h, c }, t)) expect(NOMES.has(nm), nm).toBe(true);
  });
  it('de dia e tempo bom nada muda', () => {
    expect(extrasDoCeu({ h: 'dia', c: 'limpo' }, 'grama')).toEqual([]);
    expect(trocaMato({ ter: 'grama', ceu: { h: 'dia', c: 'limpo' }, col: 0 }, () => 0)).toBeNull();
  });
  it('à noite troca às vezes, só nas faixas comuns e sem shiny', () => {
    const ceu = { h: 'noite', c: 'limpo' };
    expect(trocaMato({ ter: 'grama', ceu, col: 0 }, seq(0.1, 0)).nm).toBe('Oddish');
    expect(trocaMato({ ter: 'grama', ceu, col: 0 }, () => 0.5)).toBeNull();
    expect(trocaMato({ ter: 'grama', ceu, col: 3 }, () => 0)).toBeNull();
    expect(trocaMato({ ter: 'grama', ceu, col: 0, shiny: true }, () => 0)).toBeNull();
  });
  it('a chuva traz Pokémon de água e a frase diz o motivo', () => {
    const r = trocaMato({ ter: 'grama', ceu: { h: 'dia', c: 'chuva' }, col: 1 }, seq(0, 0));
    expect(r.nm).toBe('Poliwag'); expect(r.tx).toMatch(/chuva/);
  });
  it('a batalha fica no cenário da noite', () => {
    expect(terrenoDoCeu('grama', { h: 'noite' })).toBe('noite');
    expect(terrenoDoCeu('agua', { h: 'noite' })).toBe('agua');
    expect(terrenoDoCeu('grama', { h: 'dia' })).toBe('grama');
  });
});

describe('MOs', () => {
  const tudo = { mos: { corte: 1, surf: 1, forca: 1, voar: 1, flash: 1 }, ins: 255, tipos: ['Água', 'Voador', 'Normal', 'Lutador', 'Elétrico'] };
  it('cada lugar travado existe e cada MO existe', () => {
    const lugares = new Set([...DATA.R.map(r => r[0]), 'Cinnabar']);
    for (const [l, ms] of Object.entries(BLOQUEIOS)) { expect(lugares.has(l), l).toBe(true); for (const m of ms) expect(MOS[m]).toBeTruthy(); }
  });
  it('precisa da MO, da insígnia e de um Pokémon que consiga', () => {
    expect(faltaMO('surf', tudo)).toEqual([]);
    expect(faltaMO('surf', { ...tudo, mos: {} })[0]).toMatch(/não tem a MO Surf/);
    expect(faltaMO('surf', { ...tudo, ins: 0 })[0]).toMatch(/insígnia/);
    expect(faltaMO('surf', { ...tudo, tipos: ['Fogo'] })[0]).toMatch(/ninguém/);
  });
  it('lugar sem bloqueio passa; com bloqueio lista o que falta; voar exige a MO Voar', () => {
    expect(bloqueiosDe('Rota 1', {}, 'pe')).toEqual([]);
    expect(bloqueiosDe('Ilhas Seafoam', { ...tudo, mos: { surf: 1 } }).map(x => x.mo)).toEqual(['forca']);
    expect(bloqueiosDe('Pewter', { ...tudo, mos: {} }, 'voo').map(x => x.mo)).toEqual(['voar']);
    expect(bloqueiosDe('Ilhas Seafoam', tudo, 'voo')).toEqual([]);
  });
});

describe('encontros na rota', () => {
  const ctx = { ter: 'grama', tabela: ['Pidgey', 'Rattata', 'Pidgey', 'Rattata', 'Pidgeotto'], faixa: '2–5', nvGrupo: 6 };
  it('treinador vem com equipe válida', () => {
    const e = sortearEncontro(ctx, seq(0.1, 0.5, 0.9, 0.3, 0.2, 0.7, 0.1, 0.4));
    expect(e.k).toBe('trein'); expect(parseTeam(DATA.P, e.tm).length).toBeGreaterThan(0);
  });
  it('todos os Pokémon dos treinadores existem', () => {
    for (let i = 0; i < 300; i++) { const e = sortearEncontro({ ...ctx, ter: ['grama', 'caverna', 'agua', 'cidade'][i % 4] }); if (e.k === 'trein') for (const s of e.tm.split(', ')) expect(NOMES.has(s.replace(/ \d+$/, '')), s).toBe(true); }
  });
  it('item, raro (com shiny raro) e nada', () => {
    const tipos = new Set(); for (let i = 0; i < 400; i++) tipos.add(sortearEncontro(ctx).k);
    expect([...tipos].sort()).toEqual(['item', 'nada', 'raro', 'trein']);
    const r = sortearEncontro(ctx, seq(0.75, 0.01)); expect(r).toMatchObject({ k: 'raro', nm: 'Rattata', lv: 5, sh: true });
    expect(sortearEncontro({ ...ctx, tabela: null }, () => 0.8).k).not.toBe('raro');
  });
});

describe('rival e Equipe Rocket', () => {
  it('a equipe do rival cresce e evolui', () => {
    expect(rivalEquipe(7, 1, 5)).toBe('Squirtle 8');
    const t = parseTeam(DATA.P, rivalEquipe(4, 6, 40)); expect(t.length).toBe(6);
    expect(t.map(x => DATA.P[x.n - 1].nm)).toContain('Charizard'); expect(t.map(x => DATA.P[x.n - 1].nm)).toContain('Pidgeot');
    for (const ini of [1, 4, 7, 25, 133]) for (let e = 1; e <= 8; e++) for (const s of rivalEquipe(ini, e, 10 + e * 5).split(', ')) expect(NOMES.has(s.replace(/ \d+$/, '')), s).toBe(true);
  });
  it('a Equipe Rocket tem equipe válida e falas próprias', () => {
    for (const k of Object.keys(ROCKET)) { const t = rocketEquipe(k, 15); expect(parseTeam(DATA.P, t).length).toBeGreaterThan(1); for (const nm of ROCKET[k].pool) expect(NOMES.has(nm), nm).toBe(true); }
  });
});

describe('conquistas da Pokédex', () => {
  it('entrega só as novas e mostra a próxima', () => {
    expect(conquistasNovas(26, {}).map(c => c.q)).toEqual([10, 25]);
    expect(conquistasNovas(26, { 10: 1 }).map(c => c.q)).toEqual([25]);
    expect(proximaConquista(26).q).toBe(50); expect(proximaConquista(151)).toBeNull();
    expect(CONQUISTAS.at(-1).q).toBe(151);
  });
});

describe('resumo da sessão', () => {
  it('junta por treinador, mostra a viagem uma vez e respeita o período', () => {
    const hist = { a: { 1: { k: 'cap', tx: 'Capturou Pidgey (nível 3)', t: 200 }, 2: { k: 'loc', tx: 'Chegou em Rota 1', t: 150 }, 3: { k: 'cap', tx: 'Velho', t: 10 } }, b: { 1: { k: 'loc', tx: 'Chegou em Rota 1', t: 151 }, 2: { k: 'ins', tx: 'Ganhou a Insígnia Rocha', t: 300 } } };
    const s = resumoTexto(hist, { a: 'Ana', b: 'Bia' }, { desde: 100 });
    expect(s).toContain('*Ana*\n🎯 Capturou Pidgey (nível 3)'); expect(s).toContain('*Bia*\n🏅 Ganhou a Insígnia Rocha');
    expect(s.match(/Chegou em Rota 1/g).length).toBe(1); expect(s).not.toContain('Velho');
    expect(resumoTexto({}, { a: 'Ana' })).toContain('Nada registrado');
  });
});
it('nenhuma fala é copiada dos jogos ou do desenho', () => { expect(String(fonte.default)).not.toMatch(/Prepare-se para encrenca|decolando na velocidade da luz/i); });

import { comBonus, ATRS_BONUS } from '../src/regras-batalha.js';
describe('bônus de status (Pokémon recuperado da Equipe Rocket)', () => {
  it('+1 em cada atributo de batalha, sem mexer na Vida', () => {
    const s = { vida: 30, FOR: 3, INT: 2, VIG: 2, AGI: 4, HAB: 1, CD: 11 };
    expect(comBonus({ ...s }, 1)).toEqual({ vida: 30, FOR: 4, INT: 3, VIG: 3, AGI: 5, HAB: 2, CD: 12 });
    expect(comBonus({ ...s }, 0)).toEqual(s);
    expect(ATRS_BONUS).toEqual(['FOR', 'INT', 'VIG', 'AGI', 'HAB', 'CD']);
  });
});
