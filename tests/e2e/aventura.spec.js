import { test, expect } from '@playwright/test';
import { novoContexto, banco, noMenu, conectarMestre } from './ajuda.js';

async function entrarJogador(pg, nome, pin) {
  const pronto = await pg.waitForFunction(() => !document.getElementById('tmodal').hidden || !document.getElementById('whobtn').hidden, null, { timeout: 8000 }).then(() => true).catch(() => false);
  if (!pronto) { await pg.click('.pf-chip'); await pg.click('[data-pf="sair"]'); }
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
  return m.locator('#tgt option', { hasText: nome }).getAttribute('value');
}
async function mestre(ctx) {
  const m = await ctx.newPage(); await m.goto('pokedex/'); await m.waitForSelector('#q');
  await m.fill('#q', 'PokeDexMestre'); await m.press('#q', 'Enter');
  await conectarMestre(m); return m;
}
async function capturar(m, id, ns) { await m.selectOption('#tgt', id); for (const n of ns) { await m.fill('#q', String(n)); await m.press('#q', 'Enter'); await m.click('#reg [data-s="2"]'); } }
const fechar = async pg => { await pg.waitForTimeout(600); for (const o of ['.tlv-ov:not([hidden]) button', '.cq-ov:not([hidden]) button', '.ev-ov:not([hidden]) [data-x]']) while (await pg.locator(o).count()) await pg.locator(o).first().click(); };
const mexe = (pg, f, arg) => pg.evaluate(([src, a]) => { const s = JSON.parse(localStorage.__fbmock); new Function('s', 'a', src)(s, a); localStorage.__fbmock = JSON.stringify(s); }, [f, arg]);

test('Aventura: céu no Mato, MOs travando a viagem e mapa da jornada', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await mestre(ctx);
  const id = await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  // noite e chuva
  await m.bringToFront();
  await m.selectOption('.mpanel [data-ceu="h"]', 'noite'); await m.selectOption('.mpanel [data-ceu="c"]', 'chuva');
  await expect.poll(async () => (await banco(m)).pkx.ceu, { timeout: 15000 }).toMatchObject({ h: 'noite', c: 'chuva' });
  await expect(a.locator('body')).toHaveAttribute('data-hora', 'noite', { timeout: 15000 });
  // no mato, às vezes aparece quem é da noite ou da chuva (com a frase explicando)
  await m.click('.mp-tools [data-t=mato]');
  let viu = false; for (let i = 0; i < 40 && !viu; i++) { await m.click('#rmato'); viu = await m.locator('.mato-ceu').count() > 0; }
  expect(viu).toBe(true);
  // MOs: as Ilhas Seafoam pedem Surf e Força; o primeiro toque avisa, o segundo vai mesmo assim
  await m.click('.keys [data-t=mapa]');
  await m.selectOption('#locto', 'Pallet'); await m.click('#locgo');
  await expect.poll(async () => (await banco(m)).pkx.loc?.nm, { timeout: 15000 }).toBe('Pallet');
  await m.selectOption('#locto', 'Ilhas Seafoam'); await m.click('#locgo');
  await expect(m.locator('#toast')).toContainText('Surf', { timeout: 5000 });
  expect((await banco(m)).pkx.loc.nm).toBe('Pallet');
  await m.waitForTimeout(400); await m.click('#locgo');
  await expect.poll(async () => (await banco(m)).pkx.loc?.nm, { timeout: 15000 }).toBe('Ilhas Seafoam');
  // jornada: os dois lugares ficaram marcados e o resto do mapa fica apagado
  await expect.poll(async () => Object.keys((await banco(m)).pkx.vis || {}).sort(), { timeout: 15000 }).toEqual(['Ilhas Seafoam', 'Pallet']);
  await expect.poll(async () => (await banco(m)).pkx.rota, { timeout: 15000 }).toEqual(['Pallet', 'Ilhas Seafoam']);
  await a.bringToFront(); await a.click('.keys [data-t=mapa]');
  await expect(a.locator('.kmap.jornada')).toBeVisible({ timeout: 15000 });
  await expect(a.locator('.kmap .kc[title="Pallet"]')).not.toHaveClass(/nv/);
  await expect(a.locator('.kmap .kc[title="Pewter"]')).toHaveClass(/nv/);
  await expect(a.locator('.kj-rota polyline')).toHaveCount(1);
  // MO ganha: aparece na aba Treinador do jogador
  await m.bringToFront(); await m.click('.mpanel [data-mo="surf"]');
  await expect.poll(async () => (await banco(m)).pkx.mos, { timeout: 15000 }).toEqual({ surf: 1 });
  await a.bringToFront(); await a.click('.keys [data-t=trein]');
  await expect(a.locator('.mw-tr')).toContainText('Surf', { timeout: 15000 });
  expect(id).toBeTruthy();
  expect(ctx.erros).toEqual([]);
});

