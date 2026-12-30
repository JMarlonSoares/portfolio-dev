import { useState } from 'react'
import { centavos, instanteBR, reais, semAcento, type Cliente, type Movimento, type Peca, type Veiculo } from '@pf/dominio'
import { Botao, Campo, Carregando, Cartao, Confirmar, Etiqueta, Exportar, Marcar, Modal, Selecao, Tabela, Titulo, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { Placa } from './pecas'

export function FormVeiculo({ v, clienteId = '', aoFechar, aoSalvar }: { v?: Veiculo; clienteId?: string; aoFechar: () => void; aoSalvar?: (id: string) => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const clientes = useColecao<Cliente>('clientes')
  const [d, setD] = useState({ clienteId: v?.clienteId ?? clienteId, placa: v?.placa ?? '', marca: v?.marca ?? '', modelo: v?.modelo ?? '', ano: v ? String(v.ano) : '', cor: v?.cor ?? '', km: v ? String(v.km) : '' })
  const p = (c: keyof typeof d) => ({ value: d[c], onChange: (e: { target: { value: string } }) => setD({ ...d, [c]: e.target.value }) })
  const salvar = async () => { const r = await rodar(() => backend.executar('oficina.salvarVeiculo', { ...(v && { id: v.id }), ...d, ano: Number(d.ano || NaN), km: Number(d.km.replace(/\./g, '') || NaN) }), 'Veículo salvo.'); if (r) { aoSalvar?.(r.id); aoFechar() } }
  return (
    <Modal titulo={v ? 'Editar veículo' : 'Novo veículo'} aoFechar={aoFechar}><form onSubmit={(e) => { e.preventDefault(); void salvar() }}>
      <Selecao rotulo="Dono" required vazio="Escolha" opcoes={[...clientes.itens].sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => [c.id, c.nome] as const)} {...p('clienteId')} />
      <div className="grade" style={{ '--min': '10rem' } as never}><Campo rotulo="Placa" required placeholder="ABC1D23" maxLength={8} autoCapitalize="characters" {...p('placa')} /><Campo rotulo="Ano" required inputMode="numeric" maxLength={4} {...p('ano')} /><Campo rotulo="Marca" required {...p('marca')} /><Campo rotulo="Modelo" required {...p('modelo')} /><Campo rotulo="Cor (opcional)" {...p('cor')} /><Campo rotulo="Quilometragem" required inputMode="numeric" {...p('km')} /></div>
      <div><Botao type="submit" ocupado={ocupado}>Salvar</Botao></div></form></Modal>
  )
}
export function Veiculos() {
  const { backend } = useApp()
  const { itens, carregando, erro } = useColecao<Veiculo>('veiculos')
  const clientes = useColecao<Cliente>('clientes')
  const { ocupado, rodar } = useTarefa()
  const [busca, setBusca] = useState('')
  const [editar, setEditar] = useState<Veiculo | 'novo' | null>(null)
  const [excluir, setExcluir] = useState<Veiculo | null>(null)
  const dono = (v: Veiculo) => clientes.itens.find((c) => c.id === v.clienteId)?.nome ?? v.cliente
  const b = semAcento(busca).replace('-', '')
  const lista = itens.filter((v) => semAcento(`${v.placa} ${v.marca} ${v.modelo} ${dono(v)}`).includes(b)).sort((x, y) => x.placa.localeCompare(y.placa))
  return (
    <><Titulo acoes={<>{config.modulos.exportacao && <Exportar nome="veiculos" itens={lista} colunas={[{ titulo: 'Placa', valor: (v) => v.placa }, { titulo: 'Marca', valor: (v) => v.marca }, { titulo: 'Modelo', valor: (v) => v.modelo }, { titulo: 'Ano', valor: (v) => v.ano }, { titulo: 'Km', valor: (v) => v.km }, { titulo: 'Dono', valor: dono, largura: 28 }]} />}<Botao icone="mais" onClick={() => setEditar('novo')}>Novo veículo</Botao></>}>Veículos</Titulo>
      <Cartao><Campo rotulo="Buscar por placa, modelo ou dono" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Veículos" itens={lista} vazio="Nenhum veículo encontrado." colunas={[{ titulo: 'Placa', celula: (v) => <Placa placa={v.placa} /> }, { titulo: 'Veículo', celula: (v) => <strong>{v.marca} {v.modelo}</strong> }, { titulo: 'Ano', celula: (v) => v.ano }, { titulo: 'Km', celula: (v) => v.km.toLocaleString('pt-BR'), direita: true }, { titulo: 'Dono', celula: dono }]}
        acoes={(v) => <><Botao variante="discreto" icone="editar" onClick={() => setEditar(v)}>Editar</Botao><Botao variante="discreto" icone="lixo" onClick={() => setExcluir(v)}>Excluir</Botao></>} />}</Cartao>
      {editar && <FormVeiculo v={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} />}
      {excluir && <Confirmar titulo="Excluir veículo" acao="Excluir" ocupado={ocupado} aoFechar={() => setExcluir(null)} aoConfirmar={async () => { await rodar(() => backend.executar('oficina.excluirVeiculo', { id: excluir.id }), 'Veículo excluído.'); setExcluir(null) }}><p>Excluir o veículo de placa {excluir.placa}?</p></Confirmar>}</>
  )
}

