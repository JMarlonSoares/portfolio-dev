import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { esquemaEndereco, instanteBR, nomesPedido, reais, type Cotacao, type Pedido, type Produto, type SituacaoPedido } from '@pf/dominio'
import { Botao, Campo, Carregando, Confirmar, Etiqueta, Selecao, Vazio, useApp, useColecao, useTarefa, type Tom } from '@pf/core'
import { config } from '../cliente.config'
import { Arte } from './Arte'
import { useCarrinho, useCotacao } from './carrinho'
import { Loja, Quantidade } from './Vitrine'

const m = config.modulos
const mascaraCep = (v: string) => v.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2')
export const Totais = ({ c }: { c: Pick<Cotacao, 'subtotal' | 'desconto' | 'frete' | 'total'> & { cupom: string; semCep?: boolean } }) => (
  <dl className="totais"><div><dt>Produtos</dt><dd>{reais(c.subtotal)}</dd></div>{c.desconto > 0 && <div><dt>Cupom {c.cupom}</dt><dd>- {reais(c.desconto)}</dd></div>}<div><dt>Frete</dt><dd>{c.semCep ? 'Informe o CEP' : c.frete ? reais(c.frete) : 'Grátis'}</dd></div><div className="geral"><dt>Total</dt><dd>{reais(c.total)}</dd></div></dl>
)
function Fretes({ c }: { c: Cotacao }) {
  const { estado, mudar } = useCarrinho()
  if (!c.fretes.length) return null
  return <fieldset className="variacoes fretes"><legend>Entrega</legend>{c.fretes.map((f) => <label key={f.id}><input type="radio" name="frete" checked={estado.frete === f.id} onChange={() => mudar({ frete: f.id })} /><span>{f.nome}: {f.valor ? reais(f.valor) : 'grátis'}, {f.dias} {f.dias === 1 ? 'dia útil' : 'dias úteis'}</span></label>)}<small className="suave">Frete simulado, sem consulta a transportadora.</small></fieldset>
}
export function PaginaCarrinho() {
  const { estado, mudar, por } = useCarrinho()
  const ir = useNavigate()
  const { itens: produtos, carregando } = useColecao<Produto>('produtos', [['ativo', '==', true]])
  const { cotacao: c, erro, atualizando } = useCotacao(estado.cep)
  const [codigo, setCodigo] = useState(estado.cupom)
  if (!estado.linhas.length) return <Loja><main className="miolo"><Vazio titulo="Seu carrinho está vazio."><Link className="botao primario" to="/">Ver produtos</Link></Vazio></main></Loja>
  return (
    <Loja><main className="miolo compra"><h1>Carrinho</h1>{carregando ? <Carregando /> : <>
      <ul className="cartao linhas-carrinho">{estado.linhas.map((l) => { const p = produtos.find((x) => x.id === l.produtoId); const v = p?.variacoes.find((x) => x.id === l.variacaoId); return (
        <li key={l.produtoId + l.variacaoId}>{p && v ? <><Link to={`/produto?id=${p.id}`} className="mini" style={{ '--cor': p.arte.cor } as never} aria-label={p.nome}><Arte p={p} /></Link><div><b>{p.nome}</b><span>{v.nome}</span><span>{reais(v.preco)} cada</span></div><Quantidade nome={p.nome} valor={l.quantidade} max={Math.min(50, v.estoque)} aoMudar={(q) => por(l, q)} /><strong>{reais(v.preco * l.quantidade)}</strong></> : <div className="fora">Este item não está mais à venda.</div>}
          <Botao variante="discreto" icone="lixo" aria-label={`Remover ${p?.nome ?? 'item'}`} onClick={() => por(l, 0)} /></li>) })}</ul>
      <aside className="cartao" aria-busy={atualizando}>{c?.avisos.map((a) => <p key={a} className="poucas">{a}</p>)}{erro && <p className="erro">{erro}</p>}
        <Campo rotulo="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={mascaraCep(estado.cep)} onChange={(e) => mudar({ cep: e.target.value.replace(/\D/g, '').slice(0, 8) })} />{c && <Fretes c={c} />}
        {m.cupons && <form className="cupom" onSubmit={(e) => { e.preventDefault(); mudar({ cupom: codigo.trim().toUpperCase() }) }}><Campo rotulo="Cupom" value={codigo} maxLength={20} onChange={(e) => setCodigo(e.target.value)} erro={!atualizando && estado.cupom ? c?.erroCupom : undefined} dica={c?.cupom && !atualizando ? `Cupom ${c.cupom} aplicado.` : import.meta.env.VITE_MODO === 'producao' ? undefined : 'Na demonstração, use BEMVINDO10.'} /><Botao type="submit" variante="secundario">Aplicar</Botao></form>}
        {estado.cupom && <Botao variante="discreto" onClick={() => { setCodigo(''); mudar({ cupom: '' }) }}>Remover cupom</Botao>}
        {c && <Totais c={{ ...c, semCep: !c.fretes.length }} />}<Botao disabled={!c?.itens.length || c.avisos.length > 0 || atualizando || !!c.erroCupom} onClick={() => ir('/checkout')}>Finalizar compra</Botao></aside></>}</main></Loja>
  )
}

