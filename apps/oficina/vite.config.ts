import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

const pagina = (caminho: string, nome: string) => ({ caminho, titulo: `${nome} | ${c.nome}` })
export default defineConfig(configurar({
  app: 'oficina', porta: 5184, nome: c.nome, descricao: c.descricao, cor: c.cores.primaria, logo: c.logo,
  paginas: [{ caminho: '/', titulo: `${c.nome}: ${c.slogan.toLowerCase()}` }, pagina('/entrar', 'Entrar'), pagina('/conta', 'Meus serviços'), pagina('/orcamento', 'Orçamento'), pagina('/painel', 'Ordens de serviço'),
    ...['orcamentos', 'clientes', 'veiculos', 'estoque'].map((r) => pagina(`/painel/${r}`, 'Painel'))],
}))
