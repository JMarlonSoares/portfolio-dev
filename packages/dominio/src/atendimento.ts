import { z } from 'zod'
import {
  acao, agoraLocal, dataBR, diaExtenso, ErroNegocio, exigir, falhar, hora, reais, semAcento, somarDias, zId, zOpcional, zTexto, type Contexto, type Doc,
} from './base'
import { agendar, horariosLivres, lerAjustes, type Agendamento, type Ocupacao, type Profissional, type Servico } from './agenda'
import { interpretarSimulado, type Interpretacao } from './interpretar'

export const modosAtendimento = ['regras', 'ia', 'misto'] as const
export type ModoAtendimento = (typeof modosAtendimento)[number]
export const nomesModo: Record<ModoAtendimento, string> = { regras: 'Bot por regras', ia: 'IA', misto: 'Bot + IA' }

export const esquemaEmpresa = z.object({
  nome: zTexto('Nome', 80, 2), saudacao: zTexto('Saudação', 300, 5), endereco: zTexto('Endereço', 200, 3), horario: zTexto('Horário', 200, 3),
  transferencia: zTexto('Mensagem de transferência', 300, 5), informacoes: zOpcional('Informações para a IA', 2000),
})
export type Empresa = z.output<typeof esquemaEmpresa> & Doc

interface Opcao { rotulo: string; valor: string }
interface DadosConversa { servicoId?: string; data?: string; inicio?: number; profissionalId?: string; opcoes?: Opcao[]; erros?: number; periodo?: 'manha' | 'tarde' }
export type Etapa = 'menu' | 'servico' | 'dia' | 'hora' | 'confirmar'
export interface Conversa extends Doc {
  nome: string; telefone: string; canal: 'demo' | 'whatsapp'; modo: ModoAtendimento; atendimento: 'bot' | 'fila' | 'humano'
  etapa: Etapa; dados: DadosConversa; n: number; ultima: string; ultimaEm: string; naoLidas: number; atendente: string
}
export interface Mensagem extends Doc {
  conversaId: string; autor: 'cliente' | 'bot' | 'ia' | 'humano' | 'sistema'; texto: string; opcoes: string[]; em: string; ordem: number
}
interface Resposta { texto: string; opcoes?: string[]; autor: 'bot' | 'ia' | 'sistema' }

const menu: Opcao[] = [
  { rotulo: 'Agendar', valor: 'agendar' }, { rotulo: 'Serviços e preços', valor: 'precos' }, { rotulo: 'Meus horários', valor: 'meus_horarios' },
  { rotulo: 'Endereço e horário', valor: 'endereco' }, { rotulo: 'Falar com uma pessoa', valor: 'humano' },
]
/** Aceita o número, o texto da opção ou o começo dele. */
function casar(texto: string, opcoes: Opcao[] = []): string | null {
  const t = semAcento(texto).trim()
  const n = /^\d{1,2}$/.test(t) ? opcoes[Number(t) - 1] : undefined
  return (n ?? opcoes.find((o) => semAcento(o.rotulo) === t) ?? (t.length > 3 ? opcoes.find((o) => semAcento(o.rotulo).startsWith(t)) : undefined))?.valor ?? null
}
const diaCurto = (d: string, hoje: string) => (d === hoje ? 'Hoje' : d === somarDias(hoje, 1) ? 'Amanhã' : diaExtenso(d).split('-')[0]!.split(',')[0]!.replace(/^./, (c) => c.toUpperCase())) + ` (${dataBR(d).slice(0, 5)})`

