import { test, expect } from '@playwright/test';
import { novoContexto } from './ajuda.js';

test('Grimório: livro, painel da Mesa e mesa dos jogadores', async ({ browser }) => {
  test.setTimeout(120_000);
  const ctx = await novoContexto(browser);
  const m = await ctx.newPage(); await m.goto('grimorio/'); await m.waitForSelector('.mesabtn');
  // o livro abre e vira páginas (som de página não pode dar erro)
  await m.click('#cover', { force: true }); await m.evaluate(() => { location.hash = '#caminhos'; }); await m.waitForTimeout(800);
  await expect(m.locator('#caminhos')).toBeVisible();
  await expect(m.locator('#caminhos')).toContainText('Poção');
  // Mestre entra e cadastra um Beyonder
  await m.click('.mesabtn'); await m.fill('#me', 'mestre@teste'); await m.fill('#mp', 'x'); await m.click('#mlog button');
  await m.click('[data-tab="bey"]'); await m.fill('#bn', 'Klein'); await m.selectOption('#bc', 'Tolo'); await m.click('#mbey button');
  await expect(m.locator('.mbey > li').first()).toContainText('Vidente');
  await m.click('[data-act][data-d="10"]'); await m.click('[data-ingset]'); await m.click('[data-ing][data-j="0"]');
  await expect(m.locator('.mbey > li').first()).toContainText('1/5 ingredientes');
  // jogador
  const j = await ctx.newPage(); await j.goto('grimorio/mesa.html'); await j.click('#names button');
  await expect(j.locator('#sheet')).toContainText('Como atuar');
  await expect(j.locator('#sheet')).toContainText('10%');
  await j.fill('#ntx', 'O professor foi levado.'); await j.click('#nform button');
  await expect(j.locator('#nlist')).toContainText('O professor foi levado.');
  await m.click('[data-tab="dia"]'); await expect(m.locator('#mtab')).toContainText('O professor foi levado.');
  // revelar um jornal
  await m.click('[data-tab="rev"]'); await m.selectOption('#mk', 'jornal'); await m.fill('#mti', 'Diário de Tingen'); await m.fill('#mtx', 'Mais um desaparecimento.'); await m.click('#mrev button');
  await expect(j.locator('#reveal')).toBeVisible(); await j.click('#rvclose');
  // mapa com pino revelado
  await m.click('[data-tab="map"]');
  await m.setInputFiles('#mapf', { name: 'mapa.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==', 'base64') });
  await expect(m.locator('#mmap img')).toBeVisible();
  const box = await m.locator('#mmap').boundingBox(); await m.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await m.fill('#pt', 'Armazém'); await m.check('#pv'); await m.click('#pinf button[type=submit]');
  await expect(j.locator('#mapw .pin')).toHaveCount(1);
  // perda de Sanidade pela tabela, aplicada na ficha
  await m.click('.mx'); await m.evaluate(() => { location.hash = '#tabelas'; }); await m.waitForTimeout(600);
  await m.locator('#tablist button', { hasText: 'Sanidade' }).click(); await m.click('#tb-roll'); await m.click('#sango');
  await expect(j.locator('#sheet')).not.toContainText('10 / 10');
  expect(ctx.erros).toEqual([]);
});
