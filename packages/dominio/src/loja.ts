import { z } from 'zod'
import { acao, agoraLocal, exigir, falhar, proximoNumero, zCentavos, zData, zId, zOpcional, zTelefone, zTexto, type Contexto, type Doc, type Tx } from './base'

const inteiro = (nome: string, min: number, max: number) => z.number({ error: `Informe ${nome}.` }).int(`Informe ${nome} com um número inteiro.`).min(min, `Informe ${nome} a partir de ${min}.`).max(max, `Informe ${nome} até ${max}.`)
export interface Variacao { id: string; nome: string; preco: number; peso: number; estoque: number }
export const formasArte = ['pacote', 'caneca', 'coador', 'moedor'] as const
export const motivosArte = ['montanha', 'folhas', 'ondas', 'sol', 'flor', 'graos'] as const
const zCor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Escolha uma cor.')
const esquemaProduto = z.object({
  nome: zTexto('Nome', 80, 2), descricao: zTexto('Descrição', 600, 5), categoria: zTexto('Categoria', 40, 2), notas: zOpcional('Detalhe curto', 80), ativo: z.boolean(),
  imagem: z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Use um endereço de imagem com https.' }).max(500)]).default(''),
  arte: z.object({ forma: z.enum(formasArte), motivo: z.enum(motivosArte), cor: zCor }),
})
const esquemaVariacao = z.object({ id: zId.optional(), nome: zTexto('Variação', 40), preco: zCentavos, peso: inteiro('o peso em gramas', 1, 30_000), estoque: inteiro('o estoque', 0, 99_999).default(0) })
export type Produto = z.output<typeof esquemaProduto> & Doc & { variacoes: Variacao[] }

const esquemaCupom = z.object({
  codigo: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'Use de 3 a 20 letras e números no código.'), tipo: z.enum(['percentual', 'valor', 'frete']),
  valor: inteiro('o valor do desconto', 0, 100_000_000), minimo: zCentavos, validade: zData, limite: inteiro('o limite de usos', 1, 100_000), ativo: z.boolean(),
}).refine((c) => c.tipo !== 'percentual' || (c.valor >= 1 && c.valor <= 100), 'O desconto percentual vai de 1 a 100.').refine((c) => c.tipo !== 'valor' || c.valor > 0, 'Informe o valor do desconto.')
export type Cupom = z.output<typeof esquemaCupom> & Doc & { usos: number }

export const FRETE_GRATIS_ACIMA = 19_900
export interface OpcaoFrete { id: 'economico' | 'expresso'; nome: string; valor: number; dias: number }
/** Tabela fictícia por região do CEP e peso. Troque pela consulta à transportadora. */
export function calcularFrete(cep: string, gramas: number, subtotal: number): OpcaoFrete[] {
  const regiao = [0, 0, 1, 2, 3, 3, 3, 2, 1, 1][Number(cep[0])] ?? 3
  const base = 1290 + regiao * 620 + Math.ceil(gramas / 1000) * 240
  return [{ id: 'economico', nome: 'Econômico', valor: subtotal >= FRETE_GRATIS_ACIMA ? 0 : base, dias: 4 + regiao * 2 }, { id: 'expresso', nome: 'Expresso', valor: Math.round(base * 1.9), dias: 1 + regiao }]
}

export const zCep = z.string().transform((v) => v.replace(/\D/g, '')).pipe(z.string().regex(/^\d{8}$/, 'Informe um CEP com 8 números.'))
const zItens = z.array(z.object({ produtoId: zId, variacaoId: zId, quantidade: inteiro('a quantidade', 1, 50) })).min(1, 'O carrinho está vazio.').max(40, 'Carrinho com itens demais.')
const zCodigo = z.string().trim().toUpperCase().max(20).default('')
const zFrete = z.enum(['economico', 'expresso'])
export const esquemaEndereco = z.object({
  nome: zTexto('Nome', 100, 3), telefone: zTelefone, cep: zCep, rua: zTexto('Rua', 120, 3), numero: zTexto('Número', 20), complemento: zOpcional('Complemento', 60), bairro: zTexto('Bairro', 60, 2), cidade: zTexto('Cidade', 60, 2),
  uf: z.string().trim().toUpperCase().regex(/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/, 'Escolha o estado.'),
})
export interface ItemPedido { produtoId: string; variacaoId: string; nome: string; variacao: string; preco: number; quantidade: number }
export interface Cotacao { itens: ItemPedido[]; avisos: string[]; subtotal: number; desconto: number; frete: number; total: number; fretes: OpcaoFrete[]; cupom: string; erroCupom: string }

