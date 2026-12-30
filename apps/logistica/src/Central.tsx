import { useState } from 'react'
import { dataBR, instanteBR, nomesEntrega, porOrdem, semAcento, type Comprovante, type Entrega, type Entregador, type Ponto, type Posicao } from '@pf/dominio'
import { Botao, Campo, Carregando, Cartao, Confirmar, Etiqueta, Exportar, Indicador, Marcar, Modal, Selecao, Tabela, Titulo, useApp, useColecao, useTarefa } from '@pf/core'
import { config, mapa } from '../cliente.config'
import { dentro } from './cidade'
import { PainelGps } from './gps'
import { Mapa, ficticio } from './Mapa'
import { EtiquetaEntrega, Paradas, cores, quando } from './Paradas'

const aberta = (e: Entrega) => e.situacao === 'pendente' || e.situacao === 'em_rota'
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: config.fuso })
const diaDe = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: config.fuso })
const porNome = (a: Entregador, b: Entregador) => a.nome.localeCompare(b.nome, 'pt-BR')
function Atribuir({ e, entregadores }: { e: Entrega; entregadores: Entregador[] }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  return <Selecao rotulo="Entregador" aria-label={`Entregador de ${e.cliente}`} disabled={ocupado} opcoes={[['', 'Ninguém'], ...entregadores.filter((x) => x.ativo || x.id === e.entregadorId).map((x) => [x.id, x.nome] as const)]} value={e.entregadorId} onChange={(x) => rodar(() => backend.executar('logistica.atribuir', { entregaId: e.id, entregadorId: x.target.value }), 'Entregador alterado.')} />
}
export function Rotas() {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const entregas = useColecao<Entrega>('entregas'); const quem = useColecao<Entregador>('entregadores'); const pos = useColecao<Posicao>('posicoes')
  const [foco, setFoco] = useState('')
  const erro = entregas.erro ?? quem.erro ?? pos.erro
  const entregadores = [...quem.itens].sort(porNome); const cor = (id: string) => cores[entregadores.findIndex((e) => e.id === id) % cores.length] ?? '#69543f'
  const soltas = entregas.itens.filter((e) => e.situacao === 'pendente' && !e.entregadorId).sort(porOrdem)
  const grupos = entregadores.map((e) => ({ e, rota: entregas.itens.filter((x) => x.entregadorId === e.id && aberta(x)).sort(porOrdem), p: pos.itens.find((x) => x.id === e.id && (!ficticio || dentro(x))) })).filter((g) => g.e.ativo)
  const visiveis = grupos.filter((g) => !foco || g.e.id === foco); const ponto = ({ lat, lng }: Ponto) => ({ lat, lng })
  const doDia = entregas.itens.filter((e) => diaDe(e.historico.at(-1)!.em) === hoje())
  return (
    <><Titulo>Rotas</Titulo>{erro ? <p className="erro">{erro}</p> : entregas.carregando || quem.carregando ? <Carregando /> : <>
      <div className="grade" style={{ '--min': '9.5rem' } as never}><Indicador rotulo="Em rota" valor={entregas.itens.filter((e) => e.situacao === 'em_rota').length} /><Indicador rotulo="Sem entregador" valor={soltas.length} /><Indicador rotulo="Entregues hoje" valor={doDia.filter((e) => e.situacao === 'entregue').length} /><Indicador rotulo="Não entregues" valor={entregas.itens.filter((e) => e.situacao === 'ocorrencia').length} /></div>
      <div className="central"><Mapa className="grande" rotulo="Mapa das rotas" base enquadrar={foco || 'todos'} pinos={[...visiveis.flatMap((g) => g.rota.map((x, i) => ({ id: x.id, ponto: ponto(x), texto: String(i + 1), cor: cor(g.e.id), dica: `${x.cliente}, ${g.e.nome}` }))), ...(foco ? [] : soltas.map((x) => ({ id: x.id, ponto: ponto(x), texto: '?', cor: '#69543f', dica: `${x.cliente}, sem entregador` })))]}
        rotas={visiveis.filter((g) => g.rota.length).map((g) => ({ cor: cor(g.e.id), pontos: [g.p ? ponto(g.p) : mapa.base, ...g.rota.map(ponto)] }))} veiculos={visiveis.flatMap((g) => (g.p ? [{ id: g.e.id, ponto: ponto(g.p), nome: g.e.nome, cor: cor(g.e.id) }] : []))} />
        <div className="rotas">{grupos.map(({ e, rota, p }) => { const emRota = rota.some((x) => x.situacao === 'em_rota'); const aberto = foco === e.id; return (
          <section key={e.id} className={aberto ? 'rota aberta' : 'rota'} style={{ '--cor': cor(e.id) } as never}><button type="button" className="rota-topo" aria-expanded={aberto} onClick={() => setFoco(aberto ? '' : e.id)}><span><b>{e.nome}</b><span>{rota.length} {rota.length === 1 ? 'parada' : 'paradas'}{p && `, posição ${quando(p.em)}`}</span></span><Etiqueta tom={emRota ? 'info' : 'neutro'}>{emRota ? 'Em rota' : rota.length ? 'Pronta' : 'Livre'}</Etiqueta></button>
            {aberto && (rota.length ? <div className="pilha"><Paradas entregadorId={e.id} rota={rota} inicio={p} />{rota.some((x) => x.situacao === 'pendente') && <div><Botao ocupado={ocupado} onClick={() => rodar(() => backend.executar('logistica.iniciarRota', { entregadorId: e.id }), 'Rota iniciada.')}>Iniciar rota</Botao></div>}{backend.demo && <PainelGps entregador={e} emRota={emRota} />}</div> : <p className="suave">Nenhuma entrega aberta.</p>)}</section>) })}
          {soltas.length > 0 && <section className="rota aberta" style={{ '--cor': '#69543f' } as never}><h2>Sem entregador</h2>{soltas.map((x) => <div key={x.id} className="solta"><div><strong>{x.cliente}</strong><span>{x.endereco}</span></div><Atribuir e={x} entregadores={entregadores} /></div>)}</section>}</div></div></>}</>
  )
}

