// Fotografa as telas reais usadas na página inicial. Rode depois de npm run build, com npm run servir ligado.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { raiz } from './apps.mjs'
const { outputFiles } = await build({ entryPoints: [`${raiz}apps/portfolio/sistemas.ts`], bundle: true, format: 'esm', write: false })
const { sistemas } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const so = process.argv.slice(2)
const url = process.env.URL_TESTE ?? 'http://localhost:4173/portfolio-dev/'
const pasta = `${raiz}apps/portfolio/public/capturas`
mkdirSync(pasta, { recursive: true })
const nav = await chromium.launch()
for (const s of sistemas.filter((x) => !so.length || so.includes(x.app))) {
  for (const [nome, largura, altura] of [['computador', 1280, 800], ['celular', 390, 780]]) {
    const ctx = await nav.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: nome === 'celular' ? 1.5 : 1.25, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
    const p = await ctx.newPage()
    const [rota, papel, toques = []] = s.capturas[nome]
    if (papel) { await p.goto(`${url}${s.app}/entrar`); await p.getByRole('button', { name: papel }).click(); await p.waitForTimeout(400) }
    await p.goto(url + rota)
    await p.waitForTimeout(1200)
    // Alguns sistemas só mostram o que fazem depois de um ou mais toques.
    for (const t of toques) { await p.getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(1000) }
    if (toques.length && nome === 'celular') await p.evaluate(() => document.querySelector('.aparelho')?.scrollIntoView({ block: 'start', behavior: 'instant' }))
    const png = (await p.screenshot()).toString('base64')
    const webp = await p.evaluate(async (b) => {
      const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode()
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0)
      return c.toDataURL('image/webp', 0.86).split(',')[1]
    }, png)
    writeFileSync(`${pasta}/${s.app}-${nome}.webp`, Buffer.from(webp, 'base64'))
    await ctx.close()
  }
  console.log(`ok ${s.app}`)
}
await nav.close()
