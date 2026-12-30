import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c, jogo } from './cliente.config'

export default defineConfig(configurar({
  app: 'jogo', porta: 5187, nome: jogo.nome || c.nome, descricao: jogo.resumo || c.descricao, cor: c.cores.fundo, logo: c.logo,
  paginas: [{ caminho: '/', titulo: jogo.nome || `${c.nome}: ${c.slogan.toLowerCase()}`, indexar: Boolean(jogo.nome) }],
}))
