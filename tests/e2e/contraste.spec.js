// Contraste das fontes (WCAG AA) nas telas principais. Texto sobre imagem não é medido pelo axe;
// esses casos ficam no roteiro manual (docs/testes-manuais.md).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { novoContexto, noMenu } from './ajuda.js';

const ruins = async (p) => {
  const r = await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze();
  return r.violations.flatMap(v => v.nodes.map(n => `${n.target.join(' ')} (${n.any[0]?.data?.fgColor} em ${n.any[0]?.data?.bgColor} = ${n.any[0]?.data?.contrastRatio})`));
};

for (const esquema of ['light', 'dark']) test(`contraste: Pokédex do Mestre em todas as abas (sistema ${esquema === 'dark' ? 'escuro' : 'claro'})`, async ({ browser }) => {
  const ctx = await novoContexto(browser, { colorScheme: esquema }); const m = await ctx.newPage();
  await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  const erros = [];
  for (const t of ['dados', 'golpes', 'fraq', 'evo', 'hab', 'lista', 'mato', 'cap', 'duelo', 'tipos', 'mapa', 'trein']) {
    const k = m.locator(`.keys [data-t=${t}]`); if (!(await k.count())) continue;
    await k.click(); await m.waitForTimeout(250); erros.push(...(await ruins(m)).map(x => t + ': ' + x));
  }
  expect(erros).toEqual([]);
});

for (const esquema of ['light', 'dark']) test(`contraste: tela de batalha, Mestre e jogador (sistema ${esquema === 'dark' ? 'escuro' : 'claro'})`, async ({ browser }) => {
  const ctx = await novoContexto(browser, { colorScheme: esquema });
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await noMenu(m, '#fbbtn'); await m.fill('#fbe', 'mestre@teste'); await m.fill('#fbp', 'x'); await m.click('#fbform button[type=submit]');
  await expect(m.locator('#fbbtn')).toContainText('Conectado');
  await m.click('#gbtn'); await m.fill('#gnome', 'Ana'); await m.fill('#gpin', '1234'); await m.evaluate(() => document.getElementById('gadd').requestSubmit());
  await expect(m.locator('#tgt option', { hasText: 'Ana' })).toHaveCount(1); await m.click('#gclose');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '25'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');
  await m.click('.keys [data-t=trein]'); await m.click('[data-bag="pot"][data-d="1"]');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q');
  const pronto = await a.waitForFunction(() => !document.getElementById('tmodal').hidden || !document.getElementById('whobtn').hidden, null, { timeout: 8000 }).then(() => true).catch(() => false);
  if (!pronto) { await a.click('.pf-chip'); await a.click('[data-pf="sair"]'); }
  else if (await a.evaluate(() => document.getElementById('tmodal').hidden)) await noMenu(a, '#whobtn');
  await a.locator('#tlist [data-t]', { hasText: 'Ana' }).click(); await a.fill('#pin', '1234'); await a.click('#tpin button[type=submit]');
  await a.click('.keys [data-t=trein]'); await a.waitForTimeout(600); if (await a.locator('[data-toteam="25"]').count()) await a.locator('[data-toteam="25"]').click();
  await expect.poll(async () => (await a.evaluate(() => JSON.parse(localStorage.__fbmock).pkx.eqp || {}))[id]).toEqual([25]);
  await m.bringToFront(); await m.click('.keys [data-t=cap]'); await m.selectOption('#ark', 'selv'); await m.fill('#arn', 'Rattata'); await m.fill('#arv', '3'); await m.click('#argo');
  await expect(m.locator('.arena')).toBeVisible(); await m.waitForTimeout(6000);
  const erros = [];
  const t = await m.evaluate(() => JSON.parse(localStorage.__fbmock).pkx.bat.turn);
  if (t === 'B') { erros.push(...(await ruins(m)).map(x => 'mestre golpes: ' + x)); await m.locator('.ar-menu .mvbtn').first().click(); await m.waitForTimeout(4500); }
  erros.push(...(await ruins(m)).map(x => 'mestre: ' + x));
  erros.push(...(await ruins(a)).map(x => 'jogador: ' + x));
  await a.click('.cmd[data-m="fight"]'); erros.push(...(await ruins(a)).map(x => 'jogador golpes: ' + x));
  await a.click('.ar-menu .ar-back'); await a.click('.cmd[data-m="bag"]'); erros.push(...(await ruins(a)).map(x => 'jogador mochila: ' + x));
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
