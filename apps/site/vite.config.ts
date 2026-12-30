import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c, paginas } from './cliente.config'

// A empresa é fictícia: as páginas pedem para não entrar nos buscadores. Em um cliente real, use INDEXAR = true.
const INDEXAR = false
export default defineConfig(configurar({
  app: 'site', porta: 5181, nome: c.nome, descricao: c.descricao, cor: c.cores.texto, logo: c.logo,
  paginas: [
    ...paginas.map((p) => ({ ...p, indexar: INDEXAR && p.caminho !== '/pagina-unica' })),
    { caminho: '/entrar', titulo: `Entrar | ${c.nome}` }, { caminho: '/painel', titulo: `Painel | ${c.nome}` },
  ],
  dadosEstruturados: INDEXAR ? {
    '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness', name: c.nome, description: c.descricao,
    telephone: c.contatos.telefone, email: c.contatos.email, address: c.contatos.endereco,
  } : undefined,
}))
