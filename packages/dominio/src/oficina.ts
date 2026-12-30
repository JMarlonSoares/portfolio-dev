import { z } from 'zod'
import { acao, agoraLocal, exigir, falhar, proximoNumero, zCentavos, zData, zId, zOpcional, zTexto, type Contexto, type Doc, type Tx } from './base'
import type { Cliente } from './comum'

export const zPlaca = z.string().trim().toUpperCase().transform((p) => p.replace(/[\s-]/g, '')).pipe(z.string().regex(/^[A-Z]{3}\d[A-Z\d]\d{2}$/, 'Informe uma placa válida, como ABC1D23.'))
export const placaBR = (p: string) => (/^[A-Z]{3}\d{4}$/.test(p) ? `${p.slice(0, 3)}-${p.slice(3)}` : p)
const esquemaVeiculo = z.object({
  clienteId: zId, placa: zPlaca, marca: zTexto('Marca', 40), modelo: zTexto('Modelo', 60),
  ano: z.number({ error: 'Informe o ano.' }).int('Informe o ano.').min(1900, 'Informe o ano com quatro números.').max(2100, 'Informe o ano com quatro números.'),
  cor: zOpcional('Cor', 30), km: z.number({ error: 'Informe a quilometragem.' }).int('Informe a quilometragem sem casas decimais.').min(0, 'Informe a quilometragem.').max(9_999_999, 'Quilometragem alta demais.'),
})
export type Veiculo = z.output<typeof esquemaVeiculo> & Doc & { cliente: string }

const esquemaPeca = z.object({ nome: zTexto('Nome', 80, 2), codigo: zOpcional('Código', 40), preco: zCentavos, minimo: z.number({ error: 'Informe o estoque mínimo.' }).int('Use um número inteiro.').min(0, 'O mínimo não pode ser negativo.').max(99_999) })
export type Peca = z.output<typeof esquemaPeca> & Doc & { quantidade: number; ativo: boolean }
export interface Movimento extends Doc { pecaId: string; peca: string; quantidade: number; saldo: number; motivo: string; por: string; em: string }

const zItem = z.object({
  tipo: z.enum(['servico', 'peca']), pecaId: z.union([z.literal(''), zId]).default(''), descricao: zOpcional('Descrição', 120),
  quantidade: z.number({ error: 'Informe a quantidade.' }).int('Use quantidades inteiras.').min(1, 'A quantidade mínima é 1.').max(999, 'Quantidade alta demais.'), valor: zCentavos,
})
export type ItemOrcamento = z.output<typeof zItem>
export const somarItens = (itens: Pick<ItemOrcamento, 'quantidade' | 'valor'>[]) => itens.reduce((s, i) => s + i.quantidade * i.valor, 0)

export type SituacaoOrcamento = 'rascunho' | 'enviado' | 'aprovado' | 'recusado'
export interface Orcamento extends Doc {
  numero: number; clienteId: string; cliente: string; telefone: string; clienteEmail: string; veiculoId: string; veiculo: string; placa: string
  queixa: string; itens: ItemOrcamento[]; desconto: number; total: number; validade: string; observacoes: string
  situacao: SituacaoOrcamento; visivel: boolean; token: string; criadoEm: string; respondidoEm: string; respondidoPor: string; motivo: string; ordemId: string
}
/** O que quem tem o link pode ver: sem telefone, e-mail ou códigos internos. */
export type OrcamentoPublico = Pick<Orcamento, 'numero' | 'cliente' | 'veiculo' | 'placa' | 'queixa' | 'desconto' | 'total' | 'validade' | 'observacoes' | 'situacao' | 'criadoEm' | 'respondidoEm'>
  & { itens: Pick<ItemOrcamento, 'tipo' | 'descricao' | 'quantidade' | 'valor'>[]; vencido: boolean }

export const situacoesOrdem = ['aberta', 'em_execucao', 'pronta', 'entregue', 'cancelada'] as const
export type SituacaoOrdem = (typeof situacoesOrdem)[number]
export const nomesOrdem: Record<SituacaoOrdem, string> = { aberta: 'Aguardando', em_execucao: 'Em execução', pronta: 'Pronta', entregue: 'Entregue', cancelada: 'Cancelada' }
export const proximasSituacoes: Record<SituacaoOrdem, SituacaoOrdem[]> = {
  aberta: ['em_execucao', 'cancelada'], em_execucao: ['pronta', 'cancelada'], pronta: ['entregue', 'em_execucao'], entregue: [], cancelada: [],
}
export interface Ordem extends Doc {
  numero: number; orcamentoId: string; clienteId: string; cliente: string; clienteEmail: string; veiculoId: string; veiculo: string; placa: string
  queixa: string; itens: ItemOrcamento[]; total: number; situacao: SituacaoOrdem; historico: { situacao: SituacaoOrdem; em: string }[]
  mecanico: string; previsao: string; recado: string; baixado: boolean; criadoEm: string
}