async function responder(ctx: Contexto, c: Conversa, texto: string, ia?: Interpretacao): Promise<{ respostas: Resposta[]; conversa: Conversa }> {
  const { tx } = ctx
  const hoje = agoraLocal(ctx.agora, ctx.fuso)
  const empresa = (await tx.ler<Empresa>('empresa', 'atendimento')) ?? { nome: 'nossa equipe', saudacao: 'Olá! Como posso ajudar?', endereco: 'Endereço não informado.', horario: '', transferencia: 'Vou chamar alguém da equipe.' }
  const servicos = (await tx.listar<Servico>('servicos', [['ativo', '==', true]])).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const equipe = await tx.listar<Profissional>('profissionais', [['ativo', '==', true]])
  const ajustes = await lerAjustes(tx)
  const ocupacao = await tx.listar<Ocupacao>('ocupacao', [['data', '>=', hoje.data], ['data', '<=', somarDias(hoje.data, ajustes.diasAbertos)]])
  const marcados = (await tx.listar<Agendamento>('agendamentos', [['clienteUid', '==', c.id]])).filter((a) => a.situacao === 'confirmado' && a.data >= hoje.data)

  const vagas = (s: Servico, data: string) => {
    const m = new Map<number, string>()
    for (const p of equipe) for (const h of horariosLivres({ servico: s, profissional: p, data, agora: hoje, ajustes, ocupados: ocupacao.find((o) => o.profissionalId === p.id && o.data === data)?.itens ?? [] })) if (!m.has(h)) m.set(h, p.id)
    return m
  }
  const diasComVaga = (s: Servico, n: number) => {
    const r: string[] = []
    for (let i = 0; i <= ajustes.diasAbertos && r.length < n; i++) { const d = somarDias(hoje.data, i); if (vagas(s, d).size) r.push(d) }
    return r
  }

  const usaMenu = c.modo !== 'ia'
  const falas: Resposta[] = []
  let conversa: Conversa = { ...c, dados: { ...c.dados } }
  let autor: 'bot' | 'ia' = usaMenu ? 'bot' : 'ia'
  const dizer = (t: string, opcoes?: Opcao[]) => { falas.push({ texto: t, autor, ...(opcoes && { opcoes: opcoes.map((o) => o.rotulo) }) }) }
  const ir = (etapa: Etapa, dados: DadosConversa) => { conversa = { ...conversa, etapa, dados } }
  const oferecerMenu = (t: string) => {
    if (usaMenu) { ir('menu', { opcoes: menu }); dizer(t, menu) } else { ir('menu', {}); dizer(t) }
  }

  /** Pergunta só o que falta. Vale para os três modos. */
  const seguir = (d: DadosConversa) => {
    const s = servicos.find((x) => x.id === d.servicoId)
    if (!s) {
      const opcoes = servicos.map((x) => ({ rotulo: x.nome, valor: x.id }))
      ir('servico', { ...d, servicoId: undefined, opcoes })
      return dizer('Qual serviço você quer agendar?', opcoes)
    }
    if (!d.data || !vagas(s, d.data).size) {
      const opcoes = diasComVaga(s, 5).map((x) => ({ rotulo: diaCurto(x, hoje.data), valor: x }))
      if (!opcoes.length) { oferecerMenu(`Não há vagas para ${s.nome} nos próximos dias. Posso chamar alguém da equipe, se quiser.`); return }
      const cheio = d.data ? `Não há vaga para ${s.nome} em ${dataBR(d.data).slice(0, 5)}. ` : ''
      ir('dia', { ...d, data: undefined, inicio: undefined, opcoes })
      return dizer(`${cheio}Tenho vaga para ${s.nome} nestes dias. Qual prefere?`, opcoes)
    }
    const livres = vagas(s, d.data)
    if (d.inicio === undefined || !livres.has(d.inicio)) {
      let horas = [...livres.keys()].sort((a, b) => a - b)
      const doPeriodo = horas.filter((h) => (d.periodo === 'manha' ? h < 720 : d.periodo === 'tarde' ? h >= 720 : true))
      if (doPeriodo.length) horas = doPeriodo
      const pedido = d.inicio
      if (pedido !== undefined) horas = [...horas].sort((a, b) => Math.abs(a - pedido) - Math.abs(b - pedido)).slice(0, 4).sort((a, b) => a - b)
      else if (horas.length > 8) horas = Array.from({ length: 8 }, (_, i) => horas[Math.floor((i * horas.length) / 8)]!)
      const opcoes = horas.map((h) => ({ rotulo: hora(h), valor: String(h) }))
      ir('hora', { ...d, inicio: undefined, opcoes })
      return dizer(`${pedido !== undefined ? `${hora(pedido)} não está livre. ` : ''}Horários para ${s.nome}, ${diaExtenso(d.data)}:`, opcoes)
    }
    const profissionalId = livres.get(d.inicio)!
    const opcoes = [{ rotulo: 'Confirmar', valor: 'sim' }, { rotulo: 'Escolher outro horário', valor: 'nao' }]
    ir('confirmar', { ...d, profissionalId, opcoes })
    dizer(`${s.nome} com ${equipe.find((p) => p.id === profissionalId)?.nome}, ${diaExtenso(d.data)}, às ${hora(d.inicio)}. Valor: ${reais(s.preco)}. Confirma?`, opcoes)
  }
  const concluir = async () => {
    const d = conversa.dados
    if (conversa.etapa !== 'confirmar' || !d.servicoId || !d.profissionalId || !d.data || d.inicio === undefined) return seguir(d)
    try {
      const a = await agendar(ctx, {
        servicoId: d.servicoId, profissionalId: d.profissionalId, data: d.data, inicio: d.inicio, nome: c.nome, telefone: c.telefone, observacao: '', clienteUid: c.id, origem: 'conversa',
      })
      ir('menu', usaMenu ? { opcoes: menu } : {})
      dizer(`Pronto! ${a.servico} com ${a.profissional}, ${diaExtenso(a.data)}, às ${hora(a.inicio)}. ${empresa.endereco}`)
    } catch (e) {
      if (!(e instanceof ErroNegocio)) throw e
      seguir({ servicoId: d.servicoId, data: d.data })
    }
  }
  const atender = async (i: Interpretacao['intencao'], extra: DadosConversa = {}) => {
    if (i === 'humano') {
      conversa = { ...conversa, atendimento: 'fila', etapa: 'menu', dados: {} }
      return dizer(empresa.transferencia)
    }
    if (i === 'precos') return oferecerMenu(`${servicos.map((s) => `${s.nome}: ${reais(s.preco)} (${s.duracao} min)`).join('\n')}\n\nQuer agendar?`)
    if (i === 'endereco') return oferecerMenu(`${empresa.endereco}\n${empresa.horario}`)
    if (i === 'meus_horarios') return oferecerMenu(marcados.length ? marcados.map((a) => `${a.servico}: ${diaExtenso(a.data)}, às ${hora(a.inicio)}`).join('\n') : 'Não encontrei horários marcados nesta conversa.')
    if (i === 'saudacao') return oferecerMenu(empresa.saudacao)
    if (i === 'confirmar') return concluir()
    if (i === 'agendar') {
      const { opcoes: _o, erros: _e, profissionalId: _p, ...antes } = conversa.etapa === 'menu' ? {} as DadosConversa : conversa.dados
      const novos = Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== undefined && v !== null))
      return seguir({ ...antes, ...novos })
    }
    return undefined
  }

  // 1) Regras: menu e opções numeradas.
  if (usaMenu) {
    const t = semAcento(texto).trim()
    if (['menu', '0', 'voltar', 'inicio'].includes(t)) { oferecerMenu('Como posso ajudar?'); return { respostas: falas, conversa } }
    if (conversa.n <= 1 || (conversa.etapa === 'menu' && /^(oi|ola|bom dia|boa tarde|boa noite)\b/.test(t) && t.length < 14)) { oferecerMenu(empresa.saudacao); if (c.modo === 'regras' || t.length < 14) return { respostas: falas, conversa }; falas.pop() }
    const valor = casar(texto, conversa.etapa === 'menu' ? menu : conversa.dados.opcoes)
    if (valor) {
      const d = conversa.dados
      if (conversa.etapa === 'menu') await atender(valor as Interpretacao['intencao'])
      else if (conversa.etapa === 'servico') seguir({ ...d, servicoId: valor, erros: 0 })
      else if (conversa.etapa === 'dia') seguir({ ...d, data: valor, erros: 0 })
      else if (conversa.etapa === 'hora') seguir({ ...d, inicio: Number(valor), erros: 0 })
      else if (valor === 'sim') await concluir()
      else seguir({ servicoId: d.servicoId })
      return { respostas: falas, conversa }
    }
    if (c.modo === 'regras') {
      const erros = (conversa.dados.erros ?? 0) + 1
      const opcoes = conversa.etapa === 'menu' ? menu : conversa.dados.opcoes
      conversa = { ...conversa, dados: { ...conversa.dados, erros } }
      dizer(erros >= 2 ? 'Ainda não entendi. Responda com o número de uma opção, ou digite "menu" para falar com uma pessoa.' : 'Não entendi. Escolha uma das opções:', opcoes)
      return { respostas: falas, conversa }
    }
  }
  // 2) IA: interpreta a frase; o sistema confere e conduz.
  autor = 'ia'
  const r = ia ?? interpretarSimulado(texto, { servicos, hoje: hoje.data })
  if (r.intencao === 'negar') {
    if (conversa.etapa === 'menu') oferecerMenu('Tudo bem. Se precisar, é só chamar.')
    else seguir({ servicoId: r.servicoId ?? conversa.dados.servicoId, data: r.data ?? undefined, inicio: r.minutos ?? undefined, periodo: r.periodo ?? undefined })
  } else if (r.intencao === 'outro') {
    if (conversa.etapa !== 'menu') dizer('Não entendi essa parte. Pode escolher uma opção ou escrever de outro jeito?', conversa.dados.opcoes)
    else oferecerMenu(r.resposta?.slice(0, 700) || 'Posso agendar um horário, passar preços e endereço ou chamar uma pessoa da equipe. O que prefere?')
  } else {
    await atender(r.intencao, { servicoId: r.servicoId && servicos.some((s) => s.id === r.servicoId) ? r.servicoId : undefined, data: r.data ?? undefined, inicio: r.minutos ?? undefined, periodo: r.periodo ?? undefined })
  }
  return { respostas: falas, conversa }
}

