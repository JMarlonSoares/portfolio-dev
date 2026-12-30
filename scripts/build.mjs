// npm run build            -> todos os sistemas em dist/
// npm run build -- agenda  -> só um
// APP_SOLO=agenda BASE_PATH=/ npm run build -- agenda -> um sistema na raiz do domínio
import { execFile } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { apps, raiz } from './apps.mjs'
const rodar = promisify(execFile)
const dist = `${raiz}${process.env.PASTA_SAIDA ?? 'dist'}`
const pedidos = process.argv.slice(2)
const lista = pedidos.length ? pedidos : apps
for (const a of lista) if (!apps.includes(a)) { console.error(`Sistema desconhecido: ${a}`); process.exit(1) }
if (!pedidos.length || process.env.APP_SOLO) rmSync(dist, { recursive: true, force: true })
const fila = [...lista]
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let a = fila.shift(); a; a = fila.shift()) {
    try { await rodar('npx', ['vite', 'build', '--config', `apps/${a}/vite.config.ts`, '--logLevel', 'warn'], { cwd: raiz }); console.log(`ok ${a}`) }
    catch (e) { console.error(`FALHOU ${a}\n${e.stdout ?? ''}${e.stderr ?? e}`); process.exitCode = 1 }
  }
}))
const base = process.env.BASE_PATH ?? '/portfolio-dev/'
const nomes = JSON.stringify(process.env.APP_SOLO ? [] : apps.filter((a) => a !== 'portfolio'))
writeFileSync(`${dist}/.nojekyll`, '')
writeFileSync(`${dist}/404.html`, `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Abrindo…</title>
<script>(function(){var b=${JSON.stringify(base)},p=location.pathname;if(p.indexOf(b)!==0)return location.replace(b);var a=p.slice(b.length).split('/')[0];
try{sessionStorage.setItem('rota',p+location.search+location.hash)}catch(e){}location.replace(b+(${nomes}.indexOf(a)>=0?a+'/':''))})()</script><p><a href="${base}">Ir para a página inicial</a></p></html>\n`)
