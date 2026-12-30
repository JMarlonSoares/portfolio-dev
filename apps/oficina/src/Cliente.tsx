import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { dataBR, instanteBR, reais, type Orcamento, type OrcamentoPublico, type Ordem } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, Icone, Marca, Vazio, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { BotaoPdf, Etapas, EtiquetaOrcamento, Itens, Placa } from './pecas'

const m = config.modulos
export function Topo() {
  const { sessao, backend } = useApp()
  return <header className="topo"><Link to="/"><Marca /></Link><nav aria-label="Principal">{m.areaCliente && sessao?.papel !== 'admin' && <Link to="/conta">Meus serviços</Link>}{sessao?.papel === 'admin' && <Link to="/painel">Painel</Link>}{sessao ? <button type="button" onClick={() => backend.auth.sair()}>Sair</button> : <Link to="/entrar">Entrar</Link>}</nav></header>
}
export const Inicio = () => (
  <><Topo /><main className="inicio">
    <div><h1>{config.textos.chamada}</h1><p>{config.textos.explicacao}</p><div className="linha">{m.areaCliente && <Link className="botao primario" to="/conta">Ver meus serviços</Link>}<Link className="botao secundario" to="/painel">Área da oficina</Link></div></div>
    <figure><Placa placa="ZZZ7C89" grande /><Etapas situacao="em_execucao" /><figcaption>Exemplo de acompanhamento</figcaption></figure>
    <address><span><Icone nome="mapa" />{config.contatos.endereco}</span><span><Icone nome="agenda" />{config.contatos.horario}</span></address>
  </main></>
)

export function Conta() {
  const { sessao } = useApp()
  const email = sessao?.email ?? ''
  const pronto = !!sessao?.emailVerificado && !!email
  const orc = useColecao<Orcamento>('orcamentos', [['clienteEmail', '==', email], ['visivel', '==', true]], pronto)
  const os = useColecao<Ordem>('ordens', [['clienteEmail', '==', email]], pronto)
  const ordens = [...os.itens].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  const orcamentos = orc.itens.filter((o) => o.situacao !== 'aprovado').sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  return (
    <><Topo /><main className="miolo pilha"><h1>Olá, {sessao?.nome}</h1>
      {!pronto ? <Vazio titulo="Confirme seu e-mail para ver seus serviços."><p>Abra a mensagem de confirmação que enviamos e entre de novo.</p></Vazio> : orc.erro || os.erro ? <p className="erro">{orc.erro ?? os.erro}</p> : orc.carregando || os.carregando ? <Carregando />
        : !ordens.length && !orcamentos.length ? <Vazio titulo="Ainda não há serviços neste e-mail."><p>Use o mesmo e-mail que você informou à oficina.</p></Vazio> : <>
          {orcamentos.length > 0 && <section className="pilha"><h2>Orçamentos</h2>{orcamentos.map((o) => <article key={o.id} className="cartao servico"><header><Placa placa={o.placa} /><div><h3>{o.veiculo}</h3><p>{o.queixa}</p></div><EtiquetaOrcamento s={o.situacao} /></header>
            <footer><strong>{reais(o.total)}</strong><Link className={`botao ${o.situacao === 'enviado' ? 'primario' : 'secundario'}`} to={`/orcamento#${o.token}`}>{o.situacao === 'enviado' ? 'Ver e responder' : 'Ver orçamento'}</Link></footer></article>)}</section>}
          {ordens.length > 0 && <section className="pilha"><h2>Serviços</h2>{ordens.map((o) => <article key={o.id} className="cartao servico"><header><Placa placa={o.placa} /><div><h3>{o.veiculo}</h3><p>{o.queixa}</p></div></header><Etapas situacao={o.situacao} />
            {o.recado && <p className="recado"><b>Recado da oficina:</b> {o.recado}</p>}{o.previsao && !['entregue', 'cancelada'].includes(o.situacao) && <p>Previsão: {dataBR(o.previsao)}</p>}<details><summary>Itens e datas</summary><Itens itens={o.itens} total={o.total} desconto={o.itens.reduce((s, i) => s + i.quantidade * i.valor, 0) - o.total} />
              <ul className="historico">{o.historico.map((h) => <li key={h.em}>{instanteBR(h.em)}: {({ aberta: 'aprovada', em_execucao: 'serviço em execução', pronta: 'pronta para retirar', entregue: 'entregue', cancelada: 'cancelada' })[h.situacao]}</li>)}</ul></details></article>)}</section>}</>}
    </main></>
  )
}

