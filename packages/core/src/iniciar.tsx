import { Component, StrictMode, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link } from 'react-router'
import type { Backend } from './backend/tipos'
import { criarBackendDemo, type Semente } from './backend/demo'
import { aplicarTema, type ConfigCliente } from './config'
import { Provedor, useApp } from './contexto'
import { Botao, Confirmar, Vazio } from './ui/basicos'

class Protecao extends Component<{ children: ReactNode }, { falhou: boolean }> {
  override state = { falhou: false }
  static getDerivedStateFromError() { return { falhou: true } }
  override render() {
    return this.state.falhou
      ? <main className="miolo"><Vazio titulo="Esta tela encontrou um erro."><Botao onClick={() => location.reload()}>Recarregar</Botao></Vazio></main>
      : this.props.children
  }
}

export function FaixaDemo() {
  const { backend, avisar } = useApp()
  const [aberto, setAberto] = useState(false)
  if (!backend.demo) return null
  return (
    <div className="faixa-demo">
      <span><strong>Demo</strong> com dados fictícios</span>
      <span className="linha">
        <button type="button" onClick={() => setAberto(true)}>Restaurar dados</button>
        <a href={import.meta.env.VITE_PORTFOLIO || '../'}>Portfólio</a>
      </span>
      {aberto && <Confirmar titulo="Restaurar dados" acao="Restaurar" aoFechar={() => setAberto(false)}
        aoConfirmar={() => { backend.demo!.restaurar(); setAberto(false); avisar('Dados de demonstração restaurados.') }}>
        <p>Tudo o que você criou ou mudou nesta demonstração será apagado deste navegador, e você sairá da conta.</p></Confirmar>}
    </div>
  )
}
export const NaoEncontrada = () => <main className="miolo"><Vazio titulo="Página não encontrada."><Link to="/">Voltar ao início</Link></Vazio></main>

/** O GitHub Pages não conhece rotas de SPA: o 404.html guarda o endereço e volta para o sistema certo. */
export function recuperarRota() {
  try {
    const rota = sessionStorage.getItem('rota')
    sessionStorage.removeItem('rota')
    if (rota?.startsWith(import.meta.env.BASE_URL)) history.replaceState(null, '', rota)
  } catch { /* sem sessionStorage: abre a página inicial */ }
  // As pastas do servidor terminam em barra; as rotas do sistema, não.
  const { pathname, search, hash } = location
  if (pathname !== import.meta.env.BASE_URL && pathname.endsWith('/')) history.replaceState(null, '', pathname.slice(0, -1) + search + hash)
}

export async function iniciar(config: ConfigCliente, semente: Semente, app: ReactNode) {
  aplicarTema(config)
  recuperarRota()
  const raiz = createRoot(document.getElementById('app')!)
  let backend: Backend
  try {
    backend = import.meta.env.VITE_MODO === 'producao'
      ? (await import('./backend/firebase')).criarBackendFirebase()
      : criarBackendDemo(config.id, semente, config.fuso)
  } catch (e) {
    raiz.render(<main className="miolo"><Vazio titulo="O sistema não pôde iniciar.">{e instanceof Error ? e.message : ''}</Vazio></main>)
    return
  }
  raiz.render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Provedor config={config} backend={backend}><FaixaDemo /><Protecao>{app}</Protecao></Provedor>
      </BrowserRouter>
    </StrictMode>,
  )
}
