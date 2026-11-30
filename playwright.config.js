// Testes de ponta a ponta: rodam no site gerado (dist/) com um Firebase de mentira.
//   npm run build && npm run test:e2e
// Num computador sem Chrome instalado: npx playwright install chromium
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:4173/lich-rpg/',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: 'npx vite preview --outDir dist --base /lich-rpg/ --port 4173 --strictPort', url: 'http://localhost:4173/lich-rpg/', reuseExistingServer: true, timeout: 60_000 },
});
