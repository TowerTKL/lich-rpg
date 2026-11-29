// Arrastar cenas e capítulos no manuscrito (handleDrop), com o banco trocado por um falso.
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/db.js', async (original) => ({ ...(await original()), put: async () => {}, del: async () => {} }));

const { S } = await import('../src/state.js');
const { handleDrop } = await import('../src/manuscritos/arrastar.js');
const { chaptersOf, scenesOf } = await import('../src/manuscritos/manuscritos.js');

const ms = { id: 'M' };
const ids = (arr) => arr.map((n) => n.id).join(',');
const cena = (id, parentId, order) => ({ id, manuscriptId: 'M', kind: 'scene', parentId, order });
const cap = (id, order) => ({ id, manuscriptId: 'M', kind: 'folder', parentId: null, order });

beforeEach(() => {
  S.docnodes = [cap('C1', 0), cap('C2', 10), cap('C3', 20),
    cena('a', 'C1', 0), cena('b', 'C1', 10), cena('c', 'C1', 20), cena('d', 'C2', 0), cena('e', 'C2', 10), cena('x', null, 0)];
});
const solta = (drag, alvo) => handleDrop(ms, drag, alvo);
const S_ = (id) => ({ kind: 'scene', id }), F = (id) => ({ kind: 'folder', id });

describe('arrastar cenas', () => {
  it('c antes de a, no mesmo capítulo', async () => { await solta(S_('c'), S_('a')); expect(ids(scenesOf('M', 'C1'))).toBe('c,a,b'); });
  it('a antes de c, descendo', async () => { await solta(S_('a'), S_('c')); expect(ids(scenesOf('M', 'C1'))).toBe('b,a,c'); });
  it('b vai pro C2 antes de e, e sai do C1', async () => {
    await solta(S_('b'), S_('e'));
    expect(ids(scenesOf('M', 'C2'))).toBe('d,b,e');
    expect(ids(scenesOf('M', 'C1'))).toBe('a,c');
  });
  it('solta no cabeçalho de um capítulo vazio', async () => { await solta(S_('a'), F('C3')); expect(ids(scenesOf('M', 'C3'))).toBe('a'); });
  it('solta no cabeçalho vai pro fim do capítulo', async () => { await solta(S_('a'), F('C2')); expect(ids(scenesOf('M', 'C2'))).toBe('d,e,a'); });
  it('vira cena solta', async () => { await solta(S_('d'), { kind: 'loose', id: '__loose' }); expect(ids(scenesOf('M', null))).toBe('x,d'); });
  it('cena solta entra num capítulo', async () => {
    await solta(S_('x'), S_('b'));
    expect(ids(scenesOf('M', 'C1'))).toBe('a,x,b,c');
    expect(ids(scenesOf('M', null))).toBe('');
  });
  it('soltar em si mesma não muda nada', async () => { await solta(S_('a'), S_('a')); expect(ids(scenesOf('M', 'C1'))).toBe('a,b,c'); });
});

describe('arrastar capítulos', () => {
  it('C3 antes de C1', async () => { await solta(F('C3'), F('C1')); expect(ids(chaptersOf('M'))).toBe('C3,C1,C2'); });
  it('C1 antes de C3, descendo', async () => { await solta(F('C1'), F('C3')); expect(ids(chaptersOf('M'))).toBe('C2,C1,C3'); });
  it('capítulo solto numa cena é ignorado', async () => { await solta(F('C1'), S_('d')); expect(ids(chaptersOf('M'))).toBe('C1,C2,C3'); });
  it('as cenas acompanham o capítulo movido', async () => { await solta(F('C1'), F('C3')); expect(ids(scenesOf('M', 'C1'))).toBe('a,b,c'); });
});