const registrar = (ctx: Contexto, c: Conversa, m: Pick<Mensagem, 'autor' | 'texto'> & { opcoes?: string[] }): Conversa => {
  const n = c.n + 1
  ctx.tx.gravar<Mensagem>('mensagens', { id: ctx.tx.novoId(), conversaId: c.id, opcoes: [], ...m, em: ctx.agora.toISOString(), ordem: n })
  return { ...c, n, ultima: m.texto.slice(0, 120), ultimaEm: ctx.agora.toISOString() }
}

/** Entrada única de mensagens: o simulador e o webhook da Meta passam por aqui. */
export async function receberMensagem(ctx: Contexto, p: { conversa: Conversa; texto: string; ia?: Interpretacao }) {
  const texto = p.texto.trim().slice(0, 1000)
  if (!texto) falhar('entrada', 'Escreva uma mensagem.')
  const original = { ...p.conversa, n: p.conversa.n + 1 }
  const r = p.conversa.atendimento === 'bot' ? await responder(ctx, original, texto, p.ia) : { respostas: [], conversa: original }
  let c = registrar(ctx, { ...r.conversa, n: p.conversa.n }, { autor: 'cliente', texto })
  for (const f of r.respostas) c = registrar(ctx, c, f)
  if (p.conversa.atendimento === 'bot' && c.atendimento === 'fila') c = registrar(ctx, c, { autor: 'sistema', texto: 'Conversa transferida para a equipe.' })
  ctx.tx.gravar('conversas', { ...c, naoLidas: c.atendimento === 'bot' ? 0 : p.conversa.naoLidas + 1 })
}
export const novaConversa = (id: string, d: Pick<Conversa, 'nome' | 'telefone' | 'canal' | 'modo'>, agora: Date): Conversa => ({
  id, ...d, atendimento: 'bot', etapa: 'menu', dados: {}, n: 0, ultima: '', ultimaEm: agora.toISOString(), naoLidas: 0, atendente: '',
})
const soSimulador = (ctx: Contexto) => { if (!ctx.simulador) falhar('permissao', 'O simulador só existe na demonstração.') }
const abrir = (ctx: Contexto, id: string) => exigir<Conversa>(ctx.tx, 'conversas', id, 'Conversa')
const zModo = z.enum(modosAtendimento)

