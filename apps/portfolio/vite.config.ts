import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

export default defineConfig(configurar({
  app: 'portfolio', porta: 5180, nome: c.nome, descricao: c.descricao, cor: c.cores.primaria, logo: c.logo,
  paginas: [{ caminho: '/', titulo: `${c.nome}: ${c.slogan.toLowerCase()}`, indexar: true }],
}))