export function Entregas() {
  const { itens, carregando, erro } = useColecao<Entrega>('entregas'); const quem = useColecao<Entregador>('entregadores')
  const [busca, setBusca] = useState(''); const [filtro, setFiltro] = useState(''); const [editar, setEditar] = useState<Entrega | 'nova' | null>(null); const [id, setId] = useState('')
  const lista = itens.filter((e) => (!filtro || e.situacao === filtro) && semAcento(`${e.numero} ${e.cliente} ${e.endereco} ${e.codigo} ${e.entregador}`).includes(semAcento(busca))).sort((a, b) => b.numero - a.numero)
  const ver = itens.find((e) => e.id === id)
  return (
    <><Titulo acoes={<>{config.modulos.exportacao && <Exportar nome="entregas" itens={lista} colunas={[{ titulo: 'Número', valor: (e) => e.numero, largura: 10 }, { titulo: 'Código', valor: (e) => e.codigo }, { titulo: 'Criada', valor: (e) => dataBR(diaDe(e.criadoEm)) }, { titulo: 'Cliente', valor: (e) => e.cliente, largura: 26 }, { titulo: 'Endereço', valor: (e) => e.endereco, largura: 34 }, { titulo: 'Entregador', valor: (e) => e.entregador }, { titulo: 'Situação', valor: (e) => nomesEntrega[e.situacao] }, { titulo: 'Última mudança', valor: (e) => instanteBR(e.historico.at(-1)!.em) }, { titulo: 'Motivo', valor: (e) => e.motivo, largura: 30 }]} />}<Botao icone="mais" onClick={() => setEditar('nova')}>Nova entrega</Botao></>}>Entregas</Titulo>
      <Cartao><div className="grade" style={{ '--min': '13rem' } as never}><Campo rotulo="Buscar por cliente, endereço ou código" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /><Selecao rotulo="Situação" opcoes={[['', 'Todas'], ...Object.entries(nomesEntrega)]} value={filtro} onChange={(e) => setFiltro(e.target.value)} /></div>
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Entregas" itens={lista} vazio="Nenhuma entrega encontrada." colunas={[{ titulo: 'Número', celula: (e) => <strong>{e.numero}</strong> }, { titulo: 'Cliente', celula: (e) => e.cliente }, { titulo: 'Endereço', celula: (e) => e.endereco }, { titulo: 'Entregador', celula: (e) => e.entregador || '—' }, { titulo: 'Situação', celula: (e) => <EtiquetaEntrega s={e.situacao} /> }]} acoes={(e) => <Botao variante="discreto" onClick={() => setId(e.id)}>Abrir</Botao>} />}</Cartao>
      {ver && <Detalhe e={ver} entregadores={[...quem.itens].sort(porNome)} aoFechar={() => setId('')} aoEditar={() => { setId(''); setEditar(ver) }} />}{editar && <FormEntrega e={editar === 'nova' ? undefined : editar} aoFechar={() => setEditar(null)} aoSalvar={(x) => { setEditar(null); setId(x) }} />}</>
  )
}
function Detalhe({ e, entregadores, aoFechar, aoEditar }: { e: Entrega; entregadores: Entregador[]; aoFechar: () => void; aoEditar: () => void }) {
  const { backend, avisar } = useApp(); const { ocupado, rodar } = useTarefa(); const [cancelar, setCancelar] = useState(false)
  const prova = useColecao<Comprovante>('comprovantes', [['entregaId', '==', e.id]], e.temComprovante).itens[0]
  const link = `${location.origin}${import.meta.env.BASE_URL}rastreio?codigo=${e.codigo}`
  const copiar = async () => { try { await navigator.clipboard.writeText(link); avisar('Link copiado.') } catch { avisar(`Não foi possível copiar. O link é ${link}`, 'erro') } }
  return (
    <><Modal titulo={`Entrega ${e.numero}`} aoFechar={aoFechar}><div className="pilha"><div className="linha"><EtiquetaEntrega s={e.situacao} /><span>Código <strong>{e.codigo}</strong></span></div><p><strong>{e.cliente}</strong><br />{e.endereco}{e.telefone && <><br />{e.telefone}</>}</p>{e.observacao && <p>{e.observacao}</p>}{e.motivo && <p><b>Motivo:</b> {e.motivo}</p>}
      {e.situacao === 'pendente' ? <Atribuir e={e} entregadores={entregadores} /> : e.entregador && <p>Entregador: {e.entregador}</p>}
      {prova && <section className="prova"><h3>Comprovante</h3><p>Recebido por {prova.nome}, em {instanteBR(prova.em)}.</p><img src={prova.assinatura} alt={`Assinatura de ${prova.nome}`} />{prova.foto && <img src={prova.foto} alt="Foto da entrega" />}</section>}
      <ul className="historico">{e.historico.map((h) => <li key={h.em + h.situacao}><b>{nomesEntrega[h.situacao]}</b><time>{instanteBR(h.em)}</time></li>)}</ul>
      <div className="linha">{config.modulos.rastreioPublico && <Botao variante="secundario" onClick={copiar}>Copiar link de rastreio</Botao>}{e.situacao === 'pendente' && <Botao variante="secundario" icone="editar" onClick={aoEditar}>Editar</Botao>}{e.situacao === 'ocorrencia' && <Botao ocupado={ocupado} onClick={() => rodar(() => backend.executar('logistica.reabrir', { id: e.id }), 'Entrega reaberta.')}>Tentar de novo</Botao>}{!['entregue', 'cancelada'].includes(e.situacao) && <Botao variante="discreto" onClick={() => setCancelar(true)}>Cancelar entrega</Botao>}</div></div></Modal>
      {cancelar && <Confirmar titulo="Cancelar entrega" acao="Cancelar entrega" ocupado={ocupado} aoFechar={() => setCancelar(false)} aoConfirmar={async () => { await rodar(() => backend.executar('logistica.cancelar', { id: e.id }), 'Entrega cancelada.'); setCancelar(false) }}><p>Cancelar a entrega de {e.cliente}? Isso não pode ser desfeito.</p></Confirmar>}</>
  )
}
const lerPonto = (t: string): Ponto | null => { const m = t.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/); return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null }
function FormEntrega({ e, aoFechar, aoSalvar }: { e?: Entrega; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  const { backend, avisar } = useApp(); const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ cliente: e?.cliente ?? '', telefone: e?.telefone ?? '', endereco: e?.endereco ?? '', observacao: e?.observacao ?? '' }); const [local, setLocal] = useState(e ? `${e.lat.toFixed(6)}, ${e.lng.toFixed(6)}` : '')
  const p = (k: keyof typeof d) => ({ value: d[k], onChange: (x: { target: { value: string } }) => setD({ ...d, [k]: x.target.value }) }); const ponto = lerPonto(local)
  const salvar = async () => { if (!ponto) { avisar('Marque o local no mapa.', 'erro'); return } const r = await rodar(() => backend.executar('logistica.salvarEntrega', { ...(e && { id: e.id }), ...d, ponto }), 'Entrega salva.'); if (r) aoSalvar(r.id) }
  return (
    <Modal titulo={e ? `Editar entrega ${e.numero}` : 'Nova entrega'} aoFechar={aoFechar} largo><form onSubmit={(x) => { x.preventDefault(); void salvar() }}><div className="grade"><Campo rotulo="Cliente" required {...p('cliente')} /><Campo rotulo="Telefone (opcional)" type="tel" {...p('telefone')} /></div><Campo rotulo="Endereço" required {...p('endereco')} />
      <div className="escolher-local"><span>Local da entrega: toque no mapa para marcar.</span><Mapa rotulo="Escolher local" base enquadrar="" pinos={ponto ? [{ id: 'x', ponto, texto: '★', cor: '#a83a0e' }] : []} aoClicar={(x) => setLocal(`${x.lat.toFixed(6)}, ${x.lng.toFixed(6)}`)} /></div>
      <Campo rotulo="Latitude e longitude" required placeholder={`${mapa.base.lat}.001, ${mapa.base.lng}.001`} value={local} onChange={(x) => setLocal(x.target.value)} erro={local && !ponto ? 'Use o formato latitude, longitude.' : undefined} dica="Preenchido pelo mapa. Também pode ser digitado." /><Campo rotulo="Observação (opcional)" maxLength={300} {...p('observacao')} /><div><Botao type="submit" ocupado={ocupado}>Salvar entrega</Botao></div></form></Modal>
  )
}

