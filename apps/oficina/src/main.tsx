import '@fontsource/barlow/400.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import { Route, Routes } from 'react-router'
import { Exigir, NaoEncontrada, PaginaClientes, PaginaEntrar, Painel, iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { Estoque, Veiculos } from './Cadastros'
import { Conta, Inicio, PaginaOrcamento } from './Cliente'
import { Orcamentos } from './Orcamentos'
import { Ordens } from './Ordens'
import { semente } from './dados'
import './oficina.css'

const m = config.modulos
void iniciar(config, semente, (
  <Routes>
    <Route path="/" element={<Inicio />} /><Route path="/entrar" element={<PaginaEntrar permitirCadastro={m.areaCliente} />} /><Route path="/orcamento" element={<PaginaOrcamento />} />{m.areaCliente && <Route path="/conta" element={<Exigir><Conta /></Exigir>} />}
    <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[{ para: '/painel', rotulo: 'Ordens', icone: 'ferramenta' }, { para: '/painel/orcamentos', rotulo: 'Orçamentos', icone: 'documento' }, { para: '/painel/clientes', rotulo: 'Clientes', icone: 'clientes', ligado: m.clientes }, { para: '/painel/veiculos', rotulo: 'Veículos', icone: 'carro' }, { para: '/painel/estoque', rotulo: 'Estoque', icone: 'caixa', ligado: m.estoque }]} /></Exigir>}>
      <Route index element={<Ordens />} /><Route path="orcamentos" element={<Orcamentos />} />{m.clientes && <Route path="clientes" element={<PaginaClientes exportar={m.exportacao} />} />}<Route path="veiculos" element={<Veiculos />} />{m.estoque && <Route path="estoque" element={<Estoque />} />}
    </Route><Route path="*" element={<NaoEncontrada />} />
  </Routes>
))
