import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { instanteBR, nomesEntrega, type Rastreio } from '@pf/dominio'
import { Botao, Campo, Carregando, Marca, Vazio, useApp } from '@pf/core'
import { config } from '../cliente.config'
import { MEIO, svgCidade } from './cidade'
import { codigoDemo } from './dados'
import { Mapa } from './Mapa'
import { quando } from './Paradas'

export function Topo() {
  const { sessao, backend } = useApp()
  return <header className="topo"><Link to="/"><Marca /></Link><nav aria-label="Principal">{sessao?.papel === 'admin' && <Link to="/painel">Painel</Link>}{sessao?.papel === 'entregador' && <Link to="/entregador">Minha rota</Link>}{sessao ? <button type="button" onClick={() => backend.auth.sair()}>Sair</button> : <Link to="/entrar">Entrar</Link>}</nav></header>
}
function Busca({ inicial = '' }: { inicial?: string }) {
  const [c, setC] = useState(inicial); const ir = useNavigate(); const { backend } = useApp()
  const buscar = (e: FormEvent) => { e.preventDefault(); void ir(`/rastreio?codigo=${encodeURIComponent(c.trim().toUpperCase().replace(/[\s-]/g, ''))}`) }
  return <form className="busca" onSubmit={buscar}><Campo rotulo="Código da entrega" required maxLength={14} autoCapitalize="characters" autoComplete="off" value={c} onChange={(e) => setC(e.target.value)} dica={backend.demo ? `Na demonstração, use ${codigoDemo}.` : undefined} /><Botao type="submit">Acompanhar</Botao></form>
}
const cidade = { __html: svgCidade() }
export const Inicio = () => (
  <><Topo /><main className="inicio"><svg className="fundo-cidade" viewBox={`-1500 -760 3000 1520`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-meio={MEIO.x} dangerouslySetInnerHTML={cidade} />
    <section><h1>{config.modulos.rastreioPublico ? config.textos.chamada : config.nome}</h1>{config.modulos.rastreioPublico ? <><p>{config.textos.explicacao}</p><Busca /></> : <p>{config.descricao}</p>}<p className="equipe">É da equipe? <Link to="/entrar">Entre na sua conta</Link></p></section></main></>
)
const passos = ['pendente', 'em_rota', 'entregue'] as const
export function PaginaRastreio() {
  const { backend } = useApp()
  const codigo = useSearchParams()[0].get('codigo') ?? ''
  const [r, setR] = useState<{ codigo: string; d?: Rastreio; erro?: string }>({ codigo: '' })
  const carregar = useCallback(async () => { if (codigo) try { setR({ codigo, d: await backend.executar('logistica.rastrear', { codigo }) }) } catch (e) { setR({ codigo, erro: (e as Error).message }) } }, [backend, codigo])
  useEffect(() => { void carregar() }, [carregar])
  const vivo = r.codigo === codigo ? r.d : undefined; const erro = r.codigo === codigo ? r.erro : undefined
  const acompanhar = vivo?.situacao === 'em_rota' || vivo?.situacao === 'pendente'
  // No demo os dados estão no navegador; em produção, consulta menos para respeitar o limite por hora.
  useEffect(() => { if (!acompanhar) return; const t = setInterval(() => { if (!document.hidden) void carregar() }, backend.demo ? 2000 : 90_000); return () => clearInterval(t) }, [acompanhar, carregar, backend.demo])
  return (
    <><Topo /><main className="miolo rastreio"><Busca key={codigo} inicial={codigo} />{!codigo ? <Vazio titulo="Digite um código para começar." /> : erro ? <Vazio titulo={erro} /> : !vivo ? <Carregando /> : <>
      <section className="situacao" aria-live="polite"><h1>{vivo.situacao === 'em_rota' ? (vivo.antes ? `Faltam ${vivo.antes} ${vivo.antes === 1 ? 'parada' : 'paradas'} antes da sua` : 'Você é a próxima parada') : { pendente: 'Preparando a sua entrega', entregue: 'Entregue', ocorrencia: 'Não conseguimos entregar', cancelada: 'Entrega cancelada' }[vivo.situacao]}</h1>
        <p>Entrega {vivo.numero}{vivo.entregador && `, com ${vivo.entregador} (${vivo.veiculo.toLowerCase()})`}</p>{vivo.situacao === 'ocorrencia' && <p>A central vai combinar uma nova tentativa. Fale com a gente: {config.contatos.telefone}.</p>}
        {passos.includes(vivo.situacao as 'pendente') && <ol className="passos">{passos.map((p, i) => <li key={p} className={i <= passos.indexOf(vivo.situacao as 'pendente') ? 'feito' : ''}>{nomesEntrega[p]}</li>)}</ol>}</section>
      {vivo.destino && <section>{vivo.posicao ? <p className="suave">Última posição: {quando(vivo.posicao.em)}.</p> : <p className="suave">Ainda não há posição recente do entregador.</p>}<Mapa rotulo="Mapa da entrega" enquadrar={vivo.posicao ? 'p' : 'd'} pinos={[{ id: 'd', ponto: vivo.destino, texto: '★', cor: '#4a2c14' }]} veiculos={vivo.posicao ? [{ id: 'v', ponto: vivo.posicao, nome: vivo.entregador, cor: '#4a2c14' }] : []} rotas={vivo.posicao ? [{ cor: '#4a2c14', pontos: [vivo.posicao, vivo.destino] }] : []} /></section>}
      <ul className="historico">{[...vivo.historico].reverse().map((h) => <li key={h.em + h.situacao}><b>{nomesEntrega[h.situacao]}</b><time>{instanteBR(h.em)}</time></li>)}</ul></>}</main></>
  )
}
