import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'
import { instanteBR, type Contato as Mensagem } from '@pf/dominio'
import {
  Botao, Carregando, Cartao, Confirmar, Exigir, Exportar, Indicador, Marca, NaoEncontrada, PaginaEntrar, Painel, Selecao, Titulo, Vazio, useApp, useColecao, useTarefa,
} from '@pf/core'
import { useState } from 'react'
import { config, paginas } from '../cliente.config'
import { Abertura, Contato, Duvidas, Ir, Servicos, Sobre } from './secoes'

const m = config.modulos
function Moldura({ unica }: { unica: boolean }) {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const p = paginas.find((x) => x.caminho === pathname.replace(/(.)\/$/, '$1'))
    if (p) { document.title = p.titulo; document.querySelector('meta[name=description]')?.setAttribute('content', p.descricao) }
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  const itens: [string, string][] = [['servicos', 'Serviços'], ['sobre', 'Sobre'], ...(m.duvidas ? [['duvidas', 'Dúvidas'] as [string, string]] : []), ['contato', 'Contato']]
  return (
    <>
      <header className="topo"><div className="miolo">
        <Link to={unica && !m.paginaUnica ? '/pagina-unica' : '/'} aria-label={`${config.nome}, início`}><Marca /></Link>
        <nav aria-label="Principal">{itens.map(([p, r]) => unica ? <a key={p} href={`#${p}`}>{r}</a> : <NavLink key={p} to={`/${p}`}>{r}</NavLink>)}</nav>
      </div></header>
      <main><Outlet /></main>
      <footer className="rodape"><div className="miolo">
        <div><Marca /><p>{config.slogan}</p></div>
        <div className="linha">
          {!m.paginaUnica && (unica ? <Link to="/">Ver o site completo</Link> : <Link to="/pagina-unica">Ver a versão de página única</Link>)}
          {m.painel && <Link to="/painel">Painel</Link>}
        </div>
      </div></footer>
    </>
  )
}
const PaginaUnica = () => <><Abertura unica /><Servicos completo /><Sobre />{m.duvidas && <Duvidas />}<Contato /></>
const Inicio = () => <><Abertura unica={false} /><Servicos /><Sobre /><section className="chamada"><div className="miolo"><h2>Quer um olhar técnico no seu telhado?</h2><Ir unica={false} para="contato" className="botao secundario">{config.textos.botao}</Ir></div></section></>

const situacoes = [['novo', 'Novo'], ['em_andamento', 'Em andamento'], ['concluido', 'Concluído']] as const
function Mensagens() {
  const { backend } = useApp()
  const { itens, carregando, erro } = useColecao<Mensagem>('contatos')
  const { ocupado, rodar } = useTarefa()
  const [filtro, setFiltro] = useState('')
  const [excluir, setExcluir] = useState<Mensagem | null>(null)
  const lista = itens.filter((c) => !filtro || c.situacao === filtro).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  return (
    <>
      <Titulo texto="Pedidos enviados pelo formulário do site." acoes={m.exportacao && <Exportar itens={lista} nome="mensagens" colunas={[
        { titulo: 'Recebida em', valor: (c) => instanteBR(c.criadoEm) }, { titulo: 'Nome', valor: (c) => c.nome }, { titulo: 'E-mail', valor: (c) => c.email, largura: 30 },
        { titulo: 'Telefone', valor: (c) => c.telefone }, { titulo: 'Assunto', valor: (c) => c.assunto }, { titulo: 'Mensagem', valor: (c) => c.mensagem, largura: 60 },
        { titulo: 'Situação', valor: (c) => situacoes.find(([s]) => s === c.situacao)![1] }]} />}>Mensagens</Titulo>
      <div className="grade" style={{ '--min': '9rem' } as React.CSSProperties}>{situacoes.map(([s, r]) => <Indicador key={s} rotulo={r} valor={itens.filter((c) => c.situacao === s).length} />)}</div>
      <Selecao rotulo="Mostrar" vazio="Todas" opcoes={situacoes} value={filtro} onChange={(e) => setFiltro(e.target.value)} />
      {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : !lista.length ? <Vazio titulo="Nenhuma mensagem aqui." /> : lista.map((c) => (
        <Cartao key={c.id} titulo={c.assunto} acoes={<span className="suave">{instanteBR(c.criadoEm)}</span>}>
          <p>{c.mensagem}</p><p className="suave">{[c.nome, c.email, c.telefone].filter(Boolean).join(' · ')}</p>
          <div className="linha mensagem-acoes"><Selecao rotulo="Situação" opcoes={situacoes} value={c.situacao} disabled={ocupado}
            onChange={(e) => rodar(() => backend.executar('site.mudarSituacao', { id: c.id, situacao: e.target.value as Mensagem['situacao'] }), 'Situação atualizada.')} />
          <Botao variante="discreto" icone="lixo" onClick={() => setExcluir(c)}>Excluir</Botao></div>
        </Cartao>
      ))}
      {excluir && <Confirmar titulo="Excluir mensagem" acao="Excluir" ocupado={ocupado} aoFechar={() => setExcluir(null)}
        aoConfirmar={async () => { await rodar(() => backend.executar('site.excluirContato', { id: excluir.id }), 'Mensagem excluída.'); setExcluir(null) }}><p>Excluir a mensagem de <strong>{excluir.nome}</strong>?</p></Confirmar>}
    </>
  )
}
const pagina = (caminho: string, tela: ReactNode) => <Route path={caminho} element={tela} />
export function App() {
  return (
    <Routes>
      {m.paginaUnica ? <Route element={<Moldura unica />}>{pagina('/', <PaginaUnica />)}</Route> : (
        <Route element={<Moldura unica={false} />}>
          {pagina('/', <Inicio />)}{pagina('/servicos', <Servicos completo titulo="h1" />)}{pagina('/sobre', <Sobre titulo="h1" />)}
          {m.duvidas && pagina('/duvidas', <Duvidas titulo="h1" />)}{pagina('/contato', <Contato titulo="h1" />)}
        </Route>
      )}
      <Route element={<Moldura unica />}>{pagina('/pagina-unica', <PaginaUnica />)}</Route>
      {m.painel && <>
        <Route path="/entrar" element={<PaginaEntrar permitirCadastro={false} />} />
        <Route path="/painel" element={<Exigir papel="admin"><Painel itens={[{ para: '/painel', rotulo: 'Mensagens', icone: 'mensagem' }]} /></Exigir>}><Route index element={<Mensagens />} /></Route>
      </>}
      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  )
}
