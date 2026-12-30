import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

const pagina = (caminho: string, nome: string) => ({ caminho, titulo: `${nome} | ${c.nome}` })
export default defineConfig(configurar({
  app: 'atendimento', porta: 5183, nome: c.nome, descricao: c.descricao, cor: c.cores.primaria, logo: c.logo,
  paginas: [{ caminho: '/', titulo: `${c.nome}: atendimento por mensagens` }, pagina('/entrar', 'Entrar'), pagina('/painel', 'Conversas'), ...['horarios', 'servicos', 'equipe', 'textos'].map((r) => pagina(`/painel/${r}`, 'Painel'))],
}))
