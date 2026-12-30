import { z } from 'zod'
import {
  acao, agoraLocal, diasEntre, diaSemana, exigir, falhar, somarDias, zCentavos, zData, zId, zMinutos, zOpcional, zTelefone, zTexto,
  type Contexto, type Doc, type Tx,
} from './base'
import type { Cliente } from './comum'

export const esquemaServico = z.object({
  nome: zTexto('Nome', 80, 2), descricao: zOpcional('Descrição', 300),
  duracao: z.number().int('Informe a duração em minutos.').min(5, 'A duração mínima é de 5 minutos.').max(480, 'A duração máxima é de 8 horas.'),
  preco: zCentavos, ativo: z.boolean(),
})
export type Servico = z.output<typeof esquemaServico> & Doc

const esquemaPeriodo = z.object({ inicio: zMinutos, fim: zMinutos }).refine((p) => p.fim > p.inicio, 'O fim do expediente deve ser depois do início.')
export type Periodo = z.output<typeof esquemaPeriodo>
export const esquemaProfissional = z.object({
  nome: zTexto('Nome', 80, 2), funcao: zOpcional('Função', 80),
  servicos: z.array(zId).min(1, 'Escolha pelo menos um serviço.').max(60),
  /** Sete posições, de domingo a sábado. Dia sem período é folga. */
  jornada: z.array(z.object({ periodos: z.array(esquemaPeriodo).max(3) })).length(7),
  ativo: z.boolean(),
})
export type Profissional = z.output<typeof esquemaProfissional> & Doc

export const esquemaAjustesAgenda = z.object({
  intervalo: z.number().int().min(5, 'Use intervalos de 5 a 120 minutos.').max(120, 'Use intervalos de 5 a 120 minutos.'),
  antecedencia: z.number().int().min(0).max(10080, 'A antecedência máxima é de 7 dias.'),
  limiteCancelar: z.number().int().min(0).max(168, 'O limite máximo é de 168 horas.'),
  diasAbertos: z.number().int().min(1, 'Abra pelo menos 1 dia.').max(180, 'Abra no máximo 180 dias.'),
})
export type AjustesAgenda = z.output<typeof esquemaAjustesAgenda>
export const ajustesPadrao: AjustesAgenda = { intervalo: 30, antecedencia: 60, limiteCancelar: 4, diasAbertos: 30 }

export const situacoesAgendamento = ['confirmado', 'concluido', 'faltou', 'cancelado'] as const
export type SituacaoAgendamento = (typeof situacoesAgendamento)[number]
export interface Agendamento extends Doc {
  servicoId: string; servico: string; profissionalId: string; profissional: string
  data: string; inicio: number; fim: number; preco: number
  clienteUid: string; cliente: string; telefone: string; observacao: string
  situacao: SituacaoAgendamento; origem: 'site' | 'painel' | 'conversa'; criadoEm: string
}
/** Pública e sem dados pessoais: é daqui que saem os horários livres. */
export interface Ocupacao extends Doc { profissionalId: string; data: string; itens: { ref: string; inicio: number; fim: number }[] }
export interface Bloqueio extends Doc { profissionalId: string; data: string; inicio: number; fim: number; motivo: string }

export const idOcupacao = (profissionalId: string, data: string) => `${profissionalId}_${data}`
export const cruza = (a: { inicio: number; fim: number }, b: { inicio: number; fim: number }) => a.inicio < b.fim && b.inicio < a.fim

interface PedidoHorarios {
  servico: Pick<Servico, 'id' | 'duracao'>; profissional: Profissional; data: string
  ocupados: Ocupacao['itens']; agora: { data: string; minutos: number }; ajustes: AjustesAgenda
  /** Ao remarcar, o próprio agendamento não conta como ocupado. */
  ignorar?: string; semAntecedencia?: boolean
}
export function horariosLivres(p: PedidoHorarios): number[] {
  const { servico, profissional, data, agora, ajustes } = p
  const dias = diasEntre(agora.data, data)
  if (dias < 0 || dias > ajustes.diasAbertos || !profissional.ativo || !profissional.servicos.includes(servico.id)) return []
  const minimo = agora.minutos + (p.semAntecedencia ? 0 : ajustes.antecedencia) - dias * 1440
  const ocupados = p.ocupados.filter((o) => o.ref !== p.ignorar)
  const livres: number[] = []
  for (const per of profissional.jornada[diaSemana(data)]?.periodos ?? []) {
    for (let i = per.inicio; i + servico.duracao <= per.fim; i += ajustes.intervalo) {
      const vaga = { inicio: i, fim: i + servico.duracao }
      if (i >= minimo && !ocupados.some((o) => cruza(o, vaga))) livres.push(i)
    }
  }
  return livres
}

