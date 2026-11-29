// Árvore genealógica (gerações, parceiros lado a lado, bloqueio de "ancestral de si mesmo")
// e fluxo causa → efeito da linha do tempo (colunas, ciclos).
import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../src/state.js';
import { flowLayout, reaches } from '../src/views/linha-do-tempo.js';
import { treeLayout, isDesc, TW } from '../src/views/arvores.js';

const ev = (id, sort, leadsTo = []) => ({ id, title: id, sort, leadsTo });

describe('fluxo causa → efeito', () => {
  it('cadeia A→B→C em colunas 0, 1, 2', () => {
    const L = flowLayout([ev('A', 1, ['B']), ev('B', 2, ['C']), ev('C', 3)]);
    expect([L.pos.A.col, L.pos.B.col, L.pos.C.col]).toEqual([0, 1, 2]);
  });
  it('o efeito fica depois da causa mais distante (atalho A→C não puxa C pra trás)', () => {
    const L = flowLayout([ev('A', 1, ['B', 'C']), ev('B', 2, ['C']), ev('C', 3)]);
    expect(L.pos.C.col).toBe(2);
  });
  it('duas causas na mesma coluna, em linhas diferentes', () => {
    const L = flowLayout([ev('A', 1, ['C']), ev('B', 2, ['C']), ev('C', 3)]);
    expect(L.pos.A.col).toBe(0);
    expect(L.pos.B.col).toBe(0);
    expect(L.pos.A.row).not.toBe(L.pos.B.row);
    expect(L.edges).toHaveLength(2);
  });
  it('ignora seta duplicada, laço em si mesmo e evento inexistente', () => {
    const L = flowLayout([ev('A', 1, ['B', 'B', 'A', 'Z']), ev('B', 2)]);
    expect(L.edges).toHaveLength(1);
    expect(L.cyclic).toBeFalsy();
  });
  it('ciclo vindo de dados antigos não trava e é sinalizado', () => {
    const L = flowLayout([ev('A', 1, ['B']), ev('B', 2, ['A'])]);
    expect(L.cyclic).toBe(true);
    expect(L.pos.A && L.pos.B).toBeTruthy();
  });
  describe('reaches (o que impede criar ciclo)', () => {
    beforeEach(() => { S.events = [ev('A', 1, ['B']), ev('B', 2, ['C']), ev('C', 3)]; });
    it('A chega em C, então ligar C→A seria ciclo', () => expect(reaches('A', 'C')).toBe(true));
    it('C não chega em A', () => expect(reaches('C', 'A')).toBe(false));
  });
});

describe('árvore genealógica', () => {
  const m = (id) => ({ id, x: 0, y: 0 });
  // avós G1+G2 → pai P; P + mãe M → filhos F1, F2; F1 + parceira X
  const members = ['F2', 'X', 'G2', 'F1', 'M', 'P', 'G1'].map(m);
  const edges = [
    { kind: 'partner', a: 'G1', b: 'G2' }, { kind: 'parent', a: 'G1', b: 'P' }, { kind: 'parent', a: 'G2', b: 'P' },
    { kind: 'partner', a: 'P', b: 'M' }, { kind: 'parent', a: 'P', b: 'F1' }, { kind: 'parent', a: 'M', b: 'F1' },
    { kind: 'parent', a: 'P', b: 'F2' }, { kind: 'parent', a: 'M', b: 'F2' },
    { kind: 'partner', a: 'F1', b: 'X' },
  ];
  const pos = treeLayout(members, edges);
  const y = (id) => pos[id].y, x = (id) => pos[id].x;

  it('avós na 1ª geração, pais na 2ª, filhos na 3ª', () => {
    expect(y('G1')).toBe(y('G2'));
    expect(y('G1')).toBeLessThan(y('P'));
    expect(y('P')).toBeLessThan(y('F1'));
    expect(y('F1')).toBe(y('F2'));
  });
  it('quem entra só como parceiro sobe pra geração do par', () => {
    expect(y('M')).toBe(y('P'));
    expect(y('X')).toBe(y('F1'));
  });
  it('parceiros lado a lado', () => {
    for (const [a, b] of [['G1', 'G2'], ['P', 'M'], ['F1', 'X']]) expect(Math.abs(x(a) - x(b))).toBe(TW + 34);
  });
  it('ninguém sobreposto', () => {
    expect(new Set(Object.values(pos).map((p) => p.x + ',' + p.y)).size).toBe(members.length);
  });
  it('filiação circular (dados ruins) não trava', () => {
    const p = treeLayout([m('A'), m('B')], [{ kind: 'parent', a: 'A', b: 'B' }, { kind: 'parent', a: 'B', b: 'A' }]);
    expect(p.A && p.B).toBeTruthy();
  });
  it('árvore vazia não quebra', () => expect(treeLayout([], [])).toEqual({}));
  it('isDesc: F descende de G, G não descende de F (pôr F como pai de G é bloqueado)', () => {
    const T = { edges: [{ kind: 'parent', a: 'G', b: 'P' }, { kind: 'parent', a: 'P', b: 'F' }] };
    expect(isDesc(T, 'G', 'F')).toBe(true);
    expect(isDesc(T, 'F', 'G')).toBe(false);
  });
});
