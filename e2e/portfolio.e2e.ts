import { sistemas } from '../apps/portfolio/sistemas'
import { conferirTela, expect, test } from './apoio'

test('página inicial: cartões completos e aviso de demonstração', async ({ page }) => {
  await page.goto('')
  await conferirTela(page)
  await expect(page.locator('article')).toHaveCount(sistemas.length)
  await expect(page.getByText('são fictícios')).toBeVisible()
  for (const img of await page.locator('article img').all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100) }
})
for (const s of sistemas) {
  test(`botão Testar abre ${s.app} e a faixa volta ao portfólio`, async ({ page }) => {
    await page.goto('')
    await page.getByRole('link', { name: `Testar ${s.tipo}` }).click()
    await expect(page).toHaveURL(new RegExp(`/${s.app}/$`)); await expect(page).toHaveTitle(new RegExp(s.marca))
    await page.getByRole('link', { name: 'Portfólio' }).click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('testar agora')
  })
}
test('endereço desconhecido volta ao início', async ({ page }) => { await page.goto('nao-existe/x'); await expect(page.getByRole('heading', { level: 1 })).toContainText('testar agora') })
