import { test, expect } from 'vitest';
import { forceLayout } from '../src/views/relacoes.js';
test('layout de forças: ligados ficam mais perto que soltos e tudo cabe na área', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const p = forceLayout(ids, [['a', 'b'], ['b', 'c'], ['a', 'c'], ['d', 'e']], 800, 500);
  const d = (x, y) => Math.hypot(p[x].x - p[y].x, p[x].y - p[y].y);
  expect(d('a', 'b')).toBeLessThan(d('a', 'f'));
  for (const id of ids) { expect(p[id].x).toBeGreaterThanOrEqual(70); expect(p[id].x).toBeLessThanOrEqual(730); }
  expect(forceLayout(ids, [['a', 'b']], 800, 500)).toEqual(forceLayout(ids, [['a', 'b']], 800, 500));
});
import lotm from '../src/data/campanhas/lotm.json';
test('no grafo da campanha nenhum nó fica em cima do outro', () => {
  const ids = [...new Set(lotm.links.flatMap(l => [l.fromId, l.toId]))];
  const p = forceLayout(ids, lotm.links.map(l => [l.fromId, l.toId]), 1080, 460);
  let mn = 1e9; for (const a of ids) for (const b of ids) if (a < b) mn = Math.min(mn, Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y));
  expect(mn).toBeGreaterThan(46);
});
