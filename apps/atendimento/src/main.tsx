import '@fontsource-variable/baloo-2'
import '@fontsource-variable/nunito-sans'
import { Navigate, Route, Routes } from 'react-router'
import { Exigir, NaoEncontrada, PaginaEntrar, PaginaProfissionais, PaginaServicos, Painel, iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { Conversas, Horarios, Textos } from './Equipe'
import { Simulador } from './Simulador'
import { semente } from './dados'
import './atendimento.css'

const m = config.modulos
// O simulador é da demonstração: em produção as conversas chegam pelo webhook.
const comSimulador = m.simulador && import.meta.env.VITE_MODO !== 'producao'
void iniciar(config, semente, (
  <Routes>
    <Route path="/" element={comSimulador ? <Simulador /> : <Navigate to="/painel" replace />} />
    <Route path="/entrar" element={<PaginaEntrar permitirCadastro={false} />} />
    <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[{ para: '/painel', rotulo: 'Conversas', icone: 'mensagem' }, { para: '/painel/horarios', rotulo: 'Horários', icone: 'agenda', ligado: m.agenda }, { para: '/painel/servicos', rotulo: 'Serviços', icone: 'painel', ligado: m.agenda },
      { para: '/painel/equipe', rotulo: 'Equipe', icone: 'pessoa', ligado: m.agenda }, { para: '/painel/textos', rotulo: 'Textos', icone: 'editar' }]} /></Exigir>}>
      <Route index element={<Conversas />} />{m.agenda && <><Route path="horarios" element={<Horarios />} /><Route path="servicos" element={<PaginaServicos />} /><Route path="equipe" element={<PaginaProfissionais />} /></>}<Route path="textos" element={<Textos />} />
    </Route>
    <Route path="*" element={<NaoEncontrada />} />
  </Routes>
))
