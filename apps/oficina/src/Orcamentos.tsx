import { useState } from 'react'
import { centavos, dataBR, reais, semAcento, somarDias, type Cliente, type ItemOrcamento, type Orcamento, type Peca, type Veiculo } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, Cartao, Confirmar, Exportar, FormCliente, Modal, Selecao, Tabela, Titulo, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { FormVeiculo } from './Cadastros'
import { BotaoPdf, EtiquetaOrcamento, Itens, Placa, linkOrcamento, tomOrcamento } from './pecas'

const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: config.fuso })
export function Orcamentos() {
  const { itens, carregando, erro } = useColecao<Orcamento>('orcamentos')
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  const [editar, setEditar] = useState<Orcamento | 'novo' | null>(null)
  const [id, setId] = useState('')
  const b = semAcento(busca).replace('-', '')
  const lista = itens.filter((o) => (!filtro || o.situacao === filtro) && semAcento(`${o.numero} ${o.cliente} ${o.veiculo} ${o.placa}`).includes(b)).sort((x, y) => y.numero - x.numero)
  const ver = itens.find((o) => o.id === id)
  return (
    <><Titulo acoes={<>{config.modulos.exportacao && <Exportar nome="orcamentos" itens={lista} colunas={[{ titulo: 'Número', valor: (o) => o.numero, largura: 10 }, { titulo: 'Data', valor: (o) => dataBR(o.criadoEm) }, { titulo: 'Cliente', valor: (o) => o.cliente, largura: 26 }, { titulo: 'Veículo', valor: (o) => o.veiculo, largura: 26 }, { titulo: 'Situação', valor: (o) => tomOrcamento[o.situacao][0] }, { titulo: 'Total (R$)', valor: (o) => o.total / 100 }]} />}
      <Botao icone="mais" onClick={() => setEditar('novo')}>Novo orçamento</Botao></>}>Orçamentos</Titulo>
      <Cartao><div className="grade" style={{ '--min': '13rem' } as never}><Campo rotulo="Buscar por placa, cliente ou número" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /><Selecao rotulo="Situação" opcoes={[['', 'Todas'], ...Object.entries(tomOrcamento).map(([k, [t]]) => [k, t] as const)]} value={filtro} onChange={(e) => setFiltro(e.target.value)} /></div>
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Orçamentos" itens={lista} vazio="Nenhum orçamento encontrado." colunas={[{ titulo: 'Número', celula: (o) => <strong>{o.numero}</strong> }, { titulo: 'Placa', celula: (o) => <Placa placa={o.placa} /> }, { titulo: 'Cliente', celula: (o) => o.cliente }, { titulo: 'Veículo', celula: (o) => o.veiculo }, { titulo: 'Situação', celula: (o) => <EtiquetaOrcamento s={o.situacao} /> }, { titulo: 'Total', celula: (o) => reais(o.total), direita: true }]}
          acoes={(o) => <Botao variante="discreto" onClick={() => setId(o.id)}>Abrir</Botao>} />}</Cartao>
      {ver && <Detalhe o={ver} aoFechar={() => setId('')} aoEditar={() => { setId(''); setEditar(ver) }} />}
      {editar && <FormOrcamento o={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} aoSalvar={(x) => { setEditar(null); setId(x) }} />}</>
  )
}
function Detalhe({ o, aoFechar, aoEditar }: { o: Orcamento; aoFechar: () => void; aoEditar: () => void }) {
  const { backend, avisar } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [excluir, setExcluir] = useState(false)
  const link = linkOrcamento(o.token)
  const copiar = async () => { try { await navigator.clipboard.writeText(link); avisar('Link copiado.') } catch { avisar('Não foi possível copiar. Selecione o link e copie.', 'erro') } }
  return (
    <><Modal titulo={`Orçamento ${o.numero}`} aoFechar={aoFechar} largo><div className="pilha detalhe">
      <div className="linha"><Placa placa={o.placa} grande /><div><h3>{o.veiculo}</h3><p>{o.cliente}, {o.telefone}</p></div><EtiquetaOrcamento s={o.situacao} /></div><p><b>Relato:</b> {o.queixa}</p><Itens itens={o.itens} desconto={o.desconto} total={o.total} /><p className="suave">Válido até {dataBR(o.validade)}.{o.respondidoPor && ` Respondido por ${o.respondidoPor}.`}{o.motivo && ` Motivo: ${o.motivo}`}</p>
      {o.situacao === 'enviado' && <div className="link"><Campo rotulo="Link para o cliente responder" readOnly value={link} onFocus={(e) => e.target.select()} dica="Copie e envie ao cliente. Quem tiver o link pode responder." /><Botao onClick={copiar}>Copiar link</Botao></div>}
      <div className="linha">{o.situacao === 'rascunho' && <Botao ocupado={ocupado} onClick={() => rodar(() => backend.executar('oficina.enviarOrcamento', { id: o.id }), 'Link criado.')}>Gerar link de aprovação</Botao>}<BotaoPdf o={o} />
        {o.situacao === 'enviado' && <><Botao variante="secundario" ocupado={ocupado} onClick={() => rodar(() => backend.executar('oficina.registrarResposta', { id: o.id, aprovar: true }), 'Aprovado. A ordem de serviço foi aberta.')}>Aprovado por telefone</Botao><Botao variante="secundario" ocupado={ocupado} onClick={() => rodar(() => backend.executar('oficina.registrarResposta', { id: o.id, aprovar: false }), 'Recusa registrada.')}>Recusado por telefone</Botao></>}
        {(o.situacao === 'rascunho' || o.situacao === 'enviado') && <Botao variante="discreto" icone="editar" onClick={aoEditar}>Editar</Botao>}{o.situacao === 'rascunho' && <Botao variante="discreto" icone="lixo" onClick={() => setExcluir(true)}>Excluir</Botao>}</div>
      {o.situacao === 'enviado' && <p className="suave">Editar desativa o link atual.</p>}</div></Modal>
      {excluir && <Confirmar titulo="Excluir rascunho" acao="Excluir" ocupado={ocupado} aoFechar={() => setExcluir(false)} aoConfirmar={async () => { if (await rodar(() => backend.executar('oficina.excluirOrcamento', { id: o.id }), 'Rascunho excluído.')) aoFechar(); else setExcluir(false) }}><p>Excluir o orçamento {o.numero}?</p></Confirmar>}</>
  )
}