export const situacoesPedido = ['aguardando', 'pago', 'separando', 'enviado', 'entregue', 'cancelado'] as const
export type SituacaoPedido = (typeof situacoesPedido)[number]
export const nomesPedido: Record<SituacaoPedido, string> = { aguardando: 'Aguardando pagamento', pago: 'Pago', separando: 'Em separação', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado' }
export const proximosPedido: Record<SituacaoPedido, SituacaoPedido[]> = { aguardando: ['cancelado'], pago: ['separando', 'cancelado'], separando: ['enviado', 'cancelado'], enviado: ['entregue'], entregue: [], cancelado: [] }
export interface Pedido extends Doc {
  numero: number; clienteUid: string; cliente: string; email: string; endereco: z.output<typeof esquemaEndereco>; itens: ItemPedido[]
  subtotal: number; desconto: number; frete: number; total: number; cupom: string; entrega: string; prazo: number; pagamento: 'cartao' | 'pix'; teste: boolean
  situacao: SituacaoPedido; historico: { situacao: SituacaoPedido; em: string }[]; rastreio: string; criadoEm: string
}

/** Preço, estoque, frete e cupom saem sempre do banco, nunca do navegador. */
async function calcular(ctx: Contexto, d: { itens: z.output<typeof zItens>; cep: string; cupom: string; frete: OpcaoFrete['id'] }) {
  const { tx } = ctx
  const ids = [...new Set(d.itens.map((i) => i.produtoId))]
  const produtos = new Map((await Promise.all(ids.map((id) => tx.ler<Produto>('produtos', id)))).filter((p) => p !== null).map((p) => [p.id, p]))
  const cupom = /^[A-Z0-9]{3,20}$/.test(d.cupom) ? await tx.ler<Cupom>('cupons', d.cupom) : null
  const itens: ItemPedido[] = []; const avisos: string[] = []
  let gramas = 0
  const juntos = new Map<string, z.output<typeof zItens>[number]>()
  for (const i of d.itens) { const k = `${i.produtoId}|${i.variacaoId}`; const j = juntos.get(k); juntos.set(k, { ...i, quantidade: i.quantidade + (j?.quantidade ?? 0) }) }
  for (const i of juntos.values()) {
    const p = produtos.get(i.produtoId); const v = p?.variacoes.find((x) => x.id === i.variacaoId)
    if (!p?.ativo || !v) { avisos.push(`${p?.nome ?? 'Um produto'} não está mais à venda.`); continue }
    if (v.estoque < i.quantidade) avisos.push(v.estoque ? `${p.nome} (${v.nome}): há só ${v.estoque} em estoque.` : `${p.nome} (${v.nome}) está esgotado.`)
    const quantidade = Math.min(i.quantidade, v.estoque)
    if (!quantidade) continue
    gramas += v.peso * quantidade
    itens.push({ produtoId: p.id, variacaoId: v.id, nome: p.nome, variacao: v.nome, preco: v.preco, quantidade })
  }
  const subtotal = itens.reduce((s, i) => s + i.preco * i.quantidade, 0)
  const fretes = d.cep && itens.length ? calcularFrete(d.cep, gramas, subtotal) : []
  let frete = fretes.find((f) => f.id === d.frete)?.valor ?? 0
  const erroCupom = !d.cupom ? '' : !cupom?.ativo || cupom.validade < agoraLocal(ctx.agora, ctx.fuso).data ? 'Este cupom não existe ou venceu.' : cupom.usos >= cupom.limite ? 'Este cupom já atingiu o limite de usos.'
    : subtotal < cupom.minimo ? `Este cupom vale em compras a partir de ${(cupom.minimo / 100).toFixed(2).replace('.', ',')} reais.` : ''
  let desconto = 0
  if (cupom && !erroCupom) { if (cupom.tipo === 'percentual') desconto = Math.round((subtotal * cupom.valor) / 100); else if (cupom.tipo === 'valor') desconto = Math.min(cupom.valor, subtotal); else frete = d.frete === 'economico' ? 0 : frete }
  const cotacao: Cotacao = { itens, avisos, subtotal, desconto, frete, total: subtotal - desconto + frete, fretes, cupom: cupom && !erroCupom ? cupom.id : '', erroCupom }
  return { cotacao, produtos, cupom: cotacao.cupom ? cupom : null }
}
function moverEstoque(tx: Tx, produtos: Map<string, Produto>, itens: ItemPedido[], sentido: 1 | -1) {
  for (const p of produtos.values()) {
    const seus = itens.filter((i) => i.produtoId === p.id)
    if (seus.length) tx.gravar<Produto>('produtos', { ...p, variacoes: p.variacoes.map((v) => ({ ...v, estoque: v.estoque + sentido * seus.filter((i) => i.variacaoId === v.id).reduce((s, i) => s + i.quantidade, 0) })) })
  }
}
async function mudar(ctx: Contexto, p: Pedido, situacao: SituacaoPedido, extra: Partial<Pedido> = {}) {
  const cancelar = situacao === 'cancelado'
  const produtos = new Map<string, Produto>()
  if (cancelar) for (const id of new Set(p.itens.map((i) => i.produtoId))) { const x = await ctx.tx.ler<Produto>('produtos', id); if (x) produtos.set(id, x) }
  const cupom = cancelar && p.cupom ? await ctx.tx.ler<Cupom>('cupons', p.cupom) : null
  if (cancelar) moverEstoque(ctx.tx, produtos, p.itens, 1)
  if (cupom) ctx.tx.gravar<Cupom>('cupons', { ...cupom, usos: Math.max(0, cupom.usos - 1) })
  ctx.tx.gravar<Pedido>('pedidos', { ...p, ...extra, situacao, historico: [...p.historico, { situacao, em: ctx.agora.toISOString() }] })
}
const meuPedido = async (ctx: Contexto, id: string) => {
  const p = await exigir<Pedido>(ctx.tx, 'pedidos', id, 'Pedido')
  return p.clienteUid === ctx.ator!.uid ? p : falhar('permissao', 'Este pedido é de outra conta.')
}

export const acoesLoja = {
  'loja.cotar': acao('publico', z.object({ itens: zItens, cep: z.union([z.literal(''), zCep]).default(''), cupom: zCodigo, frete: zFrete.default('economico') }), async (ctx, d) => (await calcular(ctx, d)).cotacao),
  /** A chave vem do navegador e vira o código do pedido: repetir o envio não duplica a compra. */
  'loja.finalizar': acao('logado', z.object({
    chave: z.uuid('Recarregue a página e tente de novo.'), itens: zItens, cupom: zCodigo, frete: zFrete, endereco: esquemaEndereco, pagamento: z.enum(['cartao', 'pix']), resultadoTeste: z.enum(['aprovado', 'recusado']).default('aprovado'), totalVisto: zCentavos,
  }), async (ctx, d): Promise<{ id: string; recusado: boolean }> => {
    if (!ctx.pagamentoTeste) falhar('regra', 'O pagamento ainda não foi configurado nesta loja.')
    const antes = await ctx.tx.ler<Pedido>('pedidos', d.chave)
    if (antes) return antes.clienteUid === ctx.ator!.uid ? { id: antes.id, recusado: false } : falhar('permissao', 'Este pedido é de outra conta.')
    const { cotacao: c, produtos, cupom } = await calcular(ctx, { ...d, cep: d.endereco.cep })
    if (c.avisos.length) falhar('conflito', `${c.avisos[0]} Revise o carrinho.`)
    if (c.erroCupom) falhar('conflito', c.erroCupom)
    if (c.total !== d.totalVisto) falhar('conflito', 'O total mudou. Confira os valores e confirme de novo.')
    if (d.pagamento === 'cartao' && d.resultadoTeste === 'recusado') return { id: '', recusado: true }
    const n = await proximoNumero(ctx.tx, 'pedidos')
    const situacao: SituacaoPedido = d.pagamento === 'cartao' ? 'pago' : 'aguardando'
    const em = ctx.agora.toISOString(); const f = c.fretes.find((x) => x.id === d.frete)!
    n.salvar()
    moverEstoque(ctx.tx, produtos, c.itens, -1)
    if (cupom) ctx.tx.gravar<Cupom>('cupons', { ...cupom, usos: cupom.usos + 1 })
    ctx.tx.gravar<Pedido>('pedidos', {
      id: d.chave, numero: n.valor, clienteUid: ctx.ator!.uid, cliente: d.endereco.nome, email: ctx.ator!.email, endereco: d.endereco, itens: c.itens, subtotal: c.subtotal, desconto: c.desconto, frete: c.frete, total: c.total,
      cupom: c.cupom, entrega: f.nome, prazo: f.dias, pagamento: d.pagamento, teste: true, situacao, historico: [{ situacao, em }], rastreio: '', criadoEm: em,
    })
    return { id: d.chave, recusado: false }
  }),
  'loja.pagarPixTeste': acao('logado', z.object({ id: zId }), async (ctx, { id }) => {
    if (!ctx.pagamentoTeste) falhar('regra', 'O pagamento de teste está desligado.')
    const p = await meuPedido(ctx, id)
    if (p.situacao !== 'aguardando') falhar('conflito', 'Este pedido não está aguardando pagamento.')
    await mudar(ctx, p, 'pago')
    return { ok: true }
  }),
  'loja.cancelarMeu': acao('logado', z.object({ id: zId }), async (ctx, { id }) => {
    const p = await meuPedido(ctx, id)
    if (p.situacao !== 'aguardando') falhar('regra', 'Só é possível cancelar antes do pagamento. Fale com a loja.')
    await mudar(ctx, p, 'cancelado')
    return { ok: true }
  }),
  'loja.mudarPedido': acao('admin', z.object({ id: zId, situacao: z.enum(situacoesPedido), rastreio: zOpcional('Código de rastreio', 60) }), async (ctx, d) => {
    const p = await exigir<Pedido>(ctx.tx, 'pedidos', d.id, 'Pedido')
    if (!proximosPedido[p.situacao].includes(d.situacao)) falhar('regra', `Um pedido "${nomesPedido[p.situacao]}" não pode ir para "${nomesPedido[d.situacao]}".`)
    await mudar(ctx, p, d.situacao, d.situacao === 'enviado' ? { rastreio: d.rastreio } : {})
    return { ok: true }
  }),
  /** O estoque das variações que já existem não muda aqui, para não apagar vendas feitas enquanto a tela estava aberta. */
  'loja.salvarProduto': acao('admin', esquemaProduto.extend({ id: zId.optional(), variacoes: z.array(esquemaVariacao).min(1, 'Inclua pelo menos uma variação.').max(20) }), async ({ tx }, { id, variacoes, ...d }) => {
    const antes = id ? await exigir<Produto>(tx, 'produtos', id, 'Produto') : null
    if (new Set(variacoes.map((v) => v.nome.toLowerCase())).size !== variacoes.length) falhar('entrada', 'Há variações com o mesmo nome.')
    const novo = id ?? tx.novoId()
    tx.gravar<Produto>('produtos', { id: novo, ...d, variacoes: variacoes.map((v) => { const a = antes?.variacoes.find((x) => x.id === v.id); return { ...v, id: a?.id ?? tx.novoId(), estoque: a?.estoque ?? v.estoque } }) })
    return { id: novo }
  }),
  'loja.ajustarEstoque': acao('admin', z.object({ produtoId: zId, variacaoId: zId, quantidade: z.number({ error: 'Informe a quantidade.' }).int('Use um número inteiro.').min(-99_999).max(99_999) }), async ({ tx }, d) => {
    const p = await exigir<Produto>(tx, 'produtos', d.produtoId, 'Produto')
    const v = p.variacoes.find((x) => x.id === d.variacaoId) ?? falhar('nao_encontrado', 'Variação não encontrada.')
    if (v.estoque + d.quantidade < 0) falhar('regra', `O estoque não pode ficar negativo. Há ${v.estoque}.`)
    tx.gravar<Produto>('produtos', { ...p, variacoes: p.variacoes.map((x) => (x.id === v.id ? { ...x, estoque: x.estoque + d.quantidade } : x)) })
    return { ok: true }
  }),
  'loja.salvarCupom': acao('admin', z.object({ novo: z.boolean(), cupom: esquemaCupom }), async ({ tx }, { novo, cupom }) => {
    const antes = await tx.ler<Cupom>('cupons', cupom.codigo)
    if (novo && antes) falhar('conflito', 'Já existe um cupom com este código.')
    tx.gravar<Cupom>('cupons', { id: cupom.codigo, ...cupom, usos: antes?.usos ?? 0 })
    return { ok: true }
  }),
}
