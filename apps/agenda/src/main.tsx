import '@fontsource-variable/bodoni-moda'
import '@fontsource-variable/mulish'
import { Route, Routes } from 'react-router'
import { Exigir, NaoEncontrada, PaginaAjustesAgenda, PaginaClientes, PaginaEntrar, PaginaProfissionais, PaginaServicos, Painel, iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { Agendar } from './Agendar'
import { Conta } from './Conta'
import { Dia, Lista } from './Gerir'
import { semente } from './dados'
import './agenda.css'

const m = config.modulos
void iniciar(config, semente, (
  <Routes>
    <Route path="/" element={<Agendar />} />
    <Route path="/entrar" element={<PaginaEntrar permitirCadastro={m.cadastro} />} />
    <Route path="/conta" element={<Exigir><Conta /></Exigir>} />
    {m.painel && <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[
      { para: '/painel', rotulo: 'Dia', icone: 'agenda' }, { para: '/painel/agendamentos', rotulo: 'Agendamentos', icone: 'documento' }, { para: '/painel/clientes', rotulo: 'Clientes', icone: 'clientes', ligado: m.clientes },
      { para: '/painel/profissionais', rotulo: 'Profissionais', icone: 'pessoa' }, { para: '/painel/servicos', rotulo: 'Serviços', icone: 'painel' }, { para: '/painel/regras', rotulo: 'Regras', icone: 'ajuste' }]} /></Exigir>}>
      <Route index element={<Dia />} /><Route path="agendamentos" element={<Lista />} />{m.clientes && <Route path="clientes" element={<PaginaClientes exportar={m.exportacao} />} />}
      <Route path="profissionais" element={<PaginaProfissionais />} /><Route path="servicos" element={<PaginaServicos />} /><Route path="regras" element={<PaginaAjustesAgenda />} />
    </Route>}
    <Route path="*" element={<NaoEncontrada />} />
  </Routes>
))
