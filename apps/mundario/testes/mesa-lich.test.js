import { test, expect } from 'vitest';
import { hooksOf, journalMD, fromEntity, pokeStats, POKE } from '../src/views/campanhas.js';
import { addDays, fmtCal, PRESETS, textToMonths } from '../src/views/calendario.js';
import lotm from '../src/data/campanhas/lotm.json';
import { remapIds } from '../src/app/compartilhar.js';
test('ganchos viram linhas limpas e o Jornal não leva segredos', () => {
  expect(hooksOf('- O monóculo sumiu\n200 XP\n• Quem é o homem de chapéu?')).toEqual(['O monóculo sumiu', 'Quem é o homem de chapéu?']);
  const t = journalMD({ name: 'LotM' }, { num: 3, title: 'Névoa', date: '1350-01-10', players: 'Ana', summary: 'Fomos ao cais. %%O capitão mentiu.%%', loot: 'Revólver' });
  expect(t).toContain('## Sessão 3 — Névoa'); expect(t).toContain('10/01/1350'); expect(t).not.toContain('capitão'); expect(t).toContain('- Revólver');
});
test('combatente vem da ficha e Pokémon vem com Vida do nível', () => {
  const k = fromEntity({ id: 'x', title: 'Dunn', fields: [{ k: 'Vida', v: '40' }, { k: 'AGI', v: '3' }] });
  expect([k.hp, k.max, k.bonus]).toEqual([40, 40, 3]);
  const pika = POKE.find(p => p.nm === 'Pikachu'); expect(pokeStats(pika, 10).vida).toBe(Math.floor(2 * 35 * 10 / 100) + 20);
});
test('calendário: passa o tempo virando mês e ano', () => {
  const c = PRESETS.loen; expect(addDays(c, { y: 1349, m: 12, d: 30 }, 3)).toEqual({ y: 1350, m: 1, d: 2 });
  expect(addDays(c, { y: 1350, m: 3, d: 1 }, -1)).toEqual({ y: 1350, m: 2, d: 28 });
  expect(fmtCal(c, c.today)).toBe('28 de junho de 1349, Quinta Época');
  expect(textToMonths('Gelo:20, Sol: 40')).toEqual([['Gelo', 20], ['Sol', 40]]);
});
test('campanha pronta importa com ids novos e referências intactas', () => {
  let i = 0; const out = remapIds(lotm, lotm.projects[0].id, () => 'n' + (++i));
  expect(out.entities.length).toBeGreaterThan(80);
  const ids = new Set(out.entities.map(e => e.id));
  for (const l of out.links) { expect(ids.has(l.fromId)).toBe(true); expect(ids.has(l.toId)).toBe(true); }
  const q = out.campaigns[0].quests[0]; expect(ids.has(q.giver)).toBe(true);
  expect(out.entities.every(e => e.projectId === out.project.id)).toBe(true);
});