export function Entregadores() {
  const { itens, carregando, erro } = useColecao<Entregador>('entregadores'); const [editar, setEditar] = useState<Entregador | 'novo' | null>(null)
  return (
    <><Titulo acoes={<Botao icone="mais" onClick={() => setEditar('novo')}>Novo entregador</Botao>}>Entregadores</Titulo><Cartao>{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Entregadores" itens={[...itens].sort(porNome)} vazio="Nenhum entregador cadastrado." colunas={[{ titulo: 'Nome', celula: (e) => <strong>{e.nome}</strong> }, { titulo: 'Telefone', celula: (e) => e.telefone }, { titulo: 'Veículo', celula: (e) => e.veiculo }, { titulo: 'Conta', celula: (e) => (e.uid ? 'Ligada' : 'Sem conta') }, { titulo: 'Situação', celula: (e) => <Etiqueta tom={e.ativo ? 'bom' : 'neutro'}>{e.ativo ? 'Ativo' : 'Inativo'}</Etiqueta> }]} acoes={(e) => <Botao variante="discreto" icone="editar" onClick={() => setEditar(e)}>Editar</Botao>} />}</Cartao>
      {editar && <FormEntregador e={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} />}</>
  )
}
function FormEntregador({ e, aoFechar }: { e?: Entregador; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: e?.nome ?? '', telefone: e?.telefone ?? '', veiculo: e?.veiculo ?? '', uid: e?.uid ?? '', ativo: e?.ativo ?? true })
  const p = (k: 'nome' | 'telefone' | 'veiculo' | 'uid') => ({ value: d[k], onChange: (x: { target: { value: string } }) => setD({ ...d, [k]: x.target.value }) })
  return <Modal titulo={e ? 'Editar entregador' : 'Novo entregador'} aoFechar={aoFechar}><form onSubmit={async (x) => { x.preventDefault(); if (await rodar(() => backend.executar('logistica.salvarEntregador', { ...(e && { id: e.id }), ...d }), 'Entregador salvo.')) aoFechar() }}><Campo rotulo="Nome" required {...p('nome')} /><Campo rotulo="Telefone" type="tel" required {...p('telefone')} /><Campo rotulo="Veículo" required {...p('veiculo')} /><Campo rotulo="Código da conta (opcional)" maxLength={128} dica="Liga o cadastro ao acesso da pessoa. Ela vê o código ao entrar pela primeira vez." {...p('uid')} /><Marcar rotulo="Ativo" checked={d.ativo} onChange={(x) => setD({ ...d, ativo: x.target.checked })} /><div><Botao type="submit" ocupado={ocupado}>Salvar</Botao></div></form></Modal>
}