export const lerAjustes = async (tx: Tx): Promise<AjustesAgenda> => ({ ...ajustesPadrao, ...(await tx.ler<AjustesAgenda & Doc>('ajustes', 'agenda')) })
const lerOcupacao = async (tx: Tx, profissionalId: string, data: string): Promise<Ocupacao> =>
  (await tx.ler<Ocupacao>('ocupacao', idOcupacao(profissionalId, data))) ?? { id: idOcupacao(profissionalId, data), profissionalId, data, itens: [] }
const semRef = (o: Ocupacao, ref: string): Ocupacao => ({ ...o, itens: o.itens.filter((i) => i.ref !== ref) })
const comItem = (o: Ocupacao, item: Ocupacao['itens'][number]): Ocupacao => ({ ...o, itens: [...o.itens, item].sort((a, b) => a.inicio - b.inicio) })

async function conferirVaga(ctx: Contexto, v: { servicoId: string; profissionalId: string; data: string; inicio: number; ignorar?: string }) {
  const { tx } = ctx
  const servico = await exigir<Servico>(tx, 'servicos', v.servicoId, 'Serviço')
  const profissional = await exigir<Profissional>(tx, 'profissionais', v.profissionalId, 'Profissional')
  const ocupacao = await lerOcupacao(tx, v.profissionalId, v.data)
  const ajustes = await lerAjustes(tx)
  if (!servico.ativo) falhar('regra', 'Este serviço não está disponível.')
  const livres = horariosLivres({
    servico, profissional, data: v.data, ocupados: ocupacao.itens, agora: agoraLocal(ctx.agora, ctx.fuso), ajustes, ignorar: v.ignorar, semAntecedencia: ctx.ator?.papel === 'admin',
  })
  if (!livres.includes(v.inicio)) falhar('conflito', 'Este horário acabou de ficar indisponível. Escolha outro.')
  return { servico, profissional, ocupacao }
}

export interface PedidoAgendar {
  servicoId: string; profissionalId: string; data: string; inicio: number
  nome: string; telefone: string; observacao: string; clienteUid: string; origem: Agendamento['origem']
}
/** Usada pelo site, pelo painel e pelo atendimento por conversa. */
export async function agendar(ctx: Contexto, p: PedidoAgendar): Promise<Agendamento> {
  const { tx } = ctx
  const { servico, profissional, ocupacao } = await conferirVaga(ctx, p)
  const cadastro = p.clienteUid ? await tx.ler<Cliente>('clientes', p.clienteUid) : null
  const a: Agendamento = {
    id: tx.novoId(), servicoId: servico.id, servico: servico.nome, profissionalId: profissional.id, profissional: profissional.nome,
    data: p.data, inicio: p.inicio, fim: p.inicio + servico.duracao, preco: servico.preco, clienteUid: p.clienteUid, cliente: p.nome,
    telefone: p.telefone, observacao: p.observacao, situacao: 'confirmado', origem: p.origem, criadoEm: ctx.agora.toISOString(),
  }
  tx.gravar('agendamentos', a)
  tx.gravar('ocupacao', comItem(ocupacao, { ref: a.id, inicio: a.inicio, fim: a.fim }))
  if (p.clienteUid) {
    tx.gravar<Cliente>('clientes', {
      id: p.clienteUid, nome: p.nome, telefone: p.telefone, email: cadastro?.email ?? (ctx.ator?.uid === p.clienteUid ? ctx.ator.email : ''),
      observacoes: cadastro?.observacoes ?? '', criadoEm: cadastro?.criadoEm ?? ctx.agora.toISOString(),
    })
  }
  return a
}

async function abrirParaMudar(ctx: Contexto, id: string) {
  const a = await exigir<Agendamento>(ctx.tx, 'agendamentos', id, 'Agendamento')
  const admin = ctx.ator?.papel === 'admin'
  if (!admin && a.clienteUid !== ctx.ator?.uid) falhar('permissao', 'Este agendamento é de outra conta.')
  if (a.situacao !== 'confirmado') falhar('regra', 'Só agendamentos confirmados podem mudar.')
  const { limiteCancelar } = await lerAjustes(ctx.tx)
  const agora = agoraLocal(ctx.agora, ctx.fuso)
  const faltam = diasEntre(agora.data, a.data) * 1440 + a.inicio - agora.minutos
  if (!admin && faltam < limiteCancelar * 60) falhar('regra', `Mudanças pelo site só até ${limiteCancelar} h antes. Fale com a equipe.`)
  return a
}

