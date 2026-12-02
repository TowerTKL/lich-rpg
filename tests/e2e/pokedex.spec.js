import { test, expect } from '@playwright/test';
import { novoContexto, banco, noMenu, conectarMestre } from './ajuda.js';

async function entrarJogador(pg, nome, pin) {
  const pronto = await pg.waitForFunction(() => !document.getElementById('tmodal').hidden || !document.getElementById('whobtn').hidden, null, { timeout: 8000 }).then(() => true).catch(() => false);
  if (!pronto) { await pg.click('.pf-chip'); await pg.click('[data-pf="sair"]'); }   // já tem alguém neste navegador: sai e entra com outro
  else if (await pg.evaluate(() => document.getElementById('tmodal').hidden)) await noMenu(pg, '#whobtn');
  await pg.locator('#tlist [data-t]', { hasText: nome }).click();
  await pg.fill('#pin', pin); await pg.click('#tpin button[type=submit]');
  await expect(pg.locator('#tmodal')).toBeHidden();
}

async function cadastrar(m, nome, pin) {
  await m.click('#gbtn'); await expect(m.locator('#gnome')).toBeVisible();
  const existe = () => m.locator('#tgt option', { hasText: nome }).count();
  await expect.poll(async () => {
    if (!(await existe())) { await m.fill('#gnome', nome); await m.fill('#gpin', pin); await m.evaluate(() => document.getElementById('gadd').requestSubmit()); await m.waitForTimeout(1500); }
    return existe();
  }, { timeout: 25000 }).toBeGreaterThan(0);
  await m.click('#gclose');
}

