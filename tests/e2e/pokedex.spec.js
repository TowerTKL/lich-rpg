import { test, expect } from '@playwright/test';
import { novoContexto, banco } from './ajuda.js';

async function entrarJogador(pg, nome, pin) {
  await pg.waitForFunction(() => !document.getElementById('tmodal').hidden || !document.getElementById('whobtn').hidden);
  if (await pg.evaluate(() => document.getElementById('tmodal').hidden)) await pg.click('#whobtn');
  await pg.locator('#tlist [data-t]', { hasText: nome }).click();
  await pg.fill('#pin', pin); await pg.click('#tpin button[type=submit]');
  await expect(pg.locator('#tmodal')).toBeHidden();
}

test('Pokédex: mesa completa com Mestre e dois jogadores', async ({ browser }) => {
  test.setTimeout(180_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  // Mestre: palavra secreta e conta do Firebase
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await m.click('#fbbtn'); await m.fill('#fbe', 'mestre@teste'); await m.fill('#fbp', 'x'); await m.click('#fbform button[type=submit]');
  await expect(m.locator('#fbbtn')).toContainText('Conectado');
  // treinadores
  for (const [nome, pin] of [['Ana', '1234'], ['Bia', '5678']]) {
    await m.click('#gbtn'); await m.fill('#gnome', nome); await m.fill('#gpin', pin);
    await m.evaluate(() => document.getElementById('gadd').requestSubmit());
    await expect(m.locator('#gerr')).toContainText('Cadastrado: ' + nome);
    await m.click('#gclose');
  }
  const ids = await m.evaluate(() => Object.fromEntries([...document.querySelectorAll('#tgt option')].map(o => [o.textContent, o.value])));
  // registro: Ana tem Pikachu e Bulbasaur; Bia tem Charmander
  for (const [nome, ns] of [['Ana', ['25', '1']], ['Bia', ['4']]]) {
    await m.selectOption('#tgt', ids[nome]);
    for (const n of ns) { await m.fill('#q', n); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]'); }
  }
  // mochila e equipe da Ana
  await m.selectOption('#tgt', ids['Ana']); await m.click('.keys [data-t=trein]');
  for (let i = 0; i < 3; i++) await m.click('[data-bag="pb"][data-d="1"]');
  await m.selectOption('select[data-k="0"]', '1');
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[ids['Ana']]?.pb).toBe(3);
  // jogadores entram
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  const b = await ctx.newPage(); await b.goto('pokedex/'); await b.waitForSelector('#q'); await entrarJogador(b, 'Bia', '5678');
  // encontro ao vivo e captura
  await m.bringToFront(); await m.click('.keys [data-t=mato]'); await m.selectOption('#rt', '0'); await m.click('#rmato'); await m.click('#lvsend');
  await expect(a.locator('.liveov')).toBeVisible(); await expect(a.locator('.lvtxt')).toContainText('selvagem apareceu');
  await m.click('.keys [data-t=cap]'); await m.selectOption('#lvt', ids['Ana']); await m.fill('#lvh', '40'); await m.click('#lvthrow');
  await expect(m.locator('#lvres')).toContainText('capturado');
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[ids['Ana']]?.pb, { timeout: 15000 }).toBe(2);
  await a.click('.lvclose'); await b.click('.lvclose');
  // troca: Ana dá Pikachu e pede Charmander; Bia aceita; Mestre aprova
  await a.click('.keys [data-t=trein]'); await a.selectOption('#tg', '25'); await a.selectOption('#tt', ids['Bia']); await a.selectOption('#tw', '4'); await a.click('#tprop');
  await b.click('.keys [data-t=trein]'); await expect(b.locator('.trl')).toContainText('Pikachu'); await b.click('[data-st="aceita"]');
  await m.selectOption('#tgt', 'grupo'); await m.click('.keys [data-t=trein]'); await m.click('[data-ok]');
  await expect(m.locator('.trl')).toContainText('feita');
  // batalha ao vivo: o golpe da Ana é escolhido no aparelho dela
  await m.selectOption('#tgt', ids['Ana']); await m.click('.keys [data-t=trein]'); await m.selectOption('select[data-k="0"]', '4');
  await m.click('.keys [data-t=cap]');
  const opt = await m.locator('#bta option', { hasText: 'Ana' }).first().getAttribute('value');
  await m.selectOption('#bta', opt); await m.selectOption('#btb', 'esp'); await m.fill('#btn', 'Geodude'); await m.fill('#btl', '6'); await m.click('#btgo');
  await expect(a.locator('.batov')).toBeVisible();
  for (let i = 0; i < 6; i++) {
    const bat = (await banco(m)).pkx?.bat; if (!bat || bat.st === 'fim') break;
    if (bat.turn === 'A') { const bt = a.locator('.batov .bmoves button').first(); if (await bt.count()) await bt.click(); await a.waitForTimeout(1500); }
    else { await m.click('.batov [data-rand]'); await m.waitForTimeout(800); }
  }
  const bat = (await banco(m)).pkx.bat; expect(bat.log.length).toBeGreaterThan(2);
  await m.click('.batov [data-end]'); await expect(a.locator('.batov')).toBeHidden();
  // evolução (Charmander → Charmeleon) e apelido
  await m.click('.keys [data-t=trein]'); const ev = m.locator('[data-evo]').first(); await ev.click(); await ev.click();
  await expect(a.locator('.evoov')).toBeVisible(); await a.click('.evoov button');
  await a.click('.keys [data-t=trein]'); await a.locator('[data-nick]').first().click(); await a.fill('.nkf input', 'Faísca'); await a.click('.nkf button');
  await expect(a.locator('.xbt')).toContainText('Faísca'); await expect(a.locator('.jlist')).toContainText('evoluiu');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: mapa rola o mato no lugar escolhido', async ({ browser }) => {
  const ctx = await novoContexto(browser); const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await m.click('.keys [data-t=mapa]'); await m.click('.kmap .loc[data-m="5"]'); await m.click('#mapmato');
  await expect(m.locator('#omato')).toContainText('Mt. Moon');
});
