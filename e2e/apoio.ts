import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

/** Falha se a página soltar erro de JavaScript ou pedir arquivo que não existe. */
export const test = base.extend<{ semErros: void }>({
  semErros: [async ({ page }, use) => {
    const erros: string[] = []
    page.on('pageerror', (e) => erros.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) erros.push(m.text()) })
    page.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') erros.push(`${r.status()} ${r.url()}`) })
    await use()
    expect(erros).toEqual([])
  }, { auto: true }],
})
export { expect }
export const entrar = async (page: Page, app: string, rotulo: string | RegExp, destino = 'entrar') => {
  await page.goto(`${app}/${destino}`)
  await page.getByRole('button', { name: rotulo }).click()
  await expect(page.getByRole('heading', { name: 'Entrar', exact: true })).toBeHidden()
}
/** Sem rolagem lateral, alvos de toque usáveis e sem falhas de acessibilidade graves. */
export async function conferirTela(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(sobra, 'rolagem lateral').toBeLessThanOrEqual(0)
  const cortados = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => {
    const r = e.getBoundingClientRect()
    if (!r.width || e.closest('svg,.leaflet-container,.rolar,.so-leitor')) return false
    return r.right > innerWidth + 1 && !e.closest('nav')
  }).slice(0, 4).map((e) => `${e.tagName}.${e.className}`))
  expect(cortados, 'elementos cortados').toEqual([])
  const pequenos = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button,.botao,select,input:not([type=checkbox],[type=radio],[type=range])')]
    .filter((b) => { const r = b.getBoundingClientRect(); return r.height > 1 && r.height < 40 && !b.closest('.so-leitor,.leaflet-container') }).map((b) => b.outerHTML.slice(0, 90)))
  expect(pequenos, 'botões pequenos').toEqual([])
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
export const baixarArquivo = async (page: Page, nome: string | RegExp) => {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: nome }).first().click()])
  const partes: Buffer[] = []
  for await (const p of await d.createReadStream()) partes.push(p as Buffer)
  return { nome: d.suggestedFilename(), dados: Buffer.concat(partes) }
}
