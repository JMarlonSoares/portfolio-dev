import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin, UserConfig } from 'vite'

export interface Pagina { caminho: string; titulo: string; descricao?: string; indexar?: boolean }
interface Opcoes { app: string; porta: number; nome: string; descricao: string; cor: string; logo: string; paginas: Pagina[]; dadosEstruturados?: object }

const raiz = fileURLToPath(new URL('../../', import.meta.url))
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Configuração única de build. Gera um HTML por rota, com título e descrição próprios. */
export function configurar(o: Opcoes): UserConfig {
  // BASE_PATH="/" publica um único sistema na raiz do domínio do cliente.
  const basePath = process.env.BASE_PATH ?? '/portfolio-dev/'
  const solo = process.env.APP_SOLO === o.app
  const base = o.app === 'portfolio' || solo ? basePath : `${basePath}${o.app}/`
  const site = (process.env.SITE_URL ?? 'https://jmarlonsoares.github.io').replace(/\/$/, '')
  const saida = path.join(raiz, process.env.PASTA_SAIDA ?? 'dist', o.app === 'portfolio' || solo ? '' : o.app)
  const cabecalho = (p: Pagina) => {
    const url = `${site}${base}${p.caminho.replace(/^\//, '')}${p.caminho === '/' ? '' : '/'}`
    const d = esc(p.descricao ?? o.descricao)
    return [
      `<title>${esc(p.titulo)}</title>`, `<meta name="description" content="${d}">`,
      `<meta name="robots" content="${p.indexar ? 'index,follow' : 'noindex'}">`, `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="${esc(o.nome)}">`,
      `<meta property="og:title" content="${esc(p.titulo)}"><meta property="og:description" content="${d}"><meta property="og:url" content="${url}">`,
      `<meta name="theme-color" content="${o.cor}">`,
      p.caminho === '/' && o.dadosEstruturados ? `<script type="application/ld+json">${JSON.stringify(o.dadosEstruturados).replace(/</g, '\\u003c')}</script>` : '',
    ].join('\n    ')
  }
  const inicio = o.paginas[0]!
  const plugin: Plugin = {
    name: 'paginas',
    transformIndexHtml: (html, ctx) => html.replace('<!--cabecalho-->', ctx.server ? cabecalho(inicio) : '<!--cabecalho-->'),
    closeBundle() {
      const html = readFileSync(path.join(saida, 'index.html'), 'utf8')
      for (const p of o.paginas) {
        const pasta = path.join(saida, p.caminho)
        mkdirSync(pasta, { recursive: true })
        writeFileSync(path.join(pasta, 'index.html'), html.replace('<!--cabecalho-->', cabecalho(p)))
      }
      const mapa = o.paginas.filter((p) => p.indexar).map((p) => `<url><loc>${site}${base}${p.caminho.replace(/^\//, '')}${p.caminho === '/' ? '' : '/'}</loc></url>`)
      if (mapa.length) writeFileSync(path.join(saida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${mapa.join('')}</urlset>\n`)
    },
  }
  return {
    root: path.join(raiz, 'apps', o.app), base, envDir: raiz, plugins: [react(), plugin],
    server: { port: o.porta, strictPort: true },
    build: { outDir: saida, emptyOutDir: false, chunkSizeWarningLimit: 700 },
  }
}