export const acoesAtendimento = {
  'atendimento.iniciar': acao('publico', z.object({ nome: zTexto('Nome', 60, 2), modo: zModo }), async (ctx, d) => {
    soSimulador(ctx)
    const id = ctx.tx.novoId()
    ctx.tx.gravar('conversas', novaConversa(id, { ...d, telefone: '(00) 90000-0000', canal: 'demo' }, ctx.agora))
    return { id }
  }),
  'atendimento.simular': acao('publico', z.object({ conversaId: zId, texto: zTexto('Mensagem', 1000) }), async (ctx, d) => {
    soSimulador(ctx)
    await receberMensagem(ctx, { conversa: await abrir(ctx, d.conversaId), texto: d.texto })
    return { ok: true }
  }),
  'atendimento.simularModo': acao('publico', z.object({ conversaId: zId, modo: zModo }), async (ctx, d) => {
    soSimulador(ctx)
    ctx.tx.gravar<Conversa>('conversas', { ...(await abrir(ctx, d.conversaId)), modo: d.modo, etapa: 'menu', dados: {} })
    return { ok: true }
  }),
  'atendimento.modo': acao('admin', z.object({ conversaId: zId, modo: zModo }), async (ctx, d) => {
    ctx.tx.gravar<Conversa>('conversas', { ...(await abrir(ctx, d.conversaId)), modo: d.modo, etapa: 'menu', dados: {} })
    return { ok: true }
  }),
  'atendimento.assumir': acao('admin', z.object({ conversaId: zId }), async (ctx, { conversaId }) => {
    const c = await abrir(ctx, conversaId)
    if (c.atendimento === 'humano') return { ok: true }
    ctx.tx.gravar<Conversa>('conversas', { ...registrar(ctx, c, { autor: 'sistema', texto: `${ctx.ator!.nome} assumiu a conversa.` }), atendimento: 'humano', atendente: ctx.ator!.nome, naoLidas: 0, etapa: 'menu', dados: {} })
    return { ok: true }
  }),
  'atendimento.responder': acao('admin', z.object({ conversaId: zId, texto: zTexto('Mensagem', 1000) }), async (ctx, d) => {
    const c = await abrir(ctx, d.conversaId)
    if (c.atendimento !== 'humano') falhar('regra', 'Assuma a conversa antes de responder.')
    ctx.tx.gravar<Conversa>('conversas', { ...registrar(ctx, c, { autor: 'humano', texto: d.texto }), naoLidas: 0 })
    return { ok: true }
  }),
  'atendimento.devolver': acao('admin', z.object({ conversaId: zId }), async (ctx, { conversaId }) => {
    const c = await abrir(ctx, conversaId)
    if (c.atendimento === 'bot') return { ok: true }
    ctx.tx.gravar<Conversa>('conversas', { ...registrar(ctx, c, { autor: 'sistema', texto: 'Conversa devolvida ao atendimento automático.' }), atendimento: 'bot', atendente: '', naoLidas: 0, etapa: 'menu', dados: {} })
    return { ok: true }
  }),
  'atendimento.excluir': acao('admin', z.object({ conversaId: zId }), async ({ tx }, { conversaId }) => {
    const ms = await tx.listar<Mensagem>('mensagens', [['conversaId', '==', conversaId]])
    // Uma transação do Firestore aceita até 500 gravações.
    if (ms.length > 450) falhar('limite', 'Conversa longa demais para excluir por aqui.')
    ms.forEach((m) => tx.apagar('mensagens', m.id))
    tx.apagar('conversas', conversaId)
    return { ok: true }
  }),
}