test('Aventura: encontro na rota e rival', async ({ browser }) => {
  test.setTimeout(240000);
  const ctx = await novoContexto(browser);
  const m = await mestre(ctx);
  const id = await cadastrar(m, 'Ana', '1234');
  await capturar(m, id, [25]);
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q');
  await mexe(a, 's.pkx.eqp = { ...(s.pkx.eqp || {}), [a]: [25] }; s.pkx.bag = { ...(s.pkx.bag || {}), [a]: { money: 100 } };', id);
  await entrarJogador(a, 'Ana', '1234');
  await m.bringToFront();
  // sorteia até sair um item e entrega para a Ana
  let achou = false;
  for (let i = 0; i < 40 && !achou; i++) {
    await m.click('.mpanel [data-av="enc"]'); await expect(m.locator('.mpanel .en-card')).toBeVisible();
    achou = await m.locator('.mpanel .en-card.en-item').count() > 0;
    if (!achou) await m.click('.mpanel [data-en="x"]');
  }
  expect(achou).toBe(true);
  const antes = (await banco(m)).pkx.bag[id];
  await m.selectOption('.mpanel [data-enpara]', id); await m.click('.mpanel [data-en="dar"]');
  await expect.poll(async () => JSON.stringify((await banco(m)).pkx.bag[id]) !== JSON.stringify(antes), { timeout: 15000 }).toBe(true);
  await a.bringToFront(); await expect(a.locator('.ev-box.ins')).toContainText('Você achou', { timeout: 15000 }); await a.click('.ev-box [data-x]');
  // rival: escolhe o Charmander, aparece para a Ana e a batalha já vem com a equipe
  await m.bringToFront();
  await m.locator('.mpanel summary', { hasText: 'Rival' }).click();
  await m.selectOption('.mpanel [data-rv="ini"]', '4');
  await m.click('.mpanel [data-av="rival"]');
  await expect(m.locator('#artm')).toHaveValue(/Charmander/, { timeout: 15000 });
  await expect.poll(async () => (await banco(m)).pkx.rival, { timeout: 15000 }).toMatchObject({ ini: 4, enc: 1 });
  await a.bringToFront(); await expect(a.locator('.cena.rival')).toBeVisible({ timeout: 15000 }); await a.click('.cena [data-x]');
  expect(ctx.erros).toEqual([]);
});

test('Aventura: duelo entre dois jogadores com aposta', async ({ browser }) => {
  test.setTimeout(300000);
  const ctx = await novoContexto(browser);
  const m = await mestre(ctx);
  const ana = await cadastrar(m, 'Ana', '1234'), bia = await cadastrar(m, 'Bia', '5678');
  await capturar(m, ana, [25]); await capturar(m, bia, [129]);
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q');
  await mexe(a, `s.pkx.eqp = { ...(s.pkx.eqp || {}), [a[0]]: [25], [a[1]]: [129] }; s.pkx.bag = { ...(s.pkx.bag || {}), [a[0]]: { money: 500 }, [a[1]]: { money: 500 } };
    s.pkx.trainers[a[0]].lvs = { 25: 40 }; s.pkx.trainers[a[1]].lvs = { 129: 3 };`, [ana, bia]);
  const b = await ctx.newPage(); await b.goto('pokedex/'); await b.waitForSelector('#q');
  await entrarJogador(a, 'Ana', '1234'); await entrarJogador(b, 'Bia', '5678');
  await m.bringToFront(); await m.locator('.mpanel summary', { hasText: 'Duelo' }).click();
  await m.selectOption('.mpanel [data-dua]', ana); await m.selectOption('.mpanel [data-dub]', bia); await m.fill('.mpanel [data-duap]', '200');
  await m.click('.mpanel [data-av="duelo"]');
  await expect.poll(async () => (await banco(m)).pkx.bat?.pvp?.ap, { timeout: 15000 }).toBe(200);
  // a Bia vê que a batalha é dela (comanda o lado de cima)
  await b.bringToFront(); await expect(b.locator('.ar-tag')).toHaveText('Sua batalha', { timeout: 20000 });
  // cada um joga no próprio celular até o fim
  const pags = { p0: a, B: b };
  for (let i = 0; i < 80; i++) {
    const bat = (await banco(m)).pkx.bat; if (!bat || bat.st === 'fim') break;
    const p = pags[bat.turn]; if (p && !(bat.need || []).length) { await p.bringToFront(); for (const o of ['.tlv-ov:not([hidden]) button', '.cq-ov:not([hidden]) button', '.ev-ov:not([hidden]) [data-x]']) if (await p.locator(o).count()) await p.locator(o).first().click(); const f = p.locator('.cmd[data-m="fight"]'); if (await f.count()) { await f.click(); const d = p.locator('.ar-moves .mvbtn:not(:disabled)', { hasText: 'Dano' }); await (await d.count() ? d : p.locator('.ar-moves .mvbtn:not(:disabled)')).first().click(); } }
    await m.waitForTimeout(1500);
  }
  await expect.poll(async () => (await banco(m)).pkx.bat?.end, { timeout: 30000 }).toBe('P');
  await m.bringToFront(); await expect(m.locator('.ar-end')).toContainText('Ana venceu', { timeout: 30000 });
  await m.click('[data-aposta]');
  await expect.poll(async () => { const s = (await banco(m)).pkx; return [s.bag[ana].money, s.bag[bia].money]; }, { timeout: 15000 }).toEqual([700, 300]);
  await expect.poll(async () => (await banco(m)).pkx.bat?.pvp?.pago, { timeout: 15000 }).toBe(1);
  expect(ctx.erros).toEqual([]);
});

