import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e', testMatch: '*.e2e.ts', fullyParallel: true, workers: 4, retries: 0, timeout: 45_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'line',
  use: { actionTimeout: 8000, baseURL: process.env.URL_TESTE ?? 'http://localhost:4173/portfolio-dev/', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', screenshot: 'only-on-failure' },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'celular', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
  ],
  webServer: process.env.URL_TESTE ? undefined : { command: 'node scripts/servir.mjs', port: 4173, reuseExistingServer: !process.env.CI },
})
