import { defineConfig } from 'vite'
import { configurar } from '../../packages/core/vite'
import { config as c } from './cliente.config'

const pagina = (caminho: string, nome: string) => ({ caminho, titulo: `${nome} | ${c.nome}` })
export default defineConfig(configurar({
  app: 'agenda', porta: 5182, nome: c.nome, descricao: c.descricao, cor: c.cores.primaria, logo: c.logo,
  paginas: [
    { caminho: '/', titulo: `${c.nome}: agende seu horário` }, pagina('/entrar', 'Entrar'), pagina('/conta', 'Meus horários'), pagina('/painel', 'Agenda do dia'),
    ...['agendamentos', 'clientes', 'profissionais', 'servicos', 'regras'].map((r) => pagina(`/painel/${r}`, 'Painel')),
  ],
}))