test('Aventura: conquistas da Pokédex, resumo da sessão e backup', async ({ browser }) => {
  test.setTimeout(300000);
  const ctx = await novoContexto(browser);
  const m = await mestre(ctx);
  const id = await cadastrar(m, 'Ana', '1234');
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q'); await entrarJogador(a, 'Ana', '1234');
  await m.bringToFront(); await m.click('.mpanel [data-ss="ini"]');
  await expect.poll(async () => (await banco(m)).pkx.sessao?.ini > 0, { timeout: 15000 }).toBe(true);
  await capturar(m, id, [1, 4, 7, 10, 13, 16, 19, 21, 23, 25]);
  // 10 espécies: o Professor dá o prêmio
  await expect.poll(async () => (await banco(m)).pkx.trainers[id].cq?.[10] > 0, { timeout: 30000 }).toBe(true);
  await expect.poll(async () => (await banco(m)).pkx.bag?.[id]?.pb >= 5, { timeout: 15000 }).toBe(true);
  await a.bringToFront(); await expect(a.locator('.cq-box')).toContainText('Pesquisador iniciante', { timeout: 20000 }); await a.click('.cq-box button');
  await a.waitForTimeout(800); for (const o of ['.tlv-ov:not([hidden]) button', '.cq-ov:not([hidden]) button', '.ev-ov:not([hidden]) [data-x]']) while (await a.locator(o).count()) await a.locator(o).first().click();
  await a.click('.keys [data-t=trein]'); await expect(a.locator('.cq-l li.ok')).toHaveCount(1, { timeout: 15000 });
  // resumo da sessão
  await m.bringToFront(); await m.click('.mpanel [data-ss="res"]');
  await expect(m.locator('.rs-box textarea')).toHaveValue(/\*Ana\*[\s\S]*Conquista da Pokédex/, { timeout: 15000 });
  await m.click('.rs-box [data-x]');
  // backup: baixa, mexe no jogo e restaura
  await m.locator('.mpanel summary', { hasText: 'Backup' }).click();
  const [dl] = await Promise.all([m.waitForEvent('download'), m.click('.mpanel [data-ss="bk"]')]);
  const arq = await dl.path(); const fs = await import('fs'); const j = JSON.parse(fs.readFileSync(arq, 'utf8'));
  expect(j.app).toBe('pokedex-lich'); expect(j.pkx.trainers[id].nome).toBe('Ana');
  await mexe(a, 's.pkx.bag[a].pb = 99;', id);
  await expect.poll(async () => (await banco(m)).pkx.bag[id].pb).toBe(99);
  await m.setInputFiles('.mpanel [data-ss-file]', arq);
  await expect(m.locator('.mpanel [data-bkinfo]')).toContainText(/treinador\(es\):.*Ana/);
  const [antes] = await Promise.all([m.waitForEvent('download'), m.click('.mpanel [data-bkok]')]);
  expect(antes.suggestedFilename()).toMatch(/antes-de-restaurar/);
  await expect.poll(async () => (await banco(m)).pkx.bag[id].pb, { timeout: 15000 }).toBe(j.pkx.bag[id].pb);
  // arquivo errado não restaura
  fs.writeFileSync(arq + '.x.json', '{"oi":1}');
  await m.setInputFiles('.mpanel [data-ss-file]', arq + '.x.json');
  await expect(m.locator('.mpanel [data-bkinfo]')).toContainText('não é um backup');
  expect(ctx.erros).toEqual([]);
});