const estados = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ')
export function Checkout() {
  const { backend, sessao, avisar } = useApp()
  const { estado, mudar, limpar } = useCarrinho()
  const { ocupado, rodar } = useTarefa()
  const ir = useNavigate()
  const [versao, setVersao] = useState(0)
  const [chave, setChave] = useState(() => crypto.randomUUID())
  const [e, setE] = useState({ nome: sessao?.nome ?? '', telefone: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' })
  const [pagamento, setPagamento] = useState<'cartao' | 'pix'>(m.cartao ? 'cartao' : 'pix')
  const [resultadoTeste, setResultado] = useState<'aprovado' | 'recusado'>('aprovado')
  const [erros, setErros] = useState<Record<string, string>>({})
  const [indo, setIndo] = useState(false)
  const { cotacao: c, erro, atualizando } = useCotacao(estado.cep, versao)
  if (!estado.linhas.length && !indo) return <Navigate to="/carrinho" replace />
  const p = (k: keyof typeof e) => ({ value: e[k], erro: erros[k], onChange: (x: { target: { value: string } }) => { setE({ ...e, [k]: x.target.value }); setErros({ ...erros, [k]: '' }) } })
  const enviar = async () => {
    const r = esquemaEndereco.safeParse({ ...e, cep: estado.cep })
    if (!r.success) { const n = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])); setErros(n); avisar(r.error.issues[0]!.message, 'erro'); return }
    if (!c) return
    const s = await rodar(() => backend.executar('loja.finalizar', { chave, itens: estado.linhas, cupom: estado.cupom, frete: estado.frete, endereco: r.data, pagamento, resultadoTeste, totalVisto: c.total }))
    if (!s) { setVersao(versao + 1); return }
    if (s.recusado) { avisar('Pagamento de teste recusado. Nada foi cobrado e o carrinho continua salvo.', 'erro'); setChave(crypto.randomUUID()); return }
    setIndo(true); limpar(); void ir(`/conta#${s.id}`, { replace: true })
  }
  return (
    <Loja><main className="miolo compra"><h1>Finalizar compra</h1>
      <form id="checkout" noValidate className="pilha" onSubmit={(x) => { x.preventDefault(); void enviar() }}>
        <section className="cartao"><h2>Entrega</h2><div className="grade"><Campo rotulo="Nome completo" autoComplete="name" {...p('nome')} /><Campo rotulo="Telefone" type="tel" autoComplete="tel" placeholder="(00) 90000-0000" {...p('telefone')} /></div>
          <div className="grade" style={{ '--min': '9rem' } as never}><Campo rotulo="CEP" inputMode="numeric" autoComplete="postal-code" value={mascaraCep(estado.cep)} erro={erros.cep} onChange={(x) => { mudar({ cep: x.target.value.replace(/\D/g, '').slice(0, 8) }); setErros({ ...erros, cep: '' }) }} /><Campo rotulo="Cidade" autoComplete="address-level2" {...p('cidade')} /><Selecao rotulo="Estado" vazio="UF" opcoes={estados.map((u) => [u, u] as const)} {...p('uf')} /></div>
          <Campo rotulo="Rua" autoComplete="address-line1" {...p('rua')} /><div className="grade" style={{ '--min': '9rem' } as never}><Campo rotulo="Número" {...p('numero')} /><Campo rotulo="Complemento (opcional)" {...p('complemento')} /><Campo rotulo="Bairro" {...p('bairro')} /></div>{c && <Fretes c={c} />}</section>
        <section className="cartao"><h2>Pagamento</h2><p className="teste"><strong>Pagamento de teste.</strong> Nenhum valor é cobrado. Por isso, não pedimos dados de cartão.</p>
          <fieldset className="variacoes"><legend>Forma</legend>{m.cartao && <label><input type="radio" name="pagamento" checked={pagamento === 'cartao'} onChange={() => setPagamento('cartao')} /><span>Cartão de teste</span></label>}{m.pix && <label><input type="radio" name="pagamento" checked={pagamento === 'pix'} onChange={() => setPagamento('pix')} /><span>Pix de teste</span></label>}</fieldset>
          {pagamento === 'cartao' ? <Selecao rotulo="Resultado do teste" opcoes={[['aprovado', 'Aprovar o pagamento'], ['recusado', 'Recusar o pagamento']]} value={resultadoTeste} onChange={(x) => setResultado(x.target.value as 'aprovado')} /> : <p className="suave">O pedido fica aguardando. Na página dele, você simula o pagamento.</p>}</section></form>
      <aside className="cartao" aria-busy={atualizando}><h2>Resumo</h2>{erro && <p className="erro">{erro}</p>}{c ? <><ul className="resumo">{c.itens.map((i) => <li key={i.produtoId + i.variacaoId}><span>{i.quantidade}× {i.nome}, {i.variacao}</span><span>{reais(i.preco * i.quantidade)}</span></li>)}</ul>{[...c.avisos, c.erroCupom].filter(Boolean).map((a) => <p key={a} className="poucas">{a}</p>)}<Totais c={{ ...c, semCep: !c.fretes.length }} /></> : !erro && <Carregando />}
        <Botao type="submit" form="checkout" ocupado={ocupado} disabled={atualizando || !c}>{c?.fretes.length ? `Confirmar ${reais(c.total)}` : 'Confirmar pedido'}</Botao><Link to="/carrinho">Voltar ao carrinho</Link></aside></main></Loja>
  )
}