export function Estoque() {
  const { itens, carregando, erro } = useColecao<Peca>('pecas')
  const mov = useColecao<Movimento>('movimentos')
  const [busca, setBusca] = useState('')
  const [baixas, setBaixas] = useState(false)
  const [editar, setEditar] = useState<Peca | 'nova' | null>(null)
  const [mover, setMover] = useState<Peca | null>(null)
  const b = semAcento(busca)
  const lista = itens.filter((p) => semAcento(`${p.nome} ${p.codigo}`).includes(b) && (!baixas || (p.ativo && p.quantidade <= p.minimo))).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'))
  const ultimos = [...mov.itens].sort((x, y) => y.em.localeCompare(x.em))
  return (
    <><Titulo acoes={<>{config.modulos.exportacao && <Exportar nome="estoque" itens={lista} colunas={[{ titulo: 'Peça', valor: (p) => p.nome, largura: 36 }, { titulo: 'Código', valor: (p) => p.codigo }, { titulo: 'Quantidade', valor: (p) => p.quantidade }, { titulo: 'Mínimo', valor: (p) => p.minimo }, { titulo: 'Preço (R$)', valor: (p) => p.preco / 100 }]} />}<Botao icone="mais" onClick={() => setEditar('nova')}>Nova peça</Botao></>}>Estoque</Titulo>
      <Cartao><Campo rotulo="Buscar por nome ou código" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /><Marcar rotulo="Só peças no mínimo" checked={baixas} onChange={(e) => setBaixas(e.target.checked)} />
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Peças" itens={lista} vazio="Nenhuma peça encontrada." colunas={[{ titulo: 'Peça', celula: (p) => <strong>{p.nome}</strong> }, { titulo: 'Código', celula: (p) => p.codigo || '—' }, { titulo: 'Preço', celula: (p) => reais(p.preco), direita: true }, { titulo: 'Mínimo', celula: (p) => p.minimo, direita: true }, { titulo: 'Em estoque', celula: (p) => p.quantidade, direita: true }, { titulo: 'Situação', celula: (p) => (!p.ativo ? <Etiqueta>Inativa</Etiqueta> : p.quantidade <= p.minimo ? <Etiqueta tom="ruim">Repor</Etiqueta> : <Etiqueta tom="bom">Em dia</Etiqueta>) }]}
          acoes={(p) => <><Botao variante="discreto" onClick={() => setMover(p)}>Movimentar</Botao><Botao variante="discreto" icone="editar" onClick={() => setEditar(p)}>Editar</Botao></>} />}</Cartao>
      <Cartao titulo="Movimentações"><Tabela rotulo="Movimentações" itens={ultimos} vazio="Nenhuma movimentação." colunas={[{ titulo: 'Quando', celula: (x) => instanteBR(x.em) }, { titulo: 'Peça', celula: (x) => x.peca }, { titulo: 'Motivo', celula: (x) => x.motivo }, { titulo: 'Quantidade', celula: (x) => <strong>{x.quantidade > 0 ? '+' : ''}{x.quantidade}</strong>, direita: true }, { titulo: 'Saldo', celula: (x) => x.saldo, direita: true }]} /></Cartao>
      {editar && <FormPeca p={editar === 'nova' ? undefined : editar} aoFechar={() => setEditar(null)} />}{mover && <FormMover p={mover} aoFechar={() => setMover(null)} />}</>
  )
}
function FormPeca({ p, aoFechar }: { p?: Peca; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: p?.nome ?? '', codigo: p?.codigo ?? '', preco: p ? (p.preco / 100).toFixed(2).replace('.', ',') : '', minimo: String(p?.minimo ?? 1), ativo: p?.ativo ?? true })
  const c = (k: 'nome' | 'codigo' | 'preco' | 'minimo') => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  return (
    <Modal titulo={p ? 'Editar peça' : 'Nova peça'} aoFechar={aoFechar}><form onSubmit={async (e) => { e.preventDefault(); if (await rodar(() => backend.executar('oficina.salvarPeca', { ...(p && { id: p.id }), ...d, preco: centavos(d.preco) ?? NaN, minimo: Number(d.minimo || NaN) }), 'Peça salva.')) aoFechar() }}>
      <Campo rotulo="Nome" required {...c('nome')} /><div className="grade" style={{ '--min': '10rem' } as never}><Campo rotulo="Código (opcional)" {...c('codigo')} /><Campo rotulo="Preço de venda (R$)" required inputMode="decimal" {...c('preco')} /><Campo rotulo="Estoque mínimo" required type="number" min={0} {...c('minimo')} /></div>
      {p && <Marcar rotulo="Disponível para novos orçamentos" checked={d.ativo} onChange={(e) => setD({ ...d, ativo: e.target.checked })} />}{!p && <p className="suave">A quantidade começa em zero. Use Movimentar para dar entrada.</p>}<div><Botao type="submit" ocupado={ocupado}>Salvar</Botao></div></form></Modal>
  )
}
function FormMover({ p, aoFechar }: { p: Peca; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ tipo: 'entrada', quantidade: '1', motivo: '' })
  return (
    <Modal titulo="Movimentar estoque" aoFechar={aoFechar}><form onSubmit={async (e) => { e.preventDefault(); if (await rodar(() => backend.executar('oficina.movimentar', { pecaId: p.id, quantidade: Number(d.quantidade) * (d.tipo === 'entrada' ? 1 : -1), motivo: d.motivo }), 'Estoque atualizado.')) aoFechar() }}>
      <p><strong>{p.nome}</strong>: {p.quantidade} em estoque.</p><div className="grade" style={{ '--min': '10rem' } as never}><Selecao rotulo="Tipo" opcoes={[['entrada', 'Entrada'], ['saida', 'Saída']]} value={d.tipo} onChange={(e) => setD({ ...d, tipo: e.target.value })} /><Campo rotulo="Quantidade" required type="number" min={1} value={d.quantidade} onChange={(e) => setD({ ...d, quantidade: e.target.value })} /></div>
      <Campo rotulo="Motivo" required minLength={3} placeholder="Compra, perda, contagem" value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} /><div><Botao type="submit" ocupado={ocupado}>Registrar</Botao></div></form></Modal>
  )
}
