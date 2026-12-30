import { useState } from 'react'
import { centavos, dataBR, formasArte, instanteBR, motivosArte, nomesPedido, proximosPedido, reais, semAcento, somarDias, type Cupom, type Pedido, type Produto, type SituacaoPedido } from '@pf/dominio'
import { AreaTexto, Barras, Botao, Campo, Carregando, Cartao, Confirmar, Etiqueta, Exportar, Indicador, Marcar, Modal, Selecao, Tabela, Titulo, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { Arte } from './Arte'
import { Totais, tomPedido } from './Compra'

const dinheiro = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: config.fuso })
const vendido = (p: Pedido) => p.situacao !== 'aguardando' && p.situacao !== 'cancelado'
export function Pedidos() {
  const { itens, carregando, erro } = useColecao<Pedido>('pedidos')
  const produtos = useColecao<Produto>('produtos')
  const [busca, setBusca] = useState(''); const [filtro, setFiltro] = useState(''); const [id, setId] = useState('')
  const lista = itens.filter((p) => (!filtro || p.situacao === filtro) && semAcento(`${p.numero} ${p.cliente} ${p.email}`).includes(semAcento(busca))).sort((a, b) => b.numero - a.numero)
  const desde = new Date(Date.now() - 30 * 86400_000).toISOString()
  const vendas = itens.filter((p) => vendido(p) && p.criadoEm >= desde)
  const receita = vendas.reduce((s, p) => s + p.total, 0)
  const porProduto = new Map<string, number>(); vendas.forEach((p) => p.itens.forEach((i) => porProduto.set(i.nome, (porProduto.get(i.nome) ?? 0) + i.quantidade)))
  const baixos = produtos.itens.filter((p) => p.ativo).flatMap((p) => p.variacoes.filter((v) => v.estoque <= 2).map((v) => ({ nome: `${p.nome}, ${v.nome}`, estoque: v.estoque })))
  const aberto = itens.find((p) => p.id === id)
  return (
    <><Titulo texto="Vendas de teste dos últimos 30 dias." acoes={config.modulos.exportacao && <Exportar nome="pedidos" itens={lista} colunas={[{ titulo: 'Número', valor: (p) => p.numero, largura: 10 }, { titulo: 'Data', valor: (p) => dataBR(p.criadoEm) }, { titulo: 'Cliente', valor: (p) => p.cliente, largura: 26 }, { titulo: 'Itens', valor: (p) => p.itens.map((i) => `${i.quantidade}x ${i.nome} (${i.variacao})`).join('; '), largura: 44 }, { titulo: 'Situação', valor: (p) => nomesPedido[p.situacao] }, { titulo: 'Total (R$)', valor: (p) => p.total / 100 }]} />}>Pedidos</Titulo>
      {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <><div className="grade" style={{ '--min': '11rem' } as never}><Indicador rotulo="Vendas" valor={reais(receita)} detalhe={`${vendas.length} pedidos pagos`} /><Indicador rotulo="Valor médio" valor={reais(vendas.length ? Math.round(receita / vendas.length) : 0)} /><Indicador rotulo="Para separar" valor={itens.filter((p) => p.situacao === 'pago').length} /></div>
        <div className="grade" style={{ '--min': '19rem' } as never}><Cartao titulo="Unidades vendidas"><Barras rotulo="Unidades vendidas por produto" itens={[...porProduto].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor).slice(0, 5)} /></Cartao><Cartao titulo="Estoque baixo">{baixos.length ? <ul className="resumo">{baixos.map((b) => <li key={b.nome}><span>{b.nome}</span><Etiqueta tom={b.estoque ? 'atencao' : 'ruim'}>{b.estoque || 'Esgotado'}</Etiqueta></li>)}</ul> : <p>Tudo com mais de 2 unidades.</p>}</Cartao></div>
        <Cartao><div className="grade" style={{ '--min': '13rem' } as never}><Campo rotulo="Buscar por número ou cliente" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /><Selecao rotulo="Situação" opcoes={[['', 'Todas'], ...Object.entries(nomesPedido)]} value={filtro} onChange={(e) => setFiltro(e.target.value)} /></div>
          <Tabela rotulo="Pedidos" itens={lista} vazio="Nenhum pedido encontrado." colunas={[{ titulo: 'Número', celula: (p) => <strong>{p.numero}</strong> }, { titulo: 'Data', celula: (p) => dataBR(p.criadoEm) }, { titulo: 'Cliente', celula: (p) => p.cliente }, { titulo: 'Situação', celula: (p) => <Etiqueta tom={tomPedido[p.situacao]}>{nomesPedido[p.situacao]}</Etiqueta> }, { titulo: 'Total', celula: (p) => reais(p.total), direita: true }]} acoes={(p) => <Botao variante="discreto" onClick={() => setId(p.id)}>Abrir</Botao>} /></Cartao></>}
      {aberto && <DetalhePedido p={aberto} aoFechar={() => setId('')} />}</>
  )
}
const acoes: Partial<Record<SituacaoPedido, string>> = { separando: 'Começar a separar', enviado: 'Marcar como enviado', entregue: 'Marcar como entregue', cancelado: 'Cancelar pedido' }
function DetalhePedido({ p, aoFechar }: { p: Pedido; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const [rastreio, setRastreio] = useState(p.rastreio); const [cancelar, setCancelar] = useState(false)
  const mudar = (situacao: SituacaoPedido) => rodar(() => backend.executar('loja.mudarPedido', { id: p.id, situacao, rastreio }), `Pedido ${p.numero}: ${nomesPedido[situacao].toLowerCase()}.`)
  return (
    <><Modal titulo={`Pedido ${p.numero}`} aoFechar={aoFechar}><div className="pilha"><div className="linha"><Etiqueta tom={tomPedido[p.situacao]}>{nomesPedido[p.situacao]}</Etiqueta><span>{p.pagamento === 'pix' ? 'Pix' : 'Cartão'}{p.teste && ' de teste'}</span></div>
      <p><strong>{p.cliente}</strong><br />{p.endereco.telefone}<br />{p.endereco.rua}, {p.endereco.numero}, {p.endereco.bairro}, {p.endereco.cidade}/{p.endereco.uf}, CEP {p.endereco.cep}</p><ul className="resumo">{p.itens.map((i) => <li key={i.produtoId + i.variacaoId}><span>{i.quantidade}× {i.nome}, {i.variacao}</span><span>{reais(i.preco * i.quantidade)}</span></li>)}</ul><Totais c={p} />
      {p.situacao === 'separando' && <Campo rotulo="Código de rastreio (opcional)" maxLength={60} value={rastreio} onChange={(e) => setRastreio(e.target.value)} />}{p.rastreio && p.situacao !== 'separando' && <p>Rastreio: {p.rastreio}</p>}
      <div className="linha">{proximosPedido[p.situacao].map((s) => <Botao key={s} variante={s === 'cancelado' ? 'discreto' : 'primario'} ocupado={ocupado} onClick={() => (s === 'cancelado' ? setCancelar(true) : void mudar(s))}>{acoes[s]}</Botao>)}</div><ul className="suave">{p.historico.map((h) => <li key={h.em + h.situacao}>{instanteBR(h.em)}: {nomesPedido[h.situacao]}</li>)}</ul></div></Modal>
      {cancelar && <Confirmar titulo="Cancelar pedido" acao="Cancelar pedido" ocupado={ocupado} aoFechar={() => setCancelar(false)} aoConfirmar={async () => { await mudar('cancelado'); setCancelar(false) }}><p>Os itens voltam ao estoque. O sistema não devolve pagamentos: isso é feito no meio de pagamento.</p></Confirmar>}</>
  )
}

export function Produtos() {
  const { itens, carregando, erro } = useColecao<Produto>('produtos')
  const [busca, setBusca] = useState(''); const [editar, setEditar] = useState<Produto | 'novo' | null>(null); const [estoque, setEstoque] = useState('')
  const lista = itens.filter((p) => semAcento(`${p.nome} ${p.categoria}`).includes(semAcento(busca))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const p = itens.find((x) => x.id === estoque)
  const linhas = lista.flatMap((x) => x.variacoes.map((v) => ({ x, v })))
  return (
    <><Titulo acoes={<>{config.modulos.exportacao && <Exportar nome="produtos" itens={linhas} colunas={[{ titulo: 'Produto', valor: (l) => l.x.nome, largura: 28 }, { titulo: 'Variação', valor: (l) => l.v.nome }, { titulo: 'Categoria', valor: (l) => l.x.categoria }, { titulo: 'Preço (R$)', valor: (l) => l.v.preco / 100 }, { titulo: 'Estoque', valor: (l) => l.v.estoque }]} />}<Botao icone="mais" onClick={() => setEditar('novo')}>Novo produto</Botao></>}>Produtos</Titulo>
      <Cartao><Campo rotulo="Buscar por nome ou categoria" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Produtos" itens={lista} vazio="Nenhum produto encontrado." colunas={[{ titulo: 'Produto', celula: (x) => <span className="nome-produto"><Arte p={x} /><strong>{x.nome}</strong></span> }, { titulo: 'Categoria', celula: (x) => x.categoria }, { titulo: 'Variações', celula: (x) => x.variacoes.length, direita: true }, { titulo: 'Estoque', celula: (x) => x.variacoes.reduce((s, v) => s + v.estoque, 0), direita: true }, { titulo: 'Situação', celula: (x) => <Etiqueta tom={x.ativo ? 'bom' : 'neutro'}>{x.ativo ? 'À venda' : 'Oculto'}</Etiqueta> }]}
        acoes={(x) => <><Botao variante="discreto" onClick={() => setEstoque(x.id)}>Estoque</Botao><Botao variante="discreto" icone="editar" onClick={() => setEditar(x)}>Editar</Botao></>} />}</Cartao>
      {editar && <FormProduto p={editar === 'novo' ? undefined : editar} categorias={[...new Set(itens.map((x) => x.categoria))]} aoFechar={() => setEditar(null)} />}{p && <Estoque p={p} aoFechar={() => setEstoque('')} />}</>
  )
}
function Estoque({ p, aoFechar }: { p: Produto; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const [q, setQ] = useState<Record<string, string>>({})
  return <Modal titulo={`Estoque: ${p.nome}`} aoFechar={aoFechar}><p className="suave">Use números negativos para dar saída.</p><ul className="estoque">{p.variacoes.map((v) => <li key={v.id}><form onSubmit={async (e) => { e.preventDefault(); if (await rodar(() => backend.executar('loja.ajustarEstoque', { produtoId: p.id, variacaoId: v.id, quantidade: Number(q[v.id] || NaN) }), 'Estoque atualizado.')) setQ({ ...q, [v.id]: '' }) }}><span><b>{v.nome}</b><br />{v.estoque} em estoque</span><Campo rotulo={`Ajuste de ${v.nome}`} type="number" required value={q[v.id] ?? ''} onChange={(e) => setQ({ ...q, [v.id]: e.target.value })} /><Botao type="submit" variante="secundario" ocupado={ocupado}>Ajustar</Botao></form></li>)}</ul></Modal>
}
const nomesForma = { pacote: 'Pacote', caneca: 'Caneca', coador: 'Coador', moedor: 'Moedor' }; const nomesMotivo = { montanha: 'Montanha', folhas: 'Folhas', ondas: 'Ondas', sol: 'Sol', flor: 'Flor', graos: 'Grãos' }
function FormProduto({ p, categorias, aoFechar }: { p?: Produto; categorias: string[]; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: p?.nome ?? '', categoria: p?.categoria ?? '', notas: p?.notas ?? '', descricao: p?.descricao ?? '', imagem: p?.imagem ?? '', ativo: p?.ativo ?? true, arte: p?.arte ?? { forma: 'pacote' as const, motivo: 'folhas' as const, cor: '#ff8162' } })
  const [vs, setVs] = useState(() => (p?.variacoes ?? [{ id: '', nome: 'Único', preco: 0, peso: 300, estoque: 0 }]).map((v, k) => ({ k, id: v.id, nome: v.nome, preco: v.preco ? dinheiro(v.preco) : '', peso: String(v.peso), estoque: String(v.estoque) })))
  const c = (k: 'nome' | 'categoria' | 'notas' | 'descricao' | 'imagem') => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  const v = (k: number, x: object) => setVs(vs.map((y) => (y.k === k ? { ...y, ...x } : y)))
  const salvar = async () => { if (await rodar(() => backend.executar('loja.salvarProduto', { ...(p && { id: p.id }), ...d, variacoes: vs.map((x) => ({ ...(x.id && { id: x.id }), nome: x.nome, preco: centavos(x.preco) ?? NaN, peso: Number(x.peso || NaN), estoque: Number(x.estoque || NaN) })) }), 'Produto salvo.')) aoFechar() }
  return (
    <Modal titulo={p ? 'Editar produto' : 'Novo produto'} aoFechar={aoFechar} largo><form onSubmit={(e) => { e.preventDefault(); void salvar() }}>
      <div className="grade"><Campo rotulo="Nome" required {...c('nome')} /><Campo rotulo="Categoria" required list="categorias" {...c('categoria')} /><datalist id="categorias">{categorias.map((x) => <option key={x} value={x} />)}</datalist></div><Campo rotulo="Detalhe curto (opcional)" maxLength={80} {...c('notas')} /><AreaTexto rotulo="Descrição" required rows={2} {...c('descricao')} />
      <div className="editar-arte"><div className="palco" style={{ '--cor': d.arte.cor } as never}><Arte p={{ id: 'previa', nome: d.nome || 'Nome', arte: d.arte, imagem: '' }} /></div><div className="grade" style={{ '--min': '8rem' } as never}><Selecao rotulo="Ilustração" opcoes={formasArte.map((f) => [f, nomesForma[f]] as const)} value={d.arte.forma} onChange={(e) => setD({ ...d, arte: { ...d.arte, forma: e.target.value as 'pacote' } })} /><Selecao rotulo="Estampa" opcoes={motivosArte.map((f) => [f, nomesMotivo[f]] as const)} value={d.arte.motivo} onChange={(e) => setD({ ...d, arte: { ...d.arte, motivo: e.target.value as 'sol' } })} /><Campo rotulo="Cor" type="color" value={d.arte.cor} onChange={(e) => setD({ ...d, arte: { ...d.arte, cor: e.target.value } })} /></div></div>
      <Campo rotulo="Endereço da foto (opcional)" type="url" placeholder="https://" dica="Se preencher, a foto aparece no lugar da ilustração." {...c('imagem')} />
      <fieldset className="edita-variacoes"><legend>Variações</legend>{vs.map((x, i) => <div key={x.k} role="group" aria-label={`Variação ${i + 1}`}><Campo rotulo="Nome da variação" required value={x.nome} onChange={(e) => v(x.k, { nome: e.target.value })} /><Campo rotulo="Preço (R$)" required inputMode="decimal" value={x.preco} onChange={(e) => v(x.k, { preco: e.target.value })} /><Campo rotulo="Peso (g)" required type="number" min={1} value={x.peso} onChange={(e) => v(x.k, { peso: e.target.value })} />{x.id ? <div className="campo"><label>Estoque</label><span className="fixo">{x.estoque}</span></div> : <Campo rotulo="Estoque inicial" required type="number" min={0} value={x.estoque} onChange={(e) => v(x.k, { estoque: e.target.value })} />}<Botao variante="discreto" icone="lixo" aria-label={`Remover variação ${i + 1}`} disabled={vs.length === 1} onClick={() => setVs(vs.filter((y) => y.k !== x.k))} /></div>)}
        <div><Botao variante="secundario" icone="mais" onClick={() => setVs([...vs, { k: Math.max(...vs.map((y) => y.k)) + 1, id: '', nome: '', preco: '', peso: '300', estoque: '0' }])}>Variação</Botao></div></fieldset>
      <Marcar rotulo="À venda na loja" checked={d.ativo} onChange={(e) => setD({ ...d, ativo: e.target.checked })} /><div><Botao type="submit" ocupado={ocupado}>Salvar produto</Botao></div></form></Modal>
  )
}

const textoCupom = (c: Pick<Cupom, 'tipo' | 'valor'>) => (c.tipo === 'percentual' ? `${c.valor}%` : c.tipo === 'valor' ? reais(c.valor) : 'Frete econômico grátis')
export function Cupons() {
  const { itens, carregando, erro } = useColecao<Cupom>('cupons'); const [editar, setEditar] = useState<Cupom | 'novo' | null>(null)
  return (
    <><Titulo acoes={<Botao icone="mais" onClick={() => setEditar('novo')}>Novo cupom</Botao>}>Cupons</Titulo><Cartao>{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Cupons" itens={[...itens].sort((a, b) => a.codigo.localeCompare(b.codigo))} vazio="Nenhum cupom criado." colunas={[{ titulo: 'Código', celula: (c) => <strong>{c.codigo}</strong> }, { titulo: 'Desconto', celula: textoCupom }, { titulo: 'Compra mínima', celula: (c) => (c.minimo ? reais(c.minimo) : 'Sem mínimo') }, { titulo: 'Validade', celula: (c) => dataBR(c.validade) }, { titulo: 'Usos', celula: (c) => `${c.usos} de ${c.limite}` }, { titulo: 'Situação', celula: (c) => (!c.ativo ? <Etiqueta>Desligado</Etiqueta> : c.validade < hoje() ? <Etiqueta tom="ruim">Vencido</Etiqueta> : <Etiqueta tom="bom">Ativo</Etiqueta>) }]} acoes={(c) => <Botao variante="discreto" icone="editar" onClick={() => setEditar(c)}>Editar</Botao>} />}</Cartao>
      {editar && <FormCupom c={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} />}</>
  )
}
function FormCupom({ c, aoFechar }: { c?: Cupom; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ codigo: c?.codigo ?? '', tipo: c?.tipo ?? ('percentual' as Cupom['tipo']), valor: c ? (c.tipo === 'valor' ? dinheiro(c.valor) : String(c.valor)) : '10', minimo: c?.minimo ? dinheiro(c.minimo) : '', validade: c?.validade ?? somarDias(hoje(), 30), limite: String(c?.limite ?? 100), ativo: c?.ativo ?? true })
  const p = (k: 'codigo' | 'valor' | 'minimo' | 'validade' | 'limite') => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  const salvar = async () => { if (await rodar(() => backend.executar('loja.salvarCupom', { novo: !c, cupom: { ...d, valor: d.tipo === 'frete' ? 0 : d.tipo === 'valor' ? centavos(d.valor) ?? NaN : Number(d.valor || NaN), minimo: d.minimo ? centavos(d.minimo) ?? NaN : 0, limite: Number(d.limite || NaN) } }), 'Cupom salvo.')) aoFechar() }
  return (
    <Modal titulo={c ? 'Editar cupom' : 'Novo cupom'} aoFechar={aoFechar}><form onSubmit={(e) => { e.preventDefault(); void salvar() }}><Campo rotulo="Código" required readOnly={!!c} autoCapitalize="characters" maxLength={20} {...p('codigo')} />
      <div className="grade" style={{ '--min': '10rem' } as never}><Selecao rotulo="Tipo" opcoes={[['percentual', 'Percentual'], ['valor', 'Valor fixo'], ['frete', 'Frete grátis']]} value={d.tipo} onChange={(e) => setD({ ...d, tipo: e.target.value as 'valor' })} />{d.tipo !== 'frete' && <Campo rotulo={d.tipo === 'valor' ? 'Desconto (R$)' : 'Desconto (%)'} required inputMode="decimal" {...p('valor')} />}<Campo rotulo="Compra mínima (R$)" inputMode="decimal" placeholder="0,00" {...p('minimo')} /><Campo rotulo="Validade" type="date" required {...p('validade')} /><Campo rotulo="Limite de usos" type="number" min={1} required {...p('limite')} /></div>
      <Marcar rotulo="Cupom ativo" checked={d.ativo} onChange={(e) => setD({ ...d, ativo: e.target.checked })} /><div><Botao type="submit" ocupado={ocupado}>Salvar cupom</Botao></div></form></Modal>
  )
}
