import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'producao', testMatch: '*.prod.ts', workers: 2, fullyParallel: true, timeout: 60_000, reporter: 'list',
  use: { ...devices['Desktop Chrome'], actionTimeout: 10_000, baseURL: 'http://localhost:4174/portfolio-dev/', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  expect: { timeout: 10_000 },
  webServer: { command: 'node ../scripts/servir.mjs', port: 4174, reuseExistingServer: false },
})
