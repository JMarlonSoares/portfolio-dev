import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

const pagina = (caminho: string, nome: string) => ({ caminho, titulo: `${nome} | ${c.nome}` })
export default defineConfig(configurar({
  app: 'loja', porta: 5185, nome: c.nome, descricao: c.descricao, cor: c.cores.primaria, logo: c.logo,
  paginas: [{ caminho: '/', titulo: `${c.nome}: ${c.slogan.toLowerCase()}` }, pagina('/produto', 'Produto'), pagina('/carrinho', 'Carrinho'), pagina('/checkout', 'Finalizar compra'), pagina('/entrar', 'Entrar'), pagina('/conta', 'Meus pedidos'), pagina('/painel', 'Pedidos'), pagina('/painel/produtos', 'Produtos'), pagina('/painel/cupons', 'Cupons')],
}))