type Linha = Pick<ItemOrcamento, 'tipo' | 'pecaId' | 'descricao'> & { k: number; quantidade: string; valor: string }
const dinheiro = (c: number) => (c / 100).toFixed(2).replace('.', ',')
let k = 0
const nova = (tipo: Linha['tipo']): Linha => ({ k: ++k, tipo, pecaId: '', descricao: '', quantidade: '1', valor: '' })
function FormOrcamento({ o, aoFechar, aoSalvar }: { o?: Orcamento; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const clientes = useColecao<Cliente>('clientes'); const veiculos = useColecao<Veiculo>('veiculos'); const pecas = useColecao<Peca>('pecas')
  const [d, setD] = useState({ clienteId: o?.clienteId ?? '', veiculoId: o?.veiculoId ?? '', queixa: o?.queixa ?? '', validade: o?.validade ?? somarDias(hoje(), 10), observacoes: o?.observacoes ?? '', desconto: o?.desconto ? dinheiro(o.desconto) : '' })
  const [linhas, setLinhas] = useState<Linha[]>(() => o?.itens.map((i) => ({ ...i, k: ++k, quantidade: String(i.quantidade), valor: dinheiro(i.valor) })) ?? [nova('servico')])
  const [criar, setCriar] = useState<'cliente' | 'veiculo' | null>(null)
  const p = (c: keyof typeof d) => ({ value: d[c], onChange: (e: { target: { value: string } }) => setD({ ...d, [c]: e.target.value }) })
  const mudar = (l: Linha, x: Partial<Linha>) => setLinhas(linhas.map((i) => (i.k === l.k ? { ...i, ...x } : i)))
  const dele = veiculos.itens.filter((v) => v.clienteId === d.clienteId)
  const total = linhas.reduce((s, l) => s + (centavos(l.valor) ?? 0) * (Number(l.quantidade) || 0), 0) - (centavos(d.desconto) ?? 0)
  const salvar = async () => {
    const r = await rodar(() => backend.executar('oficina.salvarOrcamento', { ...(o && { id: o.id }), ...d, desconto: d.desconto ? centavos(d.desconto) ?? NaN : 0, itens: linhas.map(({ k: _k, ...l }) => ({ ...l, quantidade: Number(l.quantidade), valor: centavos(l.valor) ?? NaN })) }), 'Rascunho salvo.')
    if (r) aoSalvar(r.id)
  }
  return (
    <><Modal titulo={o ? `Editar orçamento ${o.numero}` : 'Novo orçamento'} aoFechar={aoFechar} largo><form onSubmit={(e) => { e.preventDefault(); void salvar() }}>
      <div className="grade"><div className="com-botao"><Selecao rotulo="Cliente" required vazio="Escolha" opcoes={[...clientes.itens].sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => [c.id, c.nome] as const)} value={d.clienteId} onChange={(e) => { const c = e.target.value; const vs = veiculos.itens.filter((v) => v.clienteId === c); setD({ ...d, clienteId: c, veiculoId: vs.length === 1 ? vs[0]!.id : '' }) }} /><Botao variante="secundario" icone="mais" aria-label="Novo cliente" onClick={() => setCriar('cliente')} /></div>
        <div className="com-botao"><Selecao rotulo="Veículo" required vazio={d.clienteId ? 'Escolha' : 'Escolha o cliente antes'} disabled={!d.clienteId} opcoes={dele.map((v) => [v.id, `${v.marca} ${v.modelo}, ${v.placa}`] as const)} {...p('veiculoId')} /><Botao variante="secundario" icone="mais" aria-label="Novo veículo" disabled={!d.clienteId} onClick={() => setCriar('veiculo')} /></div></div>
      <AreaTexto rotulo="Relato do cliente" rows={2} required maxLength={500} {...p('queixa')} />
      <fieldset className="linhas"><legend>Itens</legend>{linhas.map((l, i) => <div key={l.k} className="linha-item" role="group" aria-label={`Item ${i + 1}`}>
        {l.tipo === 'peca' ? <Selecao rotulo="Peça" required vazio="Escolha" opcoes={pecas.itens.filter((x) => x.ativo || x.id === l.pecaId).map((x) => [x.id, `${x.nome} (${x.quantidade} em estoque)`] as const)} value={l.pecaId} onChange={(e) => { const x = pecas.itens.find((y) => y.id === e.target.value); mudar(l, { pecaId: e.target.value, descricao: x?.nome ?? '', valor: x ? dinheiro(x.preco) : l.valor }) }} />
          : <Campo rotulo="Serviço" required maxLength={120} value={l.descricao} onChange={(e) => mudar(l, { descricao: e.target.value })} />}
        <Campo rotulo="Qtd." type="number" min={1} max={999} required value={l.quantidade} onChange={(e) => mudar(l, { quantidade: e.target.value })} /><Campo rotulo="Valor unitário (R$)" inputMode="decimal" placeholder="0,00" required value={l.valor} onChange={(e) => mudar(l, { valor: e.target.value })} />
        <Botao variante="discreto" icone="lixo" aria-label={`Remover item ${i + 1}`} disabled={linhas.length === 1} onClick={() => setLinhas(linhas.filter((x) => x.k !== l.k))} /></div>)}
        <div className="linha"><Botao variante="secundario" icone="mais" onClick={() => setLinhas([...linhas, nova('servico')])}>Serviço</Botao><Botao variante="secundario" icone="mais" onClick={() => setLinhas([...linhas, nova('peca')])}>Peça</Botao></div></fieldset>
      <div className="grade" style={{ '--min': '11rem' } as never}><Campo rotulo="Desconto (R$)" inputMode="decimal" placeholder="0,00" {...p('desconto')} /><Campo rotulo="Validade" type="date" required min={hoje()} {...p('validade')} /><div className="total"><span>Total</span><strong>{reais(Math.max(0, total))}</strong></div></div>
      <AreaTexto rotulo="Observações (opcional)" rows={2} maxLength={800} {...p('observacoes')} /><div><Botao type="submit" ocupado={ocupado}>Salvar rascunho</Botao></div></form></Modal>
      {criar === 'cliente' && <FormCliente aoFechar={() => setCriar(null)} aoSalvar={(id) => setD({ ...d, clienteId: id, veiculoId: '' })} />}{criar === 'veiculo' && <FormVeiculo clienteId={d.clienteId} aoFechar={() => setCriar(null)} aoSalvar={(id) => setD({ ...d, veiculoId: id })} />}</>
  )
}
