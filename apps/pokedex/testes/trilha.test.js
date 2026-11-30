import { describe, it, expect } from 'vitest';
import { escolher, faixaFim, faixaDoRepertorio, idDoLink, REPERTORIO, LUGAR, FAIXAS } from '../src/trilha.js';
import { BATALHAS_YT } from '../src/batalhas-yt.js';

const luta = (kind, nm, id = 'b1') => ({ id, kind, st: 'luta', B: { nm }, P: [] });

describe('trilha do YouTube', () => {
  it('tem as 100 faixas da playlist, sem repetir', () => {
    expect(BATALHAS_YT.length).toBe(100);
    expect(new Set(BATALHAS_YT.map(x => x[0])).size).toBe(100);
    for (const [id] of BATALHAS_YT) expect(id).toMatch(/^[\w-]{11}$/);
  });
  it('todo lugar do mapa tem tema', () => {
    for (const k of Object.values(LUGAR)) expect(FAIXAS[k]).toBeTruthy();
    expect(escolher({ lugar: 'Mt. Moon' }).nm).toBe('Mt. Moon');
    expect(escolher({ lugar: 'Lavender' }).nm).toBe('Lavender Town');
    expect(escolher({}).nm).toBe('Pallet Town');
  });
  it('batalhas escolhem a faixa certa (Kanto primeiro)', () => {
    expect(escolher({ bat: luta('selv') }).nm).toMatch(/Wild/);
    expect(escolher({ bat: luta('trein', 'Líder Brock') }).nm).toMatch(/Gym Leader/);
    expect(escolher({ bat: luta('trein', 'Giovanni') }).nm).toMatch(/Giovanni/);
    expect(escolher({ bat: luta('trein', 'Recruta da Equipe Rocket') }).nm).toMatch(/Team Rocket/);
    expect(escolher({ bat: luta('trein', 'Lance') }).nm).toMatch(/Champion|Elite/);
    expect(escolher({ bat: luta('boss'), nomeDoBoss: 'Mewtwo' }).nm).toMatch(/Mewtwo/);
    expect(escolher({ bat: luta('boss'), nomeDoBoss: 'Zapdos' }).nm).toBe('Legendary Battle - FireRed/LeafGreen');
    const t = escolher({ bat: luta('trein', 'Joana') });
    expect(REPERTORIO.find(x => x.id === t.id).kanto).toBe(true);
  });
  it('todos os aparelhos tiram a mesma faixa para a mesma luta', () => {
    const a = escolher({ bat: luta('selv', '', 'x9') }), b = escolher({ bat: luta('selv', '', 'x9') });
    expect(a.id).toBe(b.id);
  });
  it('o Mestre pode forçar uma faixa, um link ou silêncio', () => {
    expect(escolher({ forcada: { id: '-' }, bat: luta('selv') })).toBeNull();
    expect(escolher({ forcada: { id: 'centro' } }).nm).toBe('Centro Pokémon');
    expect(escolher({ forcada: { id: 'https://youtu.be/dQw4w9WgXcQ' } }).id).toBe('dQw4w9WgXcQ');
    expect(faixaDoRepertorio('lider', { modo: 'gFRw4tSDnjs' }).nm).toMatch(/Black/);
    expect(escolher({ bat: luta('selv'), sel: { selvagem: 'todos' } })).toBeTruthy();
  });
  it('fim da luta: fanfarra de vitória ou de captura', () => {
    expect(faixaFim({ st: 'fim', end: 'P', kind: 'selv', B: {} })).toBe('vitoria');
    expect(faixaFim({ st: 'fim', end: 'P', kind: 'trein', B: { nm: 'Líder Misty' } })).toBe('vitoriaLider');
    expect(faixaFim({ st: 'fim', end: 'cap', kind: 'selv', B: {} })).toBe('captura');
    expect(faixaFim({ st: 'fim', end: 'B', kind: 'selv', B: {} })).toBeNull();
    expect(escolher({ fim: 'vitoria' }).loop).toBe(false);
    expect(escolher({ centro: true, lugar: 'Pallet' }).nm).toBe('Centro Pokémon');
  });
  it('lê links do YouTube', () => {
    expect(idDoLink('https://www.youtube.com/watch?v=LgK2f47q8cU&list=PLNVA15CuezfM-AZLt6IM9Xwk3VGySwn8R')).toBe('LgK2f47q8cU');
    expect(idDoLink('https://youtu.be/LgK2f47q8cU?t=3')).toBe('LgK2f47q8cU');
    expect(idDoLink('nada')).toBe('');
  });
});
