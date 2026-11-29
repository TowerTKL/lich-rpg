import { test, expect } from '@playwright/test';
test('página inicial mostra as três ferramentas e todos os links abrem', async ({ page, request }) => {
  await page.goto('./');
  await expect(page.locator('a.card')).toHaveCount(3);
  for (const href of ['mundario/', 'mundario/jogadores.html', 'pokedex/', 'grimorio/', 'grimorio/mesa.html',
    'mundario/mundario-arquivo.html', 'pokedex/pokedex-arquivo.html', 'grimorio/grimorio-arquivo.html']) {
    const r = await request.get(href); expect(r.status(), href).toBe(200);
  }
});
