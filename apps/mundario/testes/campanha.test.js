import { test, expect } from 'vitest';
import { clockSVG, ensure, newSession, nextSession, prepChecks, gen } from '../src/views/campanha-mesa.js';
test('sessão nova nasce planejada e o preparo conta os passos', () => {
  const c = ensure({ logs: [{ id: 'a', num: 1, st: 'jogada' }] });
  const x = newSession(c); expect(x.num).toBe(2); expect(nextSession(c)).toBe(x);
  expect(prepChecks(c, x).filter(z => z[0]).length).toBe(0);
  x.inicio = 'Grito na rua'; x.cenas.push({ id: 's', t: 'Cena', done: false }); c.secrets.push({ id: 'p', text: 'x', sess: x.id });
  expect(prepChecks(c, x).filter(z => z[0]).length).toBe(3);
});
test('relógio desenha uma fatia por segmento, pintando as cheias', () => {
  const s = clockSVG(6, 2); expect((s.match(/<path/g) || []).length).toBe(6); expect((s.match(/fill="transparent"/g) || []).length).toBe(4);
});
test('geradores devolvem ficha ou texto', () => {
  const r = () => 0.3;
  expect(gen('npc', r).type).toBe('character'); expect(gen('npc', r).fields.find(f => f.k === 'Segredo').s).toBe(true);
  expect(gen('place', r).type).toBe('location'); expect(typeof gen('hook', r).text).toBe('string');
});