export const acoesAgenda = {
  'agenda.agendar': acao('logado', z.object({
    servicoId: zId, profissionalId: zId, data: zData, inicio: zMinutos, nome: zTexto('Nome', 100, 2), telefone: zTelefone, observacao: zOpcional('Observação', 300),
  }), async (ctx, d) => {
    const admin = ctx.ator!.papel === 'admin'
    const { id } = await agendar(ctx, { ...d, clienteUid: admin ? '' : ctx.ator!.uid, origem: admin ? 'painel' : 'site' })
    return { id }
  }),
  'agenda.remarcar': acao('logado', z.object({ id: zId, profissionalId: zId, data: zData, inicio: zMinutos }), async (ctx, d) => {
    const a = await abrirParaMudar(ctx, d.id)
    const { profissional, ocupacao } = await conferirVaga(ctx, { ...d, servicoId: a.servicoId, ignorar: a.id })
    const mesmoDia = idOcupacao(a.profissionalId, a.data) === ocupacao.id
    const antiga = mesmoDia ? null : await lerOcupacao(ctx.tx, a.profissionalId, a.data)
    const fim = d.inicio + (a.fim - a.inicio)
    // O serviço pode ter mudado de duração: confere de novo com a duração original.
    if (ocupacao.itens.some((i) => i.ref !== a.id && cruza(i, { inicio: d.inicio, fim }))) falhar('conflito', 'Este horário acabou de ficar indisponível. Escolha outro.')
    if (antiga) ctx.tx.gravar('ocupacao', semRef(antiga, a.id))
    ctx.tx.gravar('ocupacao', comItem(semRef(ocupacao, a.id), { ref: a.id, inicio: d.inicio, fim }))
    ctx.tx.gravar<Agendamento>('agendamentos', { ...a, profissionalId: profissional.id, profissional: profissional.nome, data: d.data, inicio: d.inicio, fim })
    return { ok: true }
  }),
  'agenda.cancelar': acao('logado', z.object({ id: zId }), async (ctx, { id }) => {
    const a = await abrirParaMudar(ctx, id)
    const o = await lerOcupacao(ctx.tx, a.profissionalId, a.data)
    ctx.tx.gravar('ocupacao', semRef(o, id))
    ctx.tx.gravar<Agendamento>('agendamentos', { ...a, situacao: 'cancelado' })
    return { ok: true }
  }),
  'agenda.concluir': acao('admin', z.object({ id: zId, situacao: z.enum(['concluido', 'faltou', 'confirmado']) }), async ({ tx }, { id, situacao }) => {
    const a = await exigir<Agendamento>(tx, 'agendamentos', id, 'Agendamento')
    if (a.situacao === 'cancelado') falhar('regra', 'Este agendamento foi cancelado. Crie um novo.')
    tx.gravar<Agendamento>('agendamentos', { ...a, situacao })
    return { ok: true }
  }),
  'agenda.bloquear': acao('admin', z.object({ profissionalId: zId, data: zData, inicio: zMinutos, fim: zMinutos, motivo: zOpcional('Motivo', 120) })
    .refine((b) => b.fim > b.inicio, 'O fim do bloqueio deve ser depois do início.'), async (ctx, b) => {
    const { tx } = ctx
    await exigir(tx, 'profissionais', b.profissionalId, 'Profissional')
    const o = await lerOcupacao(tx, b.profissionalId, b.data)
    if (b.data < agoraLocal(ctx.agora, ctx.fuso).data) falhar('regra', 'Escolha hoje ou uma data futura.')
    if (o.itens.some((i) => cruza(i, b))) falhar('conflito', 'Já existe agendamento ou bloqueio nesse período. Remarque antes de bloquear.')
    const id = tx.novoId()
    tx.gravar<Bloqueio>('bloqueios', { id, ...b })
    tx.gravar('ocupacao', comItem(o, { ref: id, inicio: b.inicio, fim: b.fim }))
    return { id }
  }),
  'agenda.desbloquear': acao('admin', z.object({ id: zId }), async ({ tx }, { id }) => {
    const b = await exigir<Bloqueio>(tx, 'bloqueios', id, 'Bloqueio')
    const o = await lerOcupacao(tx, b.profissionalId, b.data)
    tx.gravar('ocupacao', semRef(o, id))
    tx.apagar('bloqueios', id)
    return { ok: true }
  }),
}
/** Próximos dias em que há expediente, para montar o seletor. */
export const proximosDias = (hoje: string, n: number) => Array.from({ length: n + 1 }, (_, i) => somarDias(hoje, i))
