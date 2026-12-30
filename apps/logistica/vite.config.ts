import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

const pagina = (caminho: string, nome: string) => ({ caminho, titulo: `${nome} | ${c.nome}` })
export default defineConfig(configurar({
  app: 'logistica', porta: 5186, nome: c.nome, descricao: c.descricao, cor: '#ffd21f', logo: c.logo,
  paginas: [{ caminho: '/', titulo: `${c.nome}: ${c.slogan.toLowerCase()}` }, pagina('/rastreio', 'Acompanhar entrega'), pagina('/entrar', 'Entrar'), pagina('/entregador', 'Minha rota'), pagina('/painel', 'Rotas'), pagina('/painel/entregas', 'Entregas'), pagina('/painel/entregadores', 'Entregadores')],
}))
