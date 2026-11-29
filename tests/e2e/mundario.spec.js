import { test, expect } from '@playwright/test';
import { novoContexto, mundarioComLotM, abrirFicha, banco, listaCampanhas, abrirCampanha } from './ajuda.js';

test.describe('Mundário', () => {
  test('campanhas prontas à vista: boas-vindas, menu de mundos e abrir sem duplicar', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await ctx.newPage();
    await m.goto('mundario/'); await m.waitForSelector('#nav');
    await expect(m.locator('.welcome [data-lcopen="lotm"]')).toHaveText(/Carregar e abrir/);
    await m.click('.welcome [data-lcopen="lotm"]');
    await expect(m.locator('#projlabel')).toContainText('Lord of Mysteries');
    await expect(m.locator('#cback')).toBeVisible(); // caiu direto no painel da campanha
    await expect(m.locator('#main')).toContainText('Lord of Mysteries RPG');
    // vai para outro mundo e volta pelo menu do topo, sem criar cópia
    await m.click('#projlabel'); await m.locator('#projpop button', { hasText: 'Meu primeiro mundo' }).click();
    await expect(m.locator('.lichhero [data-lcopen="lotm"]')).toHaveText(/Abrir/);
    await m.click('#projlabel'); await m.locator('#projpop button[data-k="lotm"]').click();
    await expect(m.locator('#projlabel')).toContainText('Lord of Mysteries');
    expect(await m.evaluate(() => new Promise(r => { const q = indexedDB.open('mundario_db'); q.onsuccess = () => { const t = q.result.transaction('projects').objectStore('projects').getAll(); t.onsuccess = () => r(t.result.length); }; }))).toBe(2);
    expect(ctx.erros).toEqual([]);
  });

  test('todas as telas abrem sem erro', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    const views = await m.$$eval('#nav [data-view]', ns => ns.map(n => n.dataset.view));
    expect(views.length).toBeGreaterThan(14);
    for (const v of views) { await m.click(`[data-view="${v}"]`); await expect(m.locator('#main')).not.toBeEmpty(); }
    await m.click('[data-view="type:lore"]'); await m.click('[data-vm="grid"]'); await expect(m.locator('.gcard').first()).toBeVisible();
    expect(ctx.erros).toEqual([]);
  });

  test('ficha em página: modelo do personagem, estatísticas, aparições e edição no lugar', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    await abrirFicha(m, 'character', 'Dunn Smith');
    await expect(m.locator('.sh-title')).toHaveText('Dunn Smith');
    await expect(m.locator('.fq')).toContainText('Falcões Noturnos não abandonam');
    await expect(m.locator('.fv.sec', { hasText: 'Segredo' })).toBeVisible();
    await expect(m.locator('.st.hp b')).toHaveText('32');
    await expect(m.locator('.apps')).toContainText('Sessão 1');
    await m.locator('.infobox .fadd', { hasText: 'Idade' }).click();
    await m.keyboard.type('48 anos'); await m.keyboard.press('Enter');
    await expect(m.locator('.infobox')).toContainText('48 anos');
    await m.reload(); await m.waitForSelector('#nav');
    await abrirFicha(m, 'character', 'Dunn Smith');
    await expect(m.locator('.infobox')).toContainText('48 anos');
    // título editado no lugar, Esc cancela
    await m.click('.sh-title'); await m.keyboard.type(' XYZ'); await m.keyboard.press('Escape');
    await expect(m.locator('.sh-title')).toHaveText('Dunn Smith');
    expect(ctx.erros).toEqual([]);
  });

  test('lugar mostra “leia em voz alta” e rolagens clicáveis', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    await abrirFicha(m, 'location', 'Docas do Rio Tussock');
    await expect(m.locator('.fread')).toContainText('armazéns');
    await m.locator('.dice', { hasText: 'CD 13' }).first().click();
    await expect(m.locator('#toast')).toContainText('contra CD 13');
  });

  test('Sessão 1 pronta: preparo completo, modo mesa, espiada, pista revelada e sessão encerrada', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    await abrirCampanha(m);
    await expect(m.locator('.cnext')).toContainText('O Caderno da Família Antigonus');
    await expect(m.locator('.prepbar .ok')).toHaveCount(6);
    await m.click('.cnext [data-mesa]');
    await expect(m.locator('.tablemode .tmrow')).not.toHaveCount(0);
    await m.locator('[data-tent]').first().click();
    await expect(m.locator('#peek.open .sh-title')).toBeVisible();
    await m.keyboard.press('Escape'); await expect(m.locator('#peek')).not.toHaveClass(/open/);
    await expect(m.locator('.tablemode')).toBeVisible();
    await m.locator('[data-tsr]').first().click();
    await expect(m.locator('[data-tsr]').first()).toHaveText('👁');
    await m.fill('#tm_notes', 'O grupo achou o caderno.'); await m.click('#tm_done');
    await m.click('[data-ct="logs"]'); await expect(m.locator('#clist')).not.toContainText('planejada');
    expect(ctx.erros).toEqual([]);
  });

  test('assistente cria campanha com jogadores, grupo, ameaça e Sessão 1', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    await listaCampanhas(m); await m.click('#newcamp');
    await m.fill('#wz_n', 'Teste'); await m.click('[data-wt="Horror"]');
    await m.fill('#wz_pl', 'Ana: Klein\nBeto: Audrey'); await m.fill('#wz_th', 'O ritual'); await m.click('#mo');
    await expect(m.locator('.pcmini')).toHaveCount(2);
    await expect(m.locator('.clockmini')).toHaveCount(1);
    await m.click('[data-ct="clocks"]'); await m.click('[data-kd="1"]'); await expect(m.locator('.clockcard[data-clk]')).toContainText('1/6');
  });

  test('publicar: jogadores veem só o que foi liberado, sem segredos', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx, { logado: true });
    await abrirFicha(m, 'character', 'Dunn Smith'); await m.check('[data-pub]');
    await abrirCampanha(m); await m.click('[data-ct="secrets"]');
    await m.locator('[data-srev]').first().click();
    await m.click('#playersbtn'); await m.check('#pb_on');
    await expect.poll(async () => Object.keys((await banco(m)).mundpub || {}).length).toBe(1);
    const link = await m.inputValue('#pb_link');
    const j = await ctx.newPage(); await j.goto(link); await j.reload();
    await j.click('[data-t="fichas"]'); await expect(j.locator('.ecard')).toHaveCount(1);
    await j.click('.ecard'); await expect(j.locator('#detb')).toContainText('Aparência');
    await expect(j.locator('#detb')).not.toContainText('caderninho'); // segredo do Dunn
    await j.keyboard.press('Escape'); await j.click('[data-t="pistas"]'); await expect(j.locator('.clues li')).toHaveCount(1);
    expect(ctx.erros).toEqual([]);
  });

  test('nuvem: um aparelho novo recebe o mundo', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx, { logado: true });
    await expect.poll(async () => Object.keys(((await banco(m)).mund || {}).data?.entities || {}).length).toBeGreaterThan(80);
    // "aparelho novo": apaga o banco local e abre de novo, ainda logado
    await m.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('mundario_db'); q.onsuccess = q.onerror = q.onblocked = r; }));
    const n = await ctx.newPage(); await m.close(); await n.goto('mundario/'); await n.waitForSelector('#nav');
    await n.evaluate(() => document.getElementById('modalbg').classList.remove('open'));
    await expect.poll(async () => (await n.locator('#projpop button, #projlabel').allTextContents()).join(' '), { timeout: 15000 }).toContain('Lord of Mysteries');
  });

  test('ponte com o LICH: exporta personagem no formato de importação', async ({ browser }) => {
    const ctx = await novoContexto(browser); const m = await mundarioComLotM(ctx);
    await abrirFicha(m, 'character', 'Velho Neil');
    const [dl] = await Promise.all([m.waitForEvent('download'), m.click('[data-tolich]')]);
    const txt = await (await dl.createReadStream()).toArray(); const j = JSON.parse(Buffer.concat(txt).toString());
    expect(j.type).toBe('lich-character-backup'); expect(j.character.name).toBe('Velho Neil');
  });
});
