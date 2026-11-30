// Contraste das fontes (WCAG AA) nas telas principais. Texto sobre imagem não é medido pelo axe;
// esses casos ficam no roteiro manual (docs/testes-manuais.md).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { novoContexto } from './ajuda.js';

const ruins = async (p) => {
  const r = await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze();
  return r.violations.flatMap(v => v.nodes.map(n => `${n.target.join(' ')} (${n.any[0]?.data?.fgColor} em ${n.any[0]?.data?.bgColor} = ${n.any[0]?.data?.contrastRatio})`));
};

test('contraste: Pokédex do Mestre em todas as abas', async ({ browser }) => {
  const ctx = await novoContexto(browser); const m = await ctx.newPage();
  await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  const erros = [];
  for (const t of ['dados', 'golpes', 'fraq', 'evo', 'hab', 'lista', 'mato', 'cap', 'duelo', 'tipos', 'mapa', 'trein']) {
    const k = m.locator(`.keys [data-t=${t}]`); if (!(await k.count())) continue;
    await k.click(); await m.waitForTimeout(250); erros.push(...(await ruins(m)).map(x => t + ': ' + x));
  }
  expect(erros).toEqual([]);
});

test('contraste: Mundário nos temas escuro e claro', async ({ browser }) => {
  const ctx = await novoContexto(browser); const u = await ctx.newPage();
  await u.goto('mundario/'); await u.waitForSelector('#nav');
  await u.evaluate(() => document.getElementById('modalbg').classList.remove('open'));
  await u.click('#ov_lc'); await u.click('#modal [data-lcopen="lotm"]'); await u.waitForTimeout(800);
  const erros = [];
  for (const tema of ['escuro', 'claro']) {
    if (tema === 'claro') await u.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    for (const v of ['overview', 'camp', 'type:character', 'type:location', 'timeline', 'relations']) { await u.click(`[data-view="${v}"]`); await u.waitForTimeout(200); erros.push(...(await ruins(u)).map(x => `${tema} ${v}: ${x}`)); }
    await u.click('[data-view="type:location"]'); await u.locator('#list .litem').first().click(); await u.waitForTimeout(300); erros.push(...(await ruins(u)).map(x => `${tema} ficha: ${x}`));
  }
  expect(erros).toEqual([]);
});

test('contraste: Grimório e página inicial', async ({ browser }) => {
  const ctx = await novoContexto(browser); const g = await ctx.newPage();
  const erros = [];
  await g.goto('./'); erros.push(...(await ruins(g)).map(x => 'site: ' + x));
  await g.goto('grimorio/'); await g.waitForTimeout(800);
  for (const h of ['caminhos', 'tabelas']) { await g.evaluate(h => { location.hash = '#' + h; }, h); await g.waitForTimeout(500); erros.push(...(await ruins(g)).map(x => h + ': ' + x)); }
  await g.goto('grimorio/mesa.html'); await g.waitForTimeout(600); erros.push(...(await ruins(g)).map(x => 'mesa: ' + x));
  expect(erros).toEqual([]);
});