const esquemaOrcamento = z.object({
  id: zId.optional(), clienteId: zId, veiculoId: zId, queixa: zTexto('Relato do cliente', 500, 3),
  itens: z.array(zItem).min(1, 'Inclua pelo menos um item.').max(60, 'Use até 60 itens.'), desconto: zCentavos.default(0), validade: zData, observacoes: zOpcional('Observações', 800),
})
const orcamento = (tx: Tx, id: string) => exigir<Orcamento>(tx, 'orcamentos', id, 'Orçamento')
async function porToken(tx: Tx, token: string) {
  const [o] = await tx.listar<Orcamento>('orcamentos', [['token', '==', token]])
  return o && o.situacao !== 'rascunho' ? o : falhar('nao_encontrado', 'Este link não vale mais. Peça um novo à oficina.')
}
const venceu = (ctx: Contexto, o: Orcamento) => o.situacao === 'enviado' && o.validade < agoraLocal(ctx.agora, ctx.fuso).data

async function responder(ctx: Contexto, o: Orcamento, r: { aprovar: boolean; por: string; motivo: string }) {
  if (o.situacao !== 'enviado') falhar('conflito', 'Este orçamento já foi respondido ou voltou para revisão.')
  if (r.aprovar && venceu(ctx, o)) falhar('regra', 'Este orçamento venceu. Peça um novo à oficina.')
  const em = ctx.agora.toISOString()
  const base = { ...o, respondidoEm: em, respondidoPor: r.por, motivo: r.motivo }
  if (!r.aprovar) { ctx.tx.gravar<Orcamento>('orcamentos', { ...base, situacao: 'recusado' }); return { ordemId: '' } }
  const n = await proximoNumero(ctx.tx, 'ordens')
  const ordemId = ctx.tx.novoId()
  n.salvar()
  ctx.tx.gravar<Ordem>('ordens', {
    id: ordemId, numero: n.valor, orcamentoId: o.id, clienteId: o.clienteId, cliente: o.cliente, clienteEmail: o.clienteEmail, veiculoId: o.veiculoId, veiculo: o.veiculo, placa: o.placa,
    queixa: o.queixa, itens: o.itens, total: o.total, situacao: 'aberta', historico: [{ situacao: 'aberta', em }], mecanico: '', previsao: '', recado: '', baixado: false, criadoEm: em,
  })
  ctx.tx.gravar<Orcamento>('orcamentos', { ...base, situacao: 'aprovado', ordemId })
  return { ordemId }
}

/** Soma as peças repetidas e confere o saldo antes de gravar qualquer coisa. */
async function moverEstoque(ctx: Contexto, itens: ItemOrcamento[], sentido: 1 | -1, motivo: string) {
  const total = new Map<string, number>()
  for (const i of itens) if (i.pecaId) total.set(i.pecaId, (total.get(i.pecaId) ?? 0) + i.quantidade)
  const pecas = await Promise.all([...total].map(async ([id, q]) => ({ q, p: await exigir<Peca>(ctx.tx, 'pecas', id, 'Peça') })))
  for (const { p, q } of pecas) if (sentido < 0 && p.quantidade < q) falhar('regra', `Estoque insuficiente de ${p.nome}: há ${p.quantidade} e são necessárias ${q}.`)
  return () => {
    for (const { p, q } of pecas) {
      const saldo = p.quantidade + sentido * q
      ctx.tx.gravar<Peca>('pecas', { ...p, quantidade: saldo })
      ctx.tx.gravar<Movimento>('movimentos', { id: ctx.tx.novoId(), pecaId: p.id, peca: p.nome, quantidade: sentido * q, saldo, motivo, por: ctx.ator?.nome ?? '', em: ctx.agora.toISOString() })
    }
  }
}