test('Aventura: a Equipe Rocket rouba, a vitória devolve com +1 e a derrota leva embora', async ({ browser }) => {
  test.setTimeout(480000);
  const ctx = await novoContexto(browser);
  const m = await mestre(ctx);
  const id = await cadastrar(m, 'Ana', '1234');
  await capturar(m, id, [25, 19]);
  const a = await ctx.newPage(); await a.goto('pokedex/'); await a.waitForSelector('#q');
  await mexe(a, 's.pkx.eqp = { ...(s.pkx.eqp || {}), [a]: [25, 19] }; s.pkx.trainers[a].lvs = { 25: 80, 19: 4 };', id);
  await entrarJogador(a, 'Ana', '1234');
  await m.bringToFront();
  await expect.poll(async () => Object.values((await banco(m)).pkx.est?.[id] || {}).filter(x => x.n === 19).length, { timeout: 20000 }).toBe(1);
  // rouba o Rattata da Ana
  await m.locator('.mpanel summary', { hasText: 'Equipe Rocket' }).click();
  await m.selectOption('.mpanel [data-rk]', 'recruta'); await m.selectOption('.mpanel [data-rkalvo]', `${id}:19`);
  await m.click('.mpanel [data-av="rocket"]');
  await expect.poll(async () => { const s = (await banco(m)).pkx; return [s.roubo?.n, (s.eqp[id] || []).includes(19), Object.values(s.est?.[id] || {}).some(x => x.n === 19)]; }, { timeout: 20000 }).toEqual([19, false, false]);
  await a.bringToFront(); await expect(a.locator('.cena.rocket')).toContainText('roubou o Rattata de Ana', { timeout: 15000 }); await a.click('.cena [data-x]'); await fechar(a);
  await a.click('.keys [data-t=trein]'); await expect(a.locator('.rb-tr')).toContainText('Rattata', { timeout: 15000 });
  // a batalha já vem marcada: a Ana luta com o Pikachu e o Mestre joga pela Rocket
  await m.bringToFront(); await expect(m.locator('#arnm')).toHaveValue('Recruta da Equipe Rocket', { timeout: 15000 });
  await m.check(`[data-pt="${id}"]`); await m.click('#argo');
  await expect.poll(async () => (await banco(m)).pkx.bat?.rocket, { timeout: 15000 }).toBeTruthy();
  for (let i = 0; i < 160; i++) {
    const bat = (await banco(m)).pkx.bat; if (!bat || bat.st === 'fim') break;
    if ((bat.need || []).length) { const r = m.locator('.ar-menu [data-rand], .ar-menu .tm-b:not(:disabled)'); if (await r.count()) await r.first().click(); }
    else if (bat.turn === 'p0') { await a.bringToFront(); for (const o of ['.tlv-ov:not([hidden]) button', '.ev-ov:not([hidden]) [data-x]']) if (await a.locator(o).count()) await a.locator(o).first().click(); const f = a.locator('.cmd[data-m="fight"]'); if (await f.count()) { await f.click(); const d = a.locator('.ar-moves .mvbtn:not(:disabled)', { hasText: 'Dano' }); await (await d.count() ? d : a.locator('.ar-moves .mvbtn:not(:disabled)')).first().click(); } }
    else { await m.bringToFront(); const r = m.locator('.ar-menu [data-rand]'); if (await r.count()) await r.click(); }
    await m.waitForTimeout(1500);
  }
  await expect.poll(async () => (await banco(m)).pkx.bat?.end, { timeout: 30000 }).toBe('P');
  // venceu: o Rattata volta para a equipe, em uso, com +1
  await expect.poll(async () => { const s = (await banco(m)).pkx; const e = Object.values(s.est?.[id] || {}).find(x => x.n === 19); return [s.roubo || null, (s.eqp[id] || []).includes(19), e && e.bs, e && e.ativo]; }, { timeout: 20000 }).toEqual([null, true, 1, 1]);
  await a.bringToFront(); await expect(a.locator('.cena.recupera')).toContainText('+1', { timeout: 15000 }); await a.click('.cena [data-x]'); await fechar(a);
  await a.locator('.ar-x').click().catch(() => { }); await fechar(a); await a.click('.keys [data-t=est]'); await expect(a.locator('.es-bs')).toContainText('+1', { timeout: 15000 });
  // de novo, e desta vez o Mestre marca a derrota: o Rattata vai embora
  await m.bringToFront(); await m.click('.ar-x').catch(() => { });
  await m.selectOption('.mpanel [data-rkalvo]', `${id}:19`); await m.click('.mpanel [data-av="rocket"]');
  await expect.poll(async () => (await banco(m)).pkx.roubo?.ex?.bs, { timeout: 20000 }).toBe(1);
  await m.click('.mpanel [data-av="rklose"]'); await m.click('.mpanel [data-av="rklose"]');
  await expect.poll(async () => { const s = (await banco(m)).pkx; return [s.roubo || null, (s.eqp[id] || []).includes(19), Object.values(s.est?.[id] || {}).some(x => x.n === 19)]; }, { timeout: 20000 }).toEqual([null, false, false]);
  await a.bringToFront(); await expect(a.locator('.cena.rocket')).toContainText('foi embora com o Rattata', { timeout: 15000 });
  expect(ctx.erros).toEqual([]);
});
