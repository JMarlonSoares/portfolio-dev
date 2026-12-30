import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import { Route, Routes } from 'react-router'
import { Exigir, NaoEncontrada, PaginaEntrar, Painel, iniciar } from '@pf/core'
import { config } from '../cliente.config'
import { Catalogo, PaginaProduto } from './Vitrine'
import { Checkout, Conta, PaginaCarrinho } from './Compra'
import { Cupons, Pedidos, Produtos } from './Gerir'
import { Carrinho } from './carrinho'
import { semente } from './dados'
import './loja.css'

const m = config.modulos
void iniciar(config, semente, (
  <Carrinho><Routes>
    <Route path="/" element={<Catalogo />} /><Route path="/produto" element={<PaginaProduto />} /><Route path="/carrinho" element={<PaginaCarrinho />} /><Route path="/checkout" element={<Exigir><Checkout /></Exigir>} /><Route path="/conta" element={<Exigir><Conta /></Exigir>} /><Route path="/entrar" element={<PaginaEntrar />} />
    {m.painel && <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[{ para: '/painel', rotulo: 'Pedidos', icone: 'caixa' }, { para: '/painel/produtos', rotulo: 'Produtos', icone: 'painel' }, { para: '/painel/cupons', rotulo: 'Cupons', icone: 'cupom', ligado: m.cupons }]} /></Exigir>}><Route index element={<Pedidos />} /><Route path="produtos" element={<Produtos />} />{m.cupons && <Route path="cupons" element={<Cupons />} />}</Route>}
    <Route path="*" element={<NaoEncontrada />} />
  </Routes></Carrinho>
))
