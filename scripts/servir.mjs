// Imita o GitHub Pages: pasta -> index.html, sem barra -> redireciona, desconhecido -> 404.html com status 404.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { raiz } from './apps.mjs'
const base = process.env.BASE_PATH ?? '/portfolio-dev/'
const porta = Number(process.env.PORT ?? 4173)
const dist = path.join(raiz, process.env.PASTA_SAIDA ?? 'dist')
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' }
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const enviar = async (arq, status = 200) => { const c = await readFile(arq); res.writeHead(status, { 'content-type': tipos[path.extname(arq)] ?? 'application/octet-stream' }).end(c) }
  try {
    if (!url.pathname.startsWith(base)) { res.writeHead(302, { location: base }).end(); return }
    const arq = path.join(dist, path.normalize(decodeURIComponent(url.pathname.slice(base.length))))
    if (!arq.startsWith(dist)) throw new Error('fora')
    if ((await stat(arq)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { await stat(path.join(arq, 'index.html')); res.writeHead(301, { location: `${url.pathname}/${url.search}` }).end(); return }
      await enviar(path.join(arq, 'index.html'))
    } else await enviar(arq)
  } catch { await enviar(path.join(dist, '404.html'), 404).catch(() => res.writeHead(404).end()) }
}).listen(porta, () => console.log(`http://localhost:${porta}${base}`))