export function PaginaOrcamento() {
  const { backend, sessao } = useApp()
  const token = useLocation().hash.slice(1)
  const [r, setR] = useState<{ o?: OrcamentoPublico; erro?: string }>({})
  const [nome, setNome] = useState<string | null>(null)
  const [motivo, setMotivo] = useState('')
  const [recusar, setRecusar] = useState(false)
  const { ocupado, rodar } = useTarefa()
  const carregar = useCallback(async () => {
    try { setR({ o: await backend.executar('oficina.verOrcamento', { token }) }) } catch (e) { setR({ erro: token ? (e as Error).message : 'O link está incompleto. Abra o endereço inteiro que a oficina enviou.' }) }
  }, [backend, token])
  useEffect(() => { void carregar() }, [carregar])
  const { o, erro } = r
  const assinado = nome ?? (sessao?.papel === 'cliente' ? sessao.nome : '')
  const responder = async (aprovar: boolean) => { if (await rodar(() => backend.executar('oficina.responderOrcamento', { token, aprovar, nome: assinado, motivo: aprovar ? '' : motivo }), aprovar ? 'Orçamento aprovado.' : 'Resposta enviada.')) await carregar() }
  return (
    <><Topo /><main className="miolo orcamento">{erro ? <Vazio titulo={erro}><Link to="/">Ir para o início</Link></Vazio> : !o ? <Carregando /> : <>
      <header><Placa placa={o.placa} grande /><div><h1>Orçamento {o.numero}</h1><p>{o.veiculo}, de {o.cliente}</p></div><BotaoPdf o={o} /></header>
      <section className="cartao"><p><b>Relato:</b> {o.queixa}</p><Itens itens={o.itens} desconto={o.desconto} total={o.total} />{o.observacoes && <p className="suave">{o.observacoes}</p>}</section>
      {o.situacao === 'aprovado' ? <section className="cartao resultado sim"><h2>Aprovado em {instanteBR(o.respondidoEm)}</h2><p>A oficina já pode começar o serviço.{m.areaCliente && <> Acompanhe em <Link to="/conta">Meus serviços</Link>.</>}</p></section>
        : o.situacao === 'recusado' ? <section className="cartao resultado"><h2>Recusado em {instanteBR(o.respondidoEm)}</h2><p>Se mudar de ideia, peça um novo orçamento à oficina.</p></section>
          : <form className="cartao" onSubmit={(e) => { e.preventDefault(); void responder(!recusar) }}><h2>{o.vencido ? 'Este orçamento venceu' : recusar ? 'Recusar orçamento' : 'Sua resposta'}</h2>
            {o.vencido ? <p>A validade era {dataBR(o.validade)}. Peça um novo à oficina.</p> : <><p>Válido até {dataBR(o.validade)}.</p><Campo rotulo="Seu nome" required minLength={3} autoComplete="name" value={assinado} onChange={(e) => setNome(e.target.value)} />
              {recusar && <AreaTexto rotulo="Motivo (opcional)" rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />}
              <div className="linha">{recusar ? <><Botao type="submit" variante="perigo" ocupado={ocupado}>Confirmar recusa</Botao><Botao variante="secundario" onClick={() => setRecusar(false)}>Voltar</Botao></> : <><Botao type="submit" ocupado={ocupado}>Aprovar {reais(o.total)}</Botao><Botao variante="secundario" onClick={() => setRecusar(true)}>Recusar</Botao></>}</div></>}</form>}
    </>}</main></>
  )
}
