import { FIREBASE_FALSO } from './firebase-falso.js';
/* contexto novo com o Firebase falso; erros de página viram falha no fim do teste */
export async function novoContexto(browser, extra = {}) {
  const { comIntro, ...opts } = extra;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, ...opts });
  await ctx.addInitScript(FIREBASE_FALSO);
  // sem tutorial e sem a Poké Bola de descanso nos testes (há um teste próprio para eles)
  // a música do YouTube fica desligada nos testes (a não ser que o teste peça)
  if (!extra.comMusica) await ctx.addInitScript(() => { try { if (!localStorage.getItem('dexMusicaCfg')) localStorage.setItem('dexMusicaCfg', '{"on":false}'); } catch (e) { } });
  // a cena do Pokémon inicial só aparece no teste dela
  if (!extra.comInicial) await ctx.addInitScript(() => { try { localStorage.setItem('dexSemInicial', '1'); } catch (e) { } });
  // a Poké Bola de espera (depois de 2 min parado) apaga as telas: nos testes longos ela fica desligada
  if (!extra.comIntro) await ctx.addInitScript(() => { try { localStorage.setItem('dexSemBola', '1'); } catch (e) { } });
  if (!extra.comIntro) await ctx.addInitScript(() => { try { localStorage.setItem('dexTut:jogador', '1'); localStorage.setItem('dexTut:mestre', '1'); } catch (e) { } });
  ctx.erros = [];
  ctx.on('page', p => p.on('pageerror', e => ctx.erros.push(e.message)));
  return ctx;
}
export const banco = page => page.evaluate(() => JSON.parse(localStorage.__fbmock || '{}'));
/* Mundário com a campanha pronta de Lord of Mysteries carregada */
export async function mundarioComLotM(ctx, { logado = false } = {}) {
  const m = await ctx.newPage();
  await m.goto('mundario/');
  await m.waitForSelector('#nav');
  await m.evaluate(() => document.getElementById('modalbg').classList.remove('open'));
  if (logado) {
    await m.click('#cloudbtn'); await m.fill('#lge', 'mestre@teste'); await m.fill('#lgp', 'x'); await m.click('#lgf button.primary');
    await m.waitForFunction(() => /Sincronizado/.test(document.getElementById('cloudbtn').textContent));
  }
  await m.click('#ov_lc'); await m.click('#modal [data-lcopen="lotm"]');
  await m.waitForFunction(() => document.getElementById('projlabel').textContent.includes('Lord of Mysteries'));
  return m;
}
export async function abrirFicha(m, tipo, nome) {
  await m.click(`[data-view="type:${tipo}"]`);
  await m.locator('#list .litem', { hasText: nome }).first().click();
  await m.waitForSelector('.sheet');
}
/* lista de campanhas (o carregamento já abre o painel da campanha) */
export async function listaCampanhas(m) {
  await m.click('[data-view="camp"]');
  if (await m.locator('#cback').count()) await m.click('#cback');
  await m.waitForSelector('#newcamp');
}
export async function abrirCampanha(m) { await listaCampanhas(m); await m.click('[data-camp]'); await m.waitForSelector('#cback'); }

/* botões que agora ficam no menu da foto (canto superior esquerdo) */
export async function noMenu(p, sel) {
  const el = p.locator(sel);
  if (!(await el.isVisible())) { await p.click('.pf-chip'); await el.waitFor({ state: 'visible' }); }
  await el.click();
}

/* o Mestre conecta a conta (no Firebase de teste). Com a máquina carregada a primeira tentativa às vezes não pega: tenta de novo. */
export async function conectarMestre(m) {
  for (let i = 0; i < 3; i++) {
    if (/Conectado/.test(await m.locator('#fbbtn').textContent().catch(() => ''))) return;
    await noMenu(m, '#fbbtn');
    if (await m.locator('#fbe').isVisible().catch(() => false)) { await m.fill('#fbe', 'mestre@teste'); await m.fill('#fbp', 'x'); await m.click('#fbform button[type=submit]'); }
    const ok = await m.waitForFunction(() => /Conectado/.test(document.getElementById('fbbtn').textContent), null, { timeout: 8000 }).then(() => true).catch(() => false);
    if (ok) return;
    await m.keyboard.press('Escape').catch(() => { });
  }
  const { expect } = await import('@playwright/test');
  await expect(m.locator('#fbbtn')).toContainText('Conectado');
}
