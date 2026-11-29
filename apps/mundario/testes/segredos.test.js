import { test, expect } from 'vitest';
import { md, stripSecrets } from '../src/markdown.js';
test('segredo some para os jogadores e aparece marcado para o Mestre', () => {
  const t = 'Olá **mundo** e %%segredo%% fim\n- item %%x%%\n%%\nlinha toda secreta\n%%\nfim';
  const m = md(t);
  expect(m).toContain('<span class="secret" title="só o Mestre vê">segredo</span>');
  expect(m).toContain('linha toda secreta');
  const p = md(t, { player: true });
  expect(p).not.toContain('segredo');
  expect(p).not.toContain('secreta');
  expect(p).toContain('<b>mundo</b>');
  expect(stripSecrets('a %%b')).toBe('a ');
});