test('Pokédex: mesa completa com Mestre e dois jogadores', async ({ browser }) => {
  test.setTimeout(300_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  // Mestre: palavra secreta e conta do Firebase
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  // treinadores
  for (const [nome, pin] of [['Ana', '1234'], ['Bia', '5678']]) {
    await cadastrar(m, nome, pin);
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
  await expect(m.locator('select[data-k]')).toHaveCount(0); // a equipe é do jogador
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[ids['Ana']]?.pb).toBe(3);
  // jogadores entram
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  const b = await ctx.newPage(); await b.goto('pokedex/'); await b.waitForSelector('#q'); await entrarJogador(b, 'Bia', '5678');
  // cada jogador monta a própria equipe
  await a.click('.keys [data-t=trein]'); await a.selectOption('select[data-k="0"]', '1');
  await expect.poll(async () => (await banco(m)).pkx?.eqp?.[ids['Ana']]).toEqual([1]);
  await a.locator('[data-toteam="25"]').click();
  await expect.poll(async () => (await banco(m)).pkx?.eqp?.[ids['Ana']]).toEqual([1, 25]);
  await a.locator('[data-topc="25"]').click();
  await expect.poll(async () => (await banco(m)).pkx?.eqp?.[ids['Ana']]).toEqual([1]);
  await a.click('.keys [data-t=dados]');
  // encontro ao vivo e captura
  await m.bringToFront(); await m.click('.mp-tools [data-t=mato]'); await m.selectOption('#rt', '0'); await m.click('#rmato'); await m.click('#lvsend');
  await expect(a.locator('.liveov')).toBeVisible(); await expect(a.locator('.lvtxt')).toContainText('selvagem apareceu');
  await m.click('.mp-tools [data-t=cap]'); await m.selectOption('#lvt', ids['Ana']); await m.fill('#lvh', '40'); await m.click('#lvthrow');
  // (o texto do resultado some quando a tela se redesenha; confere direto no banco)
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[ids['Ana']]?.pb, { timeout: 15000 }).toBe(2);
  await a.click('.lvclose'); await b.click('.lvclose');
  // troca: Ana dá Pikachu e pede Charmander; Bia aceita; Mestre aprova
  await a.click('.keys [data-t=trein]');
  // a tela do treinador se redesenha quando chegam dados; repete a proposta até ela chegar ao banco
  await expect.poll(async () => {
    if (!Object.keys((await banco(m)).pkx?.trade || {}).length) { await a.selectOption('#tg', '25'); await a.selectOption('#tt', ids['Bia']); await a.selectOption('#tw', '4'); await a.click('#tprop'); await a.waitForTimeout(800); }
    return Object.keys((await banco(m)).pkx?.trade || {}).length;
  }, { timeout: 20000 }).toBe(1);
  await b.click('.keys [data-t=trein]'); await expect(b.locator('.trl')).toContainText('Pikachu'); await b.click('[data-st="aceita"]');
  if (await m.locator('.liveov .lvclose').isVisible()) await m.click('.liveov .lvclose');
  await m.selectOption('#tgt', 'grupo'); await m.click('.keys [data-t=trein]'); await m.click('[data-ok]');
  await expect(m.locator('.trl')).toContainText('feita');
  // batalha em tela cheia: a Ana escolhe no aparelho dela, o Mestre controla o treinador
  await a.click('.keys [data-t=trein]'); await a.selectOption('select[data-k="0"]', '4');
  await expect.poll(async () => (await banco(m)).pkx?.eqp?.[ids['Ana']]?.[0]).toBe(4);
  await m.click('.mp-tools [data-t=cap]');
  await m.click('[data-ark="trein"]'); await m.fill('#arnm', 'Líder Brock'); await m.fill('#artm', 'Geodude 2');
  await m.click('#argo');
  await expect(a.locator('.arena')).toBeVisible(); await expect(m.locator('.arena .ar-gm')).toBeVisible();
  await expect(a.locator('.ar-hud.foe')).toContainText('Geodude');
  for (let i = 0; i < 30; i++) {
    const bat = (await banco(m)).pkx?.bat; if (!bat || bat.st === 'fim') break;
    if ((bat.need || []).length) { const t = a.locator('.ar-over .tmb:not([disabled])').first(); if (await t.count()) await t.click(); }
    else if (bat.turn === 'p0') { const f = a.locator('.cmd[data-m="fight"]'); if (await f.count()) { await f.click(); await a.locator('.mvbtn', { hasText: 'Dano' }).first().click(); } }
    else { const r = m.locator('.ar-menu [data-rand]'); if (await r.count()) await r.click(); }
    await m.waitForTimeout(1500);
  }
  const bat = (await banco(m)).pkx.bat; expect(bat.log.length).toBeGreaterThan(4); expect(bat.log.some(l => /usou/.test(l.tx))).toBe(true);
  if (bat.st !== 'fim') await m.locator('[data-stop]').click();
  await expect(a.locator('.ar-end')).toBeVisible({ timeout: 30000 });
  await m.locator('.ar-end [data-close]').click(); await expect(a.locator('.arena')).toBeHidden();
  // evolução (Charmander → Charmeleon) e apelido
  await m.selectOption('#tgt', ids['Ana']); await m.click('.keys [data-t=trein]'); const ev = m.locator('[data-evo]').first(); await ev.click(); await ev.click();
  await expect(a.locator('.evoov')).toBeVisible(); await a.click('.evoov button');
  await a.click('.keys [data-t=trein]'); await a.locator('[data-nick]').first().click(); await a.fill('.nkf input', 'Faísca'); await a.click('.nkf button');
  await expect(a.locator('.xbt').first()).toContainText('Faísca'); await expect(a.locator('.jlist')).toContainText('evoluiu');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: batalha selvagem com Mochila e Poké Bola', async ({ browser }) => {
  test.setTimeout(150_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '25'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');
  await m.click('.keys [data-t=trein]'); for (let i = 0; i < 5; i++) await m.click('[data-bag="mb"][data-d="1"]');
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[id]?.mb).toBe(5);
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await a.click('.keys [data-t=trein]'); await a.selectOption('select[data-k="0"]', '25');
  await expect.poll(async () => (await banco(m)).pkx?.eqp?.[id]).toEqual([25]);
  await m.bringToFront(); await m.click('.mp-tools [data-t=cap]');
  await m.click('[data-ark="selv"]'); await m.fill('#arn', 'Rattata'); await m.fill('#arv', '3'); await m.click('#argo');
  await expect(a.locator('.arena')).toBeVisible();
  for (let i = 0; i < 8; i++) {
    const bat = (await banco(m)).pkx?.bat; if (!bat || bat.st === 'fim') break;
    if (bat.turn === 'B') { const r = m.locator('.ar-menu [data-rand]'); if (await r.count()) await r.click(); }
    else { const b = a.locator('.cmd[data-m="bag"]'); if (await b.count()) { await b.click(); await a.click('.ar-over .bgi.i-mb'); } }
    await m.waitForTimeout(2000);
  }
  await expect.poll(async () => (await banco(m)).pkx?.bat?.end, { timeout: 20000 }).toBe('cap');
  await expect.poll(async () => (await banco(m)).pkx?.bag?.[id]?.mb).toBe(4);
  await expect.poll(async () => JSON.stringify((await banco(m)).pkx?.trainers?.[id] || '')).toContain('19');
  await expect(a.locator('.ar-end')).toContainText('Capturado', { timeout: 30000 });
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: grupo de duas jogadoras contra um BOSS', async ({ browser }) => {
  test.setTimeout(300_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  const ids = {}, pags = {};
  for (const [nome, pin, n] of [['Ana', '1234', '25'], ['Bia', '5678', '4']]) {
    await cadastrar(m, nome, pin);
    ids[nome] = await m.locator('#tgt option', { hasText: nome }).getAttribute('value'); await m.selectOption('#tgt', ids[nome]);
    await m.fill('#q', n); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');
  }
  for (const [nome, pin, n] of [['Ana', '1234', '25'], ['Bia', '5678', '4']]) {
    const p = await ctx.newPage(); await p.goto('pokedex/'); await p.waitForSelector('#q'); await entrarJogador(p, nome, pin);
    await p.click('.keys [data-t=trein]'); await p.locator(`[data-toteam="${n}"]`).click();
    await expect.poll(async () => (await banco(m)).pkx?.eqp?.[ids[nome]]).toEqual([+n]); pags[ids[nome]] = p;
  }
  await m.bringToFront(); await m.click('.mp-tools [data-t=cap]');
  await m.check(`[data-pt="${ids.Ana}"]`); await m.check(`[data-pt="${ids.Bia}"]`);
  await m.click('[data-ark="boss"]'); await m.fill('#arn', 'Mewtwo'); await m.fill('#arv', '6'); await m.selectOption('#arbx', '2'); await m.selectOption('#arba', '2');
  await m.click('#argo');
  for (const p of Object.values(pags)) { await expect(p.locator('.arena')).toBeVisible(); await expect(p.locator('.ar-hud.foe .ar-who')).toHaveText('BOSS'); await expect(p.locator('.ar-ahuds .ar-hud')).toHaveCount(2); }
  const bat0 = (await banco(m)).pkx.bat; expect(bat0.P).toHaveLength(2); expect(bat0.ord.filter(k => k === 'B')).toHaveLength(2);
  let alvo = false;
  for (let i = 0; i < 40; i++) {
    const bat = (await banco(m)).pkx?.bat; if (!bat || bat.st === 'fim') break;
    const need = bat.need || [];
    if (need.length) { const p = pags[bat.P[+need[0].slice(1)].t]; const t = p.locator('.ar-over .tmb:not([disabled])').first(); if (await t.count()) await t.click(); }
    else if (bat.turn === 'B') { const mv = m.locator('.ar-menu .mvbtn', { hasText: 'Dano' }).first(); if (await mv.count()) { await mv.click(); const tg = m.locator('[data-tg="0"]'); if (await tg.count()) { await tg.click(); alvo = true; } } }
    else { const p = pags[bat.P[+bat.turn.slice(1)].t]; const f = p.locator('.cmd[data-m="fight"]'); if (await f.count()) { await f.click(); await p.locator('.mvbtn', { hasText: 'Dano' }).first().click(); } }
    await m.waitForTimeout(1500);
  }
  const bat = (await banco(m)).pkx.bat;
  expect(alvo).toBe(true);
  expect(bat.log.some(l => l.fx && l.fx.s === 'p0' && /usou/.test(l.tx))).toBe(true);
  expect(bat.log.some(l => l.fx && l.fx.s === 'p1' && /usou/.test(l.tx))).toBe(true);
  expect(bat.log.some(l => l.fx && l.fx.s === 'B' && l.fx.d === 'p0')).toBe(true);
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: Pokémon sem Vida, pedido de Centro Pokémon e shiny capturado', async ({ browser }) => {
  test.setTimeout(200_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ricardo', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ricardo' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '1'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');
  await m.click('.keys [data-t=trein]'); await m.click('[data-bag="mb"][data-d="1"]');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ricardo', '1234');
  await a.click('.keys [data-t=trein]'); if (await a.locator('[data-toteam="1"]').count()) await a.locator('[data-toteam="1"]').click();
  await expect(a.locator('.myteam .mt-m')).toHaveCount(1);
  // o Bulbasaur perde toda a Vida (o Mestre ajusta), e o jogador vê na hora
  await m.evaluate(id => fetch('https://pokedex-lich-default-rtdb.firebaseio.com/pkx/hp/' + id + '/1.json?auth=TOK', { method: 'PUT', body: '0' }), id);
  await expect(a.locator('.myteam .mt-m.ko')).toContainText('Sem Vida');
  await expect(a.locator('.myteam .mt-warn')).toContainText('sem Vida');
  await a.click('.mt-ask'); await expect(a.locator('.mt-ok')).toBeVisible();
  await expect(m.locator('.cen-req')).toContainText('Ricardo');
  await m.click('.cen-req [data-cure]');
  await expect(a.locator('.cen-ov')).toBeVisible(); await expect(a.locator('.cen-tx')).toContainText('Vida cheia', { timeout: 15000 });
  await expect(a.locator('.myteam .mt-m.ko')).toHaveCount(0);
  await a.click('.cen-close');
  // Pikachu shiny selvagem capturado com Master Ball
  await m.click('.mp-tools [data-t=cap]'); await m.click('[data-ark="selv"]'); await m.fill('#arn', 'Pikachu'); await m.fill('#arv', '5'); await m.check('#arsh'); await m.click('#argo');
  await expect(a.locator('.ar-hud.foe')).toContainText('✦');
  for (let i = 0; i < 6; i++) {
    const bat = (await banco(m)).pkx?.bat; if (!bat || bat.st === 'fim') break;
    if (bat.turn === 'B') { const r = m.locator('.ar-menu [data-rand]'); if (await r.count()) await r.click(); }
    else { const b = a.locator('.cmd[data-m="bag"]'); if (await b.count()) { await b.click(); await a.click('.ar-over .bgi.i-mb'); } }
    await m.waitForTimeout(2000);
  }
  await expect.poll(async () => (await banco(m)).pkx?.trainers?.[id]?.sh?.[25] || (await banco(m)).pkx?.trainers?.[id]?.sh?.['25'], { timeout: 20000 }).toBe(1);
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: o Mestre leva o grupo para outro lugar e o jogador vê a viagem', async ({ browser }) => {
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await m.bringToFront(); await m.click('.keys [data-t=mapa]');
  await m.selectOption('#locto', 'Mt. Moon'); await m.selectOption('#locby', 'bike'); await m.fill('#locnote', 'Um eco estranho vem da caverna.'); await m.click('#locgo');
  await expect(a.locator('.loc-ov')).toBeVisible();
  await expect(a.locator('.loc-sign b')).toHaveText('Mt. Moon');
  await expect(a.locator('.loc-note')).toContainText('eco estranho');
  await expect(a.locator('.locchip')).toContainText('Mt. Moon');
  await expect(a.locator('.screen .scr-reg')).toContainText('Kanto');
  if (await a.locator('.loc-ov').isVisible()) await a.locator('.loc-ov').click().catch(() => { }); await expect(a.locator('.loc-ov')).toBeHidden({ timeout: 15000 }); await a.click('.keys [data-t=mapa]');
  await expect(a.locator('.kmap .khere')).toBeVisible();
  await m.click('.mp-tools [data-t=cap]'); await expect(m.locator('#arter')).toHaveValue('caverna');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: tela de entrada, foto no canto com menu, equipe ao lado e tutorial', async ({ browser }) => {
  const ctx = await novoContexto(browser, { comIntro: true });
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await expect(m.locator('.pb-idle')).toBeVisible(); await m.click('.pb-idle'); await expect(m.locator('.pb-idle')).toBeHidden();
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await expect(m.locator('.tut')).toBeVisible(); await expect(m.locator('.tut')).toContainText('Mestre');
  await m.click('.tut-skip'); await expect(m.locator('.tut')).toBeHidden();
  await expect(m.locator('.pf-nm')).toHaveText('Mestre');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/');
  await expect(a.locator('#tmodal.pf-login')).toBeVisible(); await expect(a.locator('.pf-ball')).toBeVisible();
  await a.locator('#tlist [data-t]', { hasText: 'Ana' }).click(); await a.fill('#pin', '1234'); await a.click('#tpin button[type=submit]');
  await expect(a.locator('.tut')).toContainText('Jogador'); await a.click('.tut-skip');
  await expect(a.locator('.pf-nm')).toHaveText('Ana');
  await a.click('.pf-chip'); await expect(a.locator('.pf-menu')).toBeVisible(); await a.click('[data-pf="perfil"]');
  await a.setInputFiles('.pf-box input[type=file]', { name: 'eu.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==', 'base64') });
  await expect(a.locator('.pf-chip img.pf-av')).toBeVisible();
  await a.click('.pf-close'); await a.click('.pf-chip'); await a.click('[data-pf="sair"]');
  await expect(a.locator('#tmodal')).toBeVisible();
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: música do lugar para todos e o Mestre escolhe a faixa', async ({ browser }) => {
  test.setTimeout(180000);
  const ctx = await novoContexto(browser, { comMusica: true });
  await ctx.route(/youtube\.com|ytimg|googlevideo/, r => r.abort());   // sem internet de verdade: confere só a escolha da faixa
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await m.bringToFront(); await m.click('.keys [data-t=mapa]');
  await m.selectOption('#locto', 'Lavender'); await m.click('#locgo');
  await a.locator('.loc-ov').click().catch(() => { });
  await expect(a.locator('.musbtn')).toBeHidden();   // o jogador não escolhe música: só liga/desliga e volume
  const cfg = async () => { if (await a.locator('.pf-box').isVisible()) await a.click('.pf-close'); await a.click('.pf-chip'); await a.click('[data-pf="config"]'); };
  await cfg(); await expect(a.locator('.pf-now')).toContainText('Lavender Town'); await a.screenshot({ path: 'test-results/janela-config-jogador.png' });
  await noMenu(m, '.musbtn'); await m.screenshot({ path: 'test-results/janela-musica-mestre.png' });
  await m.selectOption('[data-forc]', 'centro');
  await expect.poll(async () => { await cfg(); return a.locator('.pf-now').textContent(); }, { timeout: 15000 }).toContain('Centro Pokémon');
  await m.selectOption('[data-forc]', '');
  await expect.poll(async () => { await cfg(); return a.locator('.pf-now').textContent(); }, { timeout: 15000 }).toContain('Lavender Town');
  await expect(a.locator('[data-c=mvol]')).toBeVisible(); await expect(a.locator('[data-c=svol]')).toBeVisible();
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: primeiro acesso do jogador, o Professor e a escolha do inicial', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser, { comInicial: true });
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  const fala = a.locator('.ini-say');
  await expect(a.locator('.ini-ov:not(.lab-ov)')).toBeVisible({ timeout: 15000 });
  await expect(fala).toContainText('Bem-vindo', { timeout: 10000 });
  for (let i = 0; i < 4; i++) { await expect(a.locator('.ini-more')).toBeVisible(); await fala.click(); }
  await expect(a.locator('.ini-ov.pick')).toBeVisible();
  await a.click('.ini-ball[data-n="4"]');
  await expect(fala).toContainText('CHARMANDER'); await a.click('.ini-opts button[data-i="1"]');   // quer ver os outros
  await a.click('.ini-ball[data-n="7"]'); await expect(fala).toContainText('SQUIRTLE'); await a.click('.ini-opts button[data-i="0"]');
  await expect(fala).toContainText('recebeu SQUIRTLE');
  for (let i = 0; i < 10; i++) { if (!(await a.locator('.ini-ov:not(.lab-ov)').isVisible())) break; await a.locator('.ini-more').waitFor({ state: 'visible', timeout: 6000 }).catch(() => { }); await fala.click({ timeout: 2000 }).catch(() => { }); }
  await expect(a.locator('.ini-ov:not(.lab-ov)')).toBeHidden({ timeout: 10000 });
  await expect(a.locator('.myteam')).toContainText('Squirtle', { timeout: 15000 });   // o aparelho do Mestre registrou e pôs na equipe
  await a.reload(); await a.waitForSelector('#q'); await a.waitForTimeout(5000);
  await expect(a.locator('.ini-ov:not(.lab-ov)')).toBeHidden();   // não repete
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: estoque com repetidos, Laboratório, altar e essência', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '16'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');   // Ana tem um Pidgey
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await a.click('.keys [data-t=trein]');
  await expect(a.locator('.est-res')).toContainText('1/20', { timeout: 15000 });   // resumo na aba Treinador
  await a.click('[data-goest]');   // o botão leva à aba Estoque
  await expect(a.locator('.keys [data-t=est]')).toHaveAttribute('aria-selected', 'true');
  await expect(a.locator('.est .es-c')).toHaveCount(1, { timeout: 15000 });   // o aparelho do Mestre criou o exemplar
  await expect(a.locator('.est .th small')).toHaveText('1/20');
  // mais dois Pidgey capturados (gravados direto no banco de teste)
  await a.evaluate(t => { const s = JSON.parse(localStorage.__fbmock); s.pkx.est[t].x1 = { n: 16, lv: 9, at: 'eu', ativo: 0, ts: 1 }; s.pkx.est[t].x2 = { n: 16, lv: 12, at: 'eu', ativo: 0, ts: 2 }; localStorage.__fbmock = JSON.stringify(s); }, id);
  await a.reload(); await a.waitForSelector('#q'); await a.click('.keys [data-t=est]');
  await expect(a.locator('.est .es-c')).toHaveCount(3, { timeout: 15000 });
  await expect(a.locator('.mybag')).toContainText('3/20');
  await a.locator('.es-c', { hasText: 'Nv 12' }).locator('[data-ea]').click();   // usar o de nível 12
  await expect(a.locator('.es-c.on')).toContainText('Nv 12', { timeout: 15000 });
  await expect(a.locator('.es-altar')).toHaveCount(0);   // Laboratório fechado: sem Professor nem altar
  // o Mestre abre o Laboratório (evento): o jogador vê a cena do Professor e vai ao estoque
  await m.bringToFront(); await m.click('.keys [data-t=est]'); await m.click('[data-lab="1"]');
  await expect(m.locator('.lab-ctl')).toContainText('aberto');
  await a.bringToFront(); await expect(a.locator('.lab-ov')).toBeVisible({ timeout: 15000 });
  await a.click('.lab-ov [data-l=est]');
  await expect(a.locator('.es-altar')).toBeVisible({ timeout: 15000 });
  for (const lv of ['Nv 5', 'Nv 9']) await a.locator('.es-c', { hasText: lv }).locator('[data-es]').check();
  await expect(a.locator('.es-altar')).toContainText('2 Pidgey');
  await a.click('[data-sac]'); await expect(a.locator('.alt-ov')).toBeVisible(); await a.click('.alt-yes');
  await expect(a.locator('.alt-tx')).toContainText('Essência de Pidgey, nível 14', { timeout: 20000 });
  await a.click('.alt-act button');
  await expect(a.locator('.es-e')).toContainText('nível 14');
  await expect(a.locator('.est .es-c')).toHaveCount(1);
  await a.click('[data-eu]');
  await expect(a.locator('.es-c.on')).toContainText('Nv 13', { timeout: 15000 });   // 14 → 12% → 1 nível
  await expect(a.locator('.es-e')).toHaveCount(0);
  // o Mestre fecha o Laboratório: o altar some
  await m.bringToFront(); await m.click('[data-lab="0"]');
  await a.bringToFront(); await expect(a.locator('.es-altar')).toHaveCount(0, { timeout: 15000 });
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: estoque cheio, captura repetida, Centro cura os guardados e Mato no lugar do grupo', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '16'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');   // Ana tem um Pidgey
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await a.click('.keys [data-t=est]');
  await expect(a.locator('.est .es-c')).toHaveCount(1, { timeout: 15000 });
  // 18 Rattata guardados com ela (um machucado): 19 de 20
  await a.evaluate(t => { const s = JSON.parse(localStorage.__fbmock); for (let i = 0; i < 18; i++) s.pkx.est[t]['r' + i] = { n: 19, lv: 3 + i, at: 'eu', ativo: 0, ts: i, ...(i === 0 ? { hp: 2 } : {}) }; localStorage.__fbmock = JSON.stringify(s); }, id);
  await a.reload(); await a.waitForSelector('#q'); await a.click('.keys [data-t=est]');
  await expect(a.locator('.est .th small')).toHaveText('19/20', { timeout: 15000 });
  // captura repetida de Pidgey (shiny): entra no estoque e NÃO troca o Pidgey que ela usa
  const capturar = (n, sh) => a.evaluate(([t, n, sh]) => { const s = JSON.parse(localStorage.__fbmock); s.pkx.bcmd = s.pkx.bcmd || {}; s.pkx.bcmd[t] = { k: 'inicial', n, mv: -1, ts: Date.now() }; localStorage.__fbmock = JSON.stringify(s); }, [id, n, sh]);
  await capturar(16);
  await expect(a.locator('.est .th small')).toHaveText('20/20', { timeout: 15000 });
  await expect(a.locator('.es-c.on')).toContainText('Pidgey');
  expect(Object.values((await banco(m)).pkx.est[id]).filter(x => x.n === 16).length).toBe(2);
  // espécie nova com 20 levados: vai para o Professor
  await capturar(25);
  await expect.poll(async () => Object.values((await banco(m)).pkx.est[id] || {}).find(x => x.n === 25)?.at, { timeout: 15000 }).toBe('prof');
  await expect(a.locator('.est .th small')).toHaveText('20/20');
  await expect(a.locator('.est')).toContainText('1 Pokémon com o Professor');
  // essência de uma espécie que ela não tem: não dá para usar
  await a.evaluate(t => { const s = JSON.parse(localStorage.__fbmock); s.pkx.ess = { [t]: { e1: { n: 1, lv: 20, ts: 1 } } }; localStorage.__fbmock = JSON.stringify(s); }, id);
  await a.reload(); await a.waitForSelector('#q'); await a.click('.keys [data-t=est]');
  await expect(a.locator('.es-e')).toContainText('Nenhum Pokémon da mesma espécie', { timeout: 15000 });
  await expect(a.locator('[data-eu]')).toHaveCount(0);
  // com o Laboratório fechado não há Professor nem altar
  await expect(a.locator('.es-altar')).toHaveCount(0); await expect(a.locator('[data-ep]')).toHaveCount(0);
  // Centro Pokémon cura também os guardados
  await m.bringToFront(); await m.selectOption('#tgt', id); await m.click('.keys [data-t=trein]'); await m.click('[data-centro]');
  await expect.poll(async () => (await banco(m)).pkx.est[id].r0.hp, { timeout: 15000 }).toBeUndefined();
  // Mato: o Local fica travado no lugar do grupo
  await m.click('.keys [data-t=mapa]'); await m.selectOption('#locto', 'Rota 1'); await m.click('#locgo');
  await m.click('.mp-tools [data-t=mato]');
  await expect(m.locator('#rt')).toBeDisabled(); await expect(m.locator('.mato-loc')).toContainText('Onde o grupo está');
  await m.click('.keys [data-t=mapa]'); await m.selectOption('#locto', 'Pallet'); await m.click('#locgo');
  await m.click('.mp-tools [data-t=mato]'); await expect(m.locator('#rt')).toBeEnabled(); await expect(m.locator('.mato-loc')).toContainText('não tem mato');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: XP do Mestre, nível novo para o jogador e evolução', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '16'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');   // Ana tem um Pidgey (nível 5)
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await a.click('.keys [data-t=trein]');
  await expect(a.locator('.xptx').first()).toContainText('XP 0/50', { timeout: 15000 });
  await expect(a.locator('[data-xp]')).toHaveCount(0);   // só o Mestre dá XP
  await m.bringToFront(); await m.click('.keys [data-t=trein]');
  await m.locator('li', { hasText: 'Pidgey' }).locator('[data-xp]').click();
  await m.fill('.xp-form input', '1430'); await m.click('.xp-form button');
  await expect(m.locator('.evo-av')).toContainText('Pidgeotto', { timeout: 15000 });   // chegou ao 18: o Mestre decide
  await expect(m.locator('li', { hasText: 'Pidgey' }).locator('small').first()).toContainText('Nv 18');
  await a.bringToFront(); await expect(a.locator('.lvup-ov')).toContainText('nível 18', { timeout: 15000 });
  await expect(a.locator('.lvup-ov')).toContainText('pode evoluir');
  await m.bringToFront(); await m.click('.evo-av [data-ok]');
  await expect(m.locator('.evoov')).toBeVisible({ timeout: 15000 });
  await a.bringToFront(); await expect(a.locator('.evoov')).toContainText('Pidgeotto', { timeout: 15000 });
  await a.click('.evoov button'); await a.click('.keys [data-t=trein]'); await a.waitForTimeout(3000); await expect(a.locator('#out .plist li', { hasText: 'Pidgeotto' })).toContainText('Nv 18', { timeout: 15000 });
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: missões, nível de treinador e prêmio na mochila', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '16'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');   // primeira captura
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await a.click('.keys [data-t=trein]');
  await expect(a.locator('.mi-facil li.ok')).toContainText('primeiro Pokémon', { timeout: 20000 });   // missão automática
  await expect(a.locator('.mi .note').first()).toContainText('XP de treinador 50/100');
  await expect(a.locator('.mi-new')).toHaveCount(0);   // só o Mestre cria missões
  // o Mestre cria uma missão e marca como feita
  await m.bringToFront(); await m.click('.keys [data-t=trein]');
  await m.fill('.mi-new input:first-child', 'Expulsar a Equipe Rocket do Mt. Moon'); await m.locator('.mi-new input[type=number]').fill('150'); await m.click('.mi-new button');
  await m.locator('li', { hasText: 'Expulsar a Equipe Rocket' }).locator('[data-mok]').click();
  // 50 + 150 = 200: nível 2, prêmio de 5 Pokébolas e 2 Poções
  await a.bringToFront(); await expect(a.locator('.tlv-ov')).toContainText('Nível 2 de treinador', { timeout: 20000 });
  await expect(a.locator('.tlv-ov')).toContainText('Pokébola'); await a.click('.tlv-ov button');
  await expect(a.locator('.pf-lv')).toHaveText('Nv. 2', { timeout: 15000 });
  await expect(a.locator('.mybag')).toContainText('Pokébola', { timeout: 15000 });
  await expect.poll(async () => (await banco(m)).pkx.bag[id].pb, { timeout: 15000 }).toBe(5);
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: treinadores salvos na preparação da batalha', async ({ browser }) => {
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  await m.click('.mp-tools [data-t=cap]'); await m.click('[data-ark="trein"]');
  await m.selectOption('#arnpc', { label: 'Líder Brock (Pewter)' });
  await expect(m.locator('#arnm')).toHaveValue('Líder Brock (Pewter)');
  await expect(m.locator('#artm')).toHaveValue('Geodude 12, Onix 14');
  await expect(m.locator('.as-prev .as-tteam img')).toHaveCount(2);
  await m.fill('#arnm', 'Caçador do Mt. Moon'); await m.fill('#artm', 'Zubat 10, Geodude 11');
  await m.click('#arsave');
  await expect.poll(async () => Object.values((await banco(m)).pkx.npcs || {}).map(x => x.nm)).toContain('Caçador do Mt. Moon');
  await m.reload(); await m.waitForSelector('#q'); await conectarMestre(m);
  await m.click('.mp-tools [data-t=cap]'); await m.click('[data-ark="trein"]');
  await m.selectOption('#arnpc', { label: 'Caçador do Mt. Moon' });
  await expect(m.locator('#artm')).toHaveValue('Zubat 10, Geodude 11');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: o Mestre edita a tabela do Mato de um lugar', async ({ browser }) => {
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await m.click('.mp-tools [data-t=mato]'); await m.selectOption('#rt', '0');
  await m.click('.mt-tab summary'); await expect(m.locator('.mt-tab table')).toContainText('Pidgey');
  await m.click('[data-mted]');
  for (let k = 0; k < 5; k++) await m.fill(`[data-mts="${k}"]`, 'Pikachu');
  await m.fill('[data-mtlo]', '7'); await m.fill('[data-mthi]', '7'); await m.click('.mt-form button[type=submit]');
  await expect(m.locator('.mt-tab summary')).toContainText('sua versão');
  await expect.poll(async () => ((await banco(m)).pkx.mato || {})[0]?.nv).toBe('7–7');
  await m.click('#rmato'); await expect(m.locator('#omato')).toContainText('Pikachu'); await expect(m.locator('#omato')).toContainText('Nível 7');
  await m.click('[data-mtrs]'); await expect(m.locator('.mt-tab table')).toContainText('Pidgey');
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: visão do grupo para o Mestre', async ({ browser }) => {
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value');
  await expect(m.locator('.mgrupo')).toContainText('Ana', { timeout: 15000 });
  await expect(m.locator('.mgrupo')).toContainText('sem equipe');
  await m.click(`.mgrupo [data-mg="${id}"]`);
  await expect(m.locator('#tgt')).toHaveValue(id);
  await expect(m.locator('.keys [data-t=trein]')).toHaveAttribute('aria-selected', 'true');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await expect(a.locator('.mgrupo')).toBeHidden();   // o jogador não vê o grupo
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: Poké Mart, Poção fora da batalha, ginásio e insígnia', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m);
  await cadastrar(m, 'Ana', '1234');
  const id = await m.locator('#tgt option', { hasText: 'Ana' }).getAttribute('value'); await m.selectOption('#tgt', id);
  await m.fill('#q', '25'); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q');
  // Ana tem ₽ 1000, uma Poção e o Pikachu machucado na equipe (gravado direto no banco de teste)
  await a.evaluate(t => { const s = JSON.parse(localStorage.__fbmock); s.pkx.bag = { ...(s.pkx.bag || {}), [t]: { money: 1000, pot: 1 } }; s.pkx.eqp = { ...(s.pkx.eqp || {}), [t]: [25] }; s.pkx.hp = { ...(s.pkx.hp || {}), [t]: { 25: 3 } }; localStorage.__fbmock = JSON.stringify(s); }, id);
  await entrarJogador(a, 'Ana', '1234');
  // Poção fora da batalha
  await a.click('.keys [data-t=trein]');
  await a.locator('.plist li', { hasText: 'Pikachu' }).locator('[data-item="pot"]').click();
  await expect.poll(async () => ((await banco(m)).pkx.hp || {})[id]?.[25] ?? 'cheia', { timeout: 15000 }).toBe('cheia');   /* +20 enche a Vida do Pikachu nível 5 */
  await expect.poll(async () => (await banco(m)).pkx.bag[id].pot, { timeout: 15000 }).toBe(0);
  // Poké Mart
  await m.bringToFront(); await m.click('.mpanel [data-ev="loja"]');
  await a.bringToFront(); await expect(a.locator('.ev-box.mart')).toBeVisible({ timeout: 15000 });
  await a.click('.mart-l [data-q="pb"][data-d="1"]'); await a.click('.mart-l [data-q="pb"][data-d="1"]');
  await expect(a.locator('.mart-t')).toContainText('₽ 400');
  await a.click('[data-buy]');
  await expect.poll(async () => (await banco(m)).pkx.bag[id], { timeout: 15000 }).toMatchObject({ pb: 2, money: 600 });
  // ginásio de Pewter: cena, preparação com o Brock e insígnia
  await m.bringToFront(); await m.selectOption('#mpgin', '0'); await m.click('.mpanel [data-ev="gin"]');
  await a.bringToFront(); await expect(a.locator('.ev-box.gin')).toContainText('Brock', { timeout: 15000 }); await a.click('.ev-box.gin [data-x]');
  await m.bringToFront(); await m.click('.mpanel [data-ev="ginbat"]');
  await expect(m.locator('#artm')).toHaveValue('Geodude 12, Onix 14');
  await m.selectOption('#tgt', id); await m.click('.mpanel [data-ev="insig"]'); await m.click('.mpanel [data-ev="insig"]');
  await a.bringToFront(); await expect(a.locator('.ev-box.ins')).toContainText('Insígnia Rocha', { timeout: 15000 });
  await expect.poll(async () => (await banco(m)).pkx.trainers[id].ins, { timeout: 15000 }).toBe(1);
  expect(ctx.erros).toEqual([]);
});

test('Pokédex: mapa rola o mato no lugar escolhido', async ({ browser }) => {
  const ctx = await novoContexto(browser); const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await m.click('.keys [data-t=mapa]'); await m.click('.kmap .loc[data-m="5"]'); await m.click('#mapmato');
  await expect(m.locator('#omato')).toContainText('Mt. Moon');
});