export const tomPedido: Record<SituacaoPedido, Tom> = { aguardando: 'atencao', pago: 'info', separando: 'info', enviado: 'info', entregue: 'bom', cancelado: 'ruim' }
export function Conta() {
  const { sessao, backend } = useApp()
  const { itens, carregando, erro } = useColecao<Pedido>('pedidos', [['clienteUid', '==', sessao?.uid ?? '']], !!sessao)
  const { ocupado, rodar } = useTarefa()
  const [cancelar, setCancelar] = useState<Pedido | null>(null)
  const aberto = location.hash.slice(1)
  const lista = [...itens].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  return (
    <Loja><main className="miolo pilha"><h1>Meus pedidos</h1>{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : !lista.length ? <Vazio titulo="Você ainda não fez pedidos."><Link className="botao primario" to="/">Ver produtos</Link></Vazio> : lista.map((p) => (
      <article key={p.id} className={p.id === aberto ? 'cartao pedido novo' : 'cartao pedido'}>{p.id === aberto && <p className="obrigado">Pedido recebido. Obrigado!</p>}<header className="cartao-topo"><h2>Pedido {p.numero}</h2><Etiqueta tom={tomPedido[p.situacao]}>{nomesPedido[p.situacao]}</Etiqueta></header>
        <ul className="resumo">{p.itens.map((i) => <li key={i.produtoId + i.variacaoId}><span>{i.quantidade}× {i.nome}, {i.variacao}</span><span>{reais(i.preco * i.quantidade)}</span></li>)}</ul>
        {p.situacao === 'aguardando' && <div className="teste"><p><strong>Pix de teste.</strong> Nenhum código real foi gerado.</p><div className="linha"><Botao ocupado={ocupado} onClick={() => rodar(() => backend.executar('loja.pagarPixTeste', { id: p.id }), 'Pagamento de teste confirmado.')}>Simular pagamento</Botao><Botao variante="secundario" onClick={() => setCancelar(p)}>Cancelar pedido</Botao></div></div>}
        <details><summary>Total {reais(p.total)}: ver detalhes</summary><Totais c={p} /><p>{p.endereco.rua}, {p.endereco.numero}{p.endereco.complemento && `, ${p.endereco.complemento}`}, {p.endereco.bairro}, {p.endereco.cidade}/{p.endereco.uf}</p><p>Entrega {p.entrega.toLowerCase()}: {p.prazo} dias úteis.{p.rastreio && ` Rastreio: ${p.rastreio}`}</p><ul className="suave">{p.historico.map((h) => <li key={h.em + h.situacao}>{instanteBR(h.em)}: {nomesPedido[h.situacao]}</li>)}</ul></details></article>))}</main>
      {cancelar && <Confirmar titulo="Cancelar pedido" acao="Cancelar pedido" ocupado={ocupado} aoFechar={() => setCancelar(null)} aoConfirmar={async () => { await rodar(() => backend.executar('loja.cancelarMeu', { id: cancelar.id }), 'Pedido cancelado.'); setCancelar(null) }}><p>Cancelar o pedido {cancelar.numero}? Os itens voltam para a loja.</p></Confirmar>}</Loja>
  )
}
