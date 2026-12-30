import '@fontsource-variable/lexend'
import { Route, Routes } from 'react-router'
import { Exigir, NaoEncontrada, PaginaEntrar, Painel, iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { Entregadores, Entregas, Rotas } from './Central'
import { PaginaEntregador } from './Entregador'
import { Inicio, PaginaRastreio } from './Publico'
import { Gps } from './gps'
import { semente } from './dados'
import './logistica.css'

void iniciar(config, semente, (
  <Gps><Routes>
    <Route path="/" element={<Inicio />} />{config.modulos.rastreioPublico && <Route path="/rastreio" element={<PaginaRastreio />} />}<Route path="/entrar" element={<PaginaEntrar inicio={(p) => (p === 'admin' ? '/painel' : '/entregador')} />} />
    <Route path="/entregador" element={<Exigir papel="entregador"><PaginaEntregador /></Exigir>} />
    <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[{ para: '/painel', rotulo: 'Rotas', icone: 'mapa' }, { para: '/painel/entregas', rotulo: 'Entregas', icone: 'caixa' }, { para: '/painel/entregadores', rotulo: 'Entregadores', icone: 'caminhao' }]} /></Exigir>}><Route index element={<Rotas />} /><Route path="entregas" element={<Entregas />} /><Route path="entregadores" element={<Entregadores />} /></Route>
    <Route path="*" element={<NaoEncontrada />} />
  </Routes></Gps>
))
