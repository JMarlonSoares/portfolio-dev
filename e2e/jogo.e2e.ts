import { conferirTela, expect, test } from './apoio'

test('vitrine vazia avisa o que falta e não mostra botão sem função', async ({ page }) => {
  await page.goto('jogo/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('O jogo entra aqui'); await expect(page.locator('.reservado')).toHaveCount(5); await expect(page.locator('main').getByRole('button')).toHaveCount(0); await conferirTela(page)
})
test('exemplo: imagens ampliam, vídeo toca e volta ao vazio', async ({ page }) => {
  await page.goto('jogo/'); await page.getByRole('button', { name: 'Ver com exemplo' }).click(); await expect(page.getByText('Não são imagens de um jogo real')).toBeVisible(); await expect(page.locator('.reservado')).toHaveCount(0); await conferirTela(page)
  for (const i of await page.locator('.foto img').all()) await expect.poll(() => i.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: /Ampliar.*blocos/ }).click(); const d = page.getByRole('dialog'); await expect(d).toContainText('3 de 4'); await conferirTela(page)
  await d.getByRole('button', { name: 'Próxima' }).click(); await d.getByRole('button', { name: 'Próxima' }).click(); await expect(d).toContainText('1 de 4'); await page.keyboard.press('ArrowLeft'); await expect(d).toContainText('4 de 4'); await d.getByRole('button', { name: 'Fechar' }).click(); await expect(d).toHaveCount(0)
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.error?.code ?? 0)).toBe(0);
  await page.locator('video').evaluate(async (v: HTMLVideoElement) => { v.muted = true; await v.play() }); await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2)
  await page.getByRole('button', { name: 'Sair do exemplo' }).click(); await expect(page.locator('.reservado')).toHaveCount(5); await page.getByRole('link', { name: 'Portfólio' }).click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('testar agora')
})