export const acoesOficina = {
  'oficina.salvarVeiculo': acao('admin', esquemaVeiculo.extend({ id: zId.optional() }), async ({ tx }, { id, ...d }) => {
    const cliente = await exigir<Cliente>(tx, 'clientes', d.clienteId, 'Cliente')
    if (id) await exigir(tx, 'veiculos', id, 'Veículo')
    if ((await tx.listar<Veiculo>('veiculos', [['placa', '==', d.placa]])).some((v) => v.id !== id)) falhar('conflito', 'Já existe um veículo com esta placa.')
    const novo = id ?? tx.novoId()
    tx.gravar<Veiculo>('veiculos', { id: novo, ...d, cliente: cliente.nome })
    return { id: novo }
  }),
  'oficina.excluirVeiculo': acao('admin', z.object({ id: zId }), async ({ tx }, { id }) => {
    const usos = [...(await tx.listar('orcamentos', [['veiculoId', '==', id]])), ...(await tx.listar('ordens', [['veiculoId', '==', id]]))]
    if (usos.length) falhar('regra', 'Este veículo tem orçamentos ou ordens e não pode ser excluído.')
    tx.apagar('veiculos', id)
    return { ok: true }
  }),
  'oficina.salvarPeca': acao('admin', esquemaPeca.extend({ id: zId.optional(), ativo: z.boolean().default(true) }), async ({ tx }, { id, ...d }) => {
    const antes = id ? await exigir<Peca>(tx, 'pecas', id, 'Peça') : null
    const novo = id ?? tx.novoId()
    tx.gravar<Peca>('pecas', { id: novo, ...d, quantidade: antes?.quantidade ?? 0 })
    return { id: novo }
  }),
  'oficina.movimentar': acao('admin', z.object({ pecaId: zId, quantidade: z.number({ error: 'Informe a quantidade.' }).int('Use um número inteiro.').min(-99_999).max(99_999).refine((n) => n !== 0, 'A quantidade não pode ser zero.'), motivo: zTexto('Motivo', 120, 3) }), async (ctx, d) => {
    const p = await exigir<Peca>(ctx.tx, 'pecas', d.pecaId, 'Peça')
    const saldo = p.quantidade + d.quantidade
    if (saldo < 0) falhar('regra', `O estoque não pode ficar negativo. Há ${p.quantidade}.`)
    ctx.tx.gravar<Peca>('pecas', { ...p, quantidade: saldo })
    ctx.tx.gravar<Movimento>('movimentos', { id: ctx.tx.novoId(), pecaId: p.id, peca: p.nome, quantidade: d.quantidade, saldo, motivo: d.motivo, por: ctx.ator!.nome, em: ctx.agora.toISOString() })
    return { saldo }
  }),
  /** Editar um orçamento enviado tira o link do ar até ele ser enviado de novo. */
  'oficina.salvarOrcamento': acao('admin', esquemaOrcamento, async (ctx, { id, ...d }) => {
    const { tx } = ctx
    const antes = id ? await orcamento(tx, id) : null
    if (antes && antes.situacao !== 'rascunho' && antes.situacao !== 'enviado') falhar('regra', 'Um orçamento respondido não pode mudar.')
    const c = await exigir<Cliente>(tx, 'clientes', d.clienteId, 'Cliente')
    const v = await exigir<Veiculo>(tx, 'veiculos', d.veiculoId, 'Veículo')
    if (v.clienteId !== c.id) falhar('entrada', 'Este veículo é de outro cliente.')
    const nomes = new Map<string, string>()
    for (const p of new Set(d.itens.map((i) => (i.tipo === 'peca' ? i.pecaId || falhar('entrada', 'Escolha a peça.') : '')))) if (p) nomes.set(p, (await exigir<Peca>(tx, 'pecas', p, 'Peça')).nome)
    const itens = d.itens.map((i): ItemOrcamento => (i.tipo === 'peca' ? { ...i, descricao: nomes.get(i.pecaId)! } : { ...i, pecaId: '', descricao: i.descricao || falhar('entrada', 'Descreva o serviço.') }))
    const bruto = somarItens(itens)
    if (d.desconto > bruto) falhar('entrada', 'O desconto é maior que o total.')
    const n = antes ? null : await proximoNumero(tx, 'orcamentos')
    const novo = id ?? tx.novoId()
    n?.salvar()
    tx.gravar<Orcamento>('orcamentos', {
      id: novo, numero: antes?.numero ?? n!.valor, ...d, itens, total: bruto - d.desconto, cliente: c.nome, telefone: c.telefone, clienteEmail: c.email, veiculo: `${v.marca} ${v.modelo} ${v.ano}`, placa: v.placa,
      situacao: 'rascunho', visivel: false, token: '', criadoEm: antes?.criadoEm ?? ctx.agora.toISOString(), respondidoEm: '', respondidoPor: '', motivo: '', ordemId: '',
    })
    return { id: novo }
  }),
  'oficina.enviarOrcamento': acao('admin', z.object({ id: zId }), async (ctx, { id }) => {
    const o = await orcamento(ctx.tx, id)
    if (o.situacao === 'enviado') return { token: o.token }
    if (o.situacao !== 'rascunho') falhar('regra', 'Este orçamento já foi respondido.')
    if (o.validade < agoraLocal(ctx.agora, ctx.fuso).data) falhar('entrada', 'A validade já passou. Edite a data antes de enviar.')
    const token = crypto.randomUUID()
    ctx.tx.gravar<Orcamento>('orcamentos', { ...o, situacao: 'enviado', visivel: true, token })
    return { token }
  }),
  'oficina.excluirOrcamento': acao('admin', z.object({ id: zId }), async ({ tx }, { id }) => {
    if ((await orcamento(tx, id)).situacao !== 'rascunho') falhar('regra', 'Só rascunhos podem ser excluídos.')
    tx.apagar('orcamentos', id)
    return { ok: true }
  }),
  'oficina.verOrcamento': acao('publico', z.object({ token: zId }), async (ctx, { token }): Promise<OrcamentoPublico> => {
    const o = await porToken(ctx.tx, token)
    const { numero, cliente, veiculo, placa, queixa, desconto, total, validade, observacoes, situacao, criadoEm, respondidoEm } = o
    return { numero, cliente, veiculo, placa, queixa, desconto, total, validade, observacoes, situacao, criadoEm, respondidoEm, vencido: venceu(ctx, o), itens: o.itens.map(({ tipo, descricao, quantidade, valor }) => ({ tipo, descricao, quantidade, valor })) }
  }),
  'oficina.responderOrcamento': acao('publico', z.object({ token: zId, aprovar: z.boolean(), nome: zTexto('Nome', 80, 3), motivo: zOpcional('Motivo', 300) }), async (ctx, d) => {
    await responder(ctx, await porToken(ctx.tx, d.token), { aprovar: d.aprovar, por: d.nome, motivo: d.motivo })
    return { ok: true }
  }),
  /** Para quando o cliente responde por telefone ou no balcão. */
  'oficina.registrarResposta': acao('admin', z.object({ id: zId, aprovar: z.boolean(), motivo: zOpcional('Motivo', 300) }), async (ctx, d) =>
    responder(ctx, await orcamento(ctx.tx, d.id), { aprovar: d.aprovar, por: `${ctx.ator!.nome} (registrado pela oficina)`, motivo: d.motivo })),
  'oficina.atualizarOrdem': acao('admin', z.object({ id: zId, mecanico: zOpcional('Mecânico', 60), previsao: z.union([z.literal(''), zData]), recado: zOpcional('Recado', 400) }), async ({ tx }, { id, ...d }) => {
    const o = await exigir<Ordem>(tx, 'ordens', id, 'Ordem')
    if (o.situacao === 'entregue' || o.situacao === 'cancelada') falhar('regra', 'Esta ordem já foi encerrada.')
    tx.gravar<Ordem>('ordens', { ...o, ...d })
    return { ok: true }
  }),
  /** Começar o serviço baixa as peças do estoque. Cancelar devolve o que saiu. */
  'oficina.mudarSituacao': acao('admin', z.object({ id: zId, situacao: z.enum(situacoesOrdem) }), async (ctx, { id, situacao }) => {
    const o = await exigir<Ordem>(ctx.tx, 'ordens', id, 'Ordem')
    if (!proximasSituacoes[o.situacao].includes(situacao)) falhar('regra', `Uma ordem "${nomesOrdem[o.situacao]}" não pode ir para "${nomesOrdem[situacao]}".`)
    const baixar = situacao === 'em_execucao' && !o.baixado
    const devolver = situacao === 'cancelada' && o.baixado
    const mover = baixar || devolver ? await moverEstoque(ctx, o.itens, baixar ? -1 : 1, `OS ${o.numero}${devolver ? ' cancelada' : ''}`) : null
    mover?.()
    ctx.tx.gravar<Ordem>('ordens', { ...o, situacao, baixado: baixar ? true : devolver ? false : o.baixado, historico: [...o.historico, { situacao, em: ctx.agora.toISOString() }] })
    return { ok: true }
  }),
}
