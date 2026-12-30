import { useState } from 'react'
import { dataBR, instanteBR, nomesOrdem, proximasSituacoes, reais, semAcento, type Ordem, type Peca, type SituacaoOrdem } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, Confirmar, Exportar, Indicador, Modal, Titulo, useApp, useColecao, useTarefa } from '@pf/core'
import { Link } from 'react-router'
import { config } from '../cliente.config'
import { Etapas, Itens, Placa, ultimaMudanca } from './pecas'

const colunas: SituacaoOrdem[] = ['aberta', 'em_execucao', 'pronta']
const acoes: Partial<Record<SituacaoOrdem, string>> = { em_execucao: 'Iniciar serviço', pronta: 'Marcar como pronta', entregue: 'Entregar ao cliente', cancelada: 'Cancelar ordem' }
export function Ordens() {
  const { itens, carregando, erro } = useColecao<Ordem>('ordens')
  const pecas = useColecao<Peca>('pecas', [], config.modulos.estoque)
  const [busca, setBusca] = useState('')
  const [aberta, setAberta] = useState('')
  const [encerradas, setEncerradas] = useState(false)
  const b = semAcento(busca).replace('-', '')
  const lista = itens.filter((o) => semAcento(`${o.numero} ${o.cliente} ${o.veiculo} ${o.placa}`).includes(b)).sort((x, y) => (x.previsao || '9').localeCompare(y.previsao || '9') || x.numero - y.numero)
  const mes = new Date().toLocaleDateString('en-CA', { timeZone: config.fuso }).slice(0, 7)
  const entregues = itens.filter((o) => o.situacao === 'entregue' && ultimaMudanca(o).startsWith(mes))
  const baixas = pecas.itens.filter((p) => p.ativo && p.quantidade <= p.minimo)
  const fim = lista.filter((o) => !colunas.includes(o.situacao)).sort((x, y) => ultimaMudanca(y).localeCompare(ultimaMudanca(x)))
  const o = itens.find((x) => x.id === aberta)
  return (
    <><Titulo acoes={config.modulos.exportacao && <Exportar nome="ordens" itens={lista} colunas={[{ titulo: 'Número', valor: (x) => x.numero, largura: 10 }, { titulo: 'Cliente', valor: (x) => x.cliente, largura: 26 }, { titulo: 'Veículo', valor: (x) => x.veiculo, largura: 26 }, { titulo: 'Placa', valor: (x) => x.placa, largura: 12 }, { titulo: 'Situação', valor: (x) => nomesOrdem[x.situacao] }, { titulo: 'Mecânico', valor: (x) => x.mecanico }, { titulo: 'Previsão', valor: (x) => (x.previsao ? dataBR(x.previsao) : '') }, { titulo: 'Total (R$)', valor: (x) => x.total / 100 }]} />}>Ordens de serviço</Titulo>
      {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <>
        <div className="grade" style={{ '--min': '11rem' } as never}><Indicador rotulo="Na oficina" valor={itens.filter((x) => colunas.includes(x.situacao)).length} /><Indicador rotulo="Entregues no mês" valor={entregues.length} detalhe={reais(entregues.reduce((s, x) => s + x.total, 0))} />
          {config.modulos.estoque && <Indicador rotulo="Peças no mínimo" valor={<Link to="/painel/estoque">{baixas.length}</Link>} detalhe={baixas.length ? baixas.map((p) => p.nome).slice(0, 2).join(', ') : 'Estoque em dia'} />}</div>
        <Campo rotulo="Buscar por placa, cliente ou número" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="quadro">{colunas.map((s) => { const l = lista.filter((x) => x.situacao === s); return <section key={s} aria-label={nomesOrdem[s]}><h2>{nomesOrdem[s]} <span>{l.length}</span></h2>{l.length ? l.map((x) => <CartaoOrdem key={x.id} o={x} aoAbrir={() => setAberta(x.id)} />) : <p className="suave">Nenhuma ordem.</p>}</section> })}</div>
        <section className="pilha"><Botao variante="secundario" aria-expanded={encerradas} onClick={() => setEncerradas(!encerradas)}>{encerradas ? 'Esconder' : 'Mostrar'} encerradas ({fim.length})</Botao>{encerradas && <div className="grade">{fim.map((x) => <CartaoOrdem key={x.id} o={x} aoAbrir={() => setAberta(x.id)} />)}</div>}</section>
      </>}
      {o && <Detalhe key={o.id} o={o} aoFechar={() => setAberta('')} />}</>
  )
}
const CartaoOrdem = ({ o, aoAbrir }: { o: Ordem; aoAbrir: () => void }) => (
  <button type="button" className={`os ${o.situacao}`} onClick={aoAbrir}><span className="os-topo"><Placa placa={o.placa} /><span>OS {o.numero}</span></span><b>{o.veiculo}</b><span>{o.cliente}</span><span className="os-queixa">{o.queixa}</span>
    <span className="os-pe"><span>{o.situacao === 'entregue' || o.situacao === 'cancelada' ? nomesOrdem[o.situacao] : o.mecanico || 'Sem mecânico'}</span><span>{o.previsao && o.situacao !== 'entregue' ? `até ${dataBR(o.previsao).slice(0, 5)}` : reais(o.total)}</span></span></button>
)
function Detalhe({ o, aoFechar }: { o: Ordem; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ mecanico: o.mecanico, previsao: o.previsao, recado: o.recado })
  const [cancelar, setCancelar] = useState(false)
  const editavel = o.situacao !== 'entregue' && o.situacao !== 'cancelada'
  const mudar = (situacao: SituacaoOrdem) => rodar(() => backend.executar('oficina.mudarSituacao', { id: o.id, situacao }), `OS ${o.numero}: ${nomesOrdem[situacao].toLowerCase()}.`)
  return (
    <><Modal titulo={`OS ${o.numero}`} aoFechar={aoFechar} largo><div className="pilha detalhe">
      <div className="linha"><Placa placa={o.placa} grande /><div><h3>{o.veiculo}</h3><p>{o.cliente}</p></div></div><Etapas situacao={o.situacao} /><p><b>Relato:</b> {o.queixa}</p>
      <Itens itens={o.itens} total={o.total} desconto={o.itens.reduce((s, i) => s + i.quantidade * i.valor, 0) - o.total} />
      {editavel ? <form onSubmit={(e) => { e.preventDefault(); void rodar(() => backend.executar('oficina.atualizarOrdem', { id: o.id, ...d }), 'Ordem atualizada.') }}>
        <div className="grade" style={{ '--min': '12rem' } as never}><Campo rotulo="Mecânico" maxLength={60} value={d.mecanico} onChange={(e) => setD({ ...d, mecanico: e.target.value })} /><Campo rotulo="Previsão" type="date" value={d.previsao} onChange={(e) => setD({ ...d, previsao: e.target.value })} /></div>
        <AreaTexto rotulo="Recado para o cliente" dica="Aparece na área do cliente." rows={2} maxLength={400} value={d.recado} onChange={(e) => setD({ ...d, recado: e.target.value })} /><div><Botao type="submit" variante="secundario" ocupado={ocupado}>Salvar dados</Botao></div></form> : <ul className="historico">{o.historico.map((h) => <li key={h.em}>{instanteBR(h.em)}: {nomesOrdem[h.situacao]}</li>)}</ul>}
      {o.situacao === 'aberta' && config.modulos.estoque && <p className="suave">Ao iniciar, as peças saem do estoque.</p>}
      {editavel && <div className="linha">{proximasSituacoes[o.situacao].map((s) => <Botao key={s} variante={s === 'cancelada' || (o.situacao === 'pronta' && s === 'em_execucao') ? 'discreto' : 'primario'} ocupado={ocupado} onClick={() => (s === 'cancelada' ? setCancelar(true) : void mudar(s))}>{o.situacao === 'pronta' && s === 'em_execucao' ? 'Voltar para execução' : acoes[s]}</Botao>)}</div>}
    </div></Modal>
      {cancelar && <Confirmar titulo="Cancelar ordem" acao="Cancelar ordem" ocupado={ocupado} aoFechar={() => setCancelar(false)} aoConfirmar={async () => { await mudar('cancelada'); setCancelar(false) }}><p>{o.baixado ? 'As peças desta ordem voltam para o estoque.' : 'Nenhuma peça saiu do estoque ainda.'} Isso não pode ser desfeito.</p></Confirmar>}</>
  )
}
