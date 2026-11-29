import { test, expect } from 'vitest';
import { fromLich, toLich, markSecrets } from '../src/lich.js';
const ficha = { type: 'lich-character-backup', version: 1, character: { name: 'NPC · Velho Neil (Especialista em Rituais)', description: 'Falcão Noturno veterano, Caminho do Eremita, Sequência 9: Espreitador de Mistérios. Segredo: quer trazer a esposa de volta.', strength: 1, agility: 2, vigor: 3, intelligence: 4, skill: 0, max_health: 22, max_effort: 12, health_bar_name: 'Vida', effort_bar_name: 'Espiritualidade', default_defense: 11, disabled_attributes: ['skill'], photo_url: 'https://x/y.png' },
  custom_attributes: [{ name: 'Espírito', value: 3 }], custom_bars: [{ name: 'Sanidade', max_value: 10 }], character_items: [{ name: 'Lanterna', quantity: 1 }] };
test('ficha do LICH vira ficha do Mundário com segredos marcados', () => {
  const e = fromLich(ficha);
  expect(e.title).toBe('Velho Neil');
  expect(e.fields).toContainEqual({ k: 'Caminho', v: 'Eremita · Seq. 9 Espreitador de Mistérios' });
  expect(e.fields).toContainEqual({ k: 'INT', v: '4' });
  expect(e.fields.find(f => f.k === 'HAB')).toBeUndefined();
  expect(e.body).toContain('%%Segredo: quer trazer a esposa de volta.%%');
  expect(e.body).toContain('- Lanterna');
  expect(e.img).toBe('https://x/y.png');
});
test('e volta para o LICH', () => {
  const back = toLich(fromLich(ficha));
  expect(back.type).toBe('lich-character-backup');
  expect(back.character.intelligence).toBe(4);
  expect(back.character.max_health).toBe(22);
  expect(back.character.effort_bar_name).toBe('Espiritualidade');
  expect(back.custom_bars.map(b => b.name)).toEqual(['Sanidade']);
  expect(back.custom_attributes.map(b => b.name)).toEqual(['Espírito']);
  expect(back.character.description).not.toContain('%%');
  expect(markSecrets('Bom. Segredo: mau.')).toBe('Bom. %%Segredo: mau.%%');
});
