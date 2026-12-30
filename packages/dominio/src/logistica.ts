import { z } from 'zod'
import { acao, exigir, falhar, proximoNumero, zId, zOpcional, zTelefone, zTelefoneOpcional, zTexto, type Contexto, type Doc } from './base'

export interface Ponto { lat: number; lng: number }
const zPonto = z.object({ lat: z.number({ error: 'Marque o local no mapa.' }).min(-90).max(90), lng: z.number({ error: 'Marque o local no mapa.' }).min(-180).max(180) }, { error: 'Marque o local no mapa.' })
export function metros(a: Ponto, b: Ponto) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)))
}
export const distanciaTotal = (inicio: Ponto, ps: Ponto[]) => ps.reduce((s, p, i) => s + metros(i ? ps[i - 1]! : inicio, p), 0)
/** Vizinho mais próximo e depois trocas de trechos (2-opt). Distância em linha reta, sem trânsito. */
export function otimizarRota<T extends Ponto>(inicio: Ponto, pontos: T[]): T[] {
  const resta = [...pontos]; let rota: T[] = []; let atual = inicio
  while (resta.length) { let k = 0; for (let i = 1; i < resta.length; i++) if (metros(atual, resta[i]!) < metros(atual, resta[k]!)) k = i; atual = resta[k]!; rota.push(...resta.splice(k, 1)) }
  for (let melhorou = true, voltas = 0; melhorou && voltas < 50; voltas++) {
    melhorou = false
    for (let i = 0; i < rota.length - 1; i++) for (let j = i + 1; j < rota.length; j++) {
      const antes = i ? rota[i - 1]! : inicio; const depois = rota[j + 1]
      const ganho = metros(antes, rota[i]!) + (depois ? metros(rota[j]!, depois) : 0) - metros(antes, rota[j]!) - (depois ? metros(rota[i]!, depois) : 0)
      if (ganho > 0.5) { rota = [...rota.slice(0, i), ...rota.slice(i, j + 1).reverse(), ...rota.slice(j + 1)]; melhorou = true }
    }
  }
  return distanciaTotal(inicio, rota) <= distanciaTotal(inicio, pontos) ? rota : [...pontos]
}

export interface Posicao extends Doc, Ponto { precisao: number; em: string; simulado: boolean; uid: string }
export const PRECISAO_MAXIMA = 50
const VELOCIDADE_MAXIMA = 42 // metros por segundo, cerca de 150 km/h
/** Devolve o motivo para descartar a leitura, ou null se ela serve. */
export function avaliarLeitura(anterior: Pick<Posicao, 'lat' | 'lng' | 'em' | 'precisao'> | null, nova: Pick<Posicao, 'lat' | 'lng' | 'em' | 'precisao'>, agora: Date): string | null {
  const t = Date.parse(nova.em)
  if (nova.precisao > PRECISAO_MAXIMA) return `precisão de ${Math.round(nova.precisao)} m, acima do limite de ${PRECISAO_MAXIMA} m`
  if (agora.getTime() - t > 120_000 || t - agora.getTime() > 60_000) return 'horário fora do intervalo aceito'
  if (!anterior) return null
  const s = (t - Date.parse(anterior.em)) / 1000
  if (s <= 0) return 'leitura mais antiga que a última'
  // A margem de erro das duas leituras não conta como deslocamento.
  if (Math.max(0, metros(anterior, nova) - anterior.precisao - nova.precisao) / s > VELOCIDADE_MAXIMA) return 'salto impossível para o tempo decorrido'
  return null
}

const esquemaEntregador = z.object({ nome: zTexto('Nome', 80, 2), telefone: zTelefone, veiculo: zTexto('Veículo', 60, 2), uid: zOpcional('Código da conta', 128), ativo: z.boolean() })
export type Entregador = z.output<typeof esquemaEntregador> & Doc
export const situacoesEntrega = ['pendente', 'em_rota', 'entregue', 'ocorrencia', 'cancelada'] as const
export type SituacaoEntrega = (typeof situacoesEntrega)[number]
export const nomesEntrega: Record<SituacaoEntrega, string> = { pendente: 'Pendente', em_rota: 'Em rota', entregue: 'Entregue', ocorrencia: 'Não entregue', cancelada: 'Cancelada' }
const esquemaEntrega = z.object({ cliente: zTexto('Cliente', 80, 2), telefone: zTelefoneOpcional, endereco: zTexto('Endereço', 160, 5), ponto: zPonto, observacao: zOpcional('Observação', 300) })
export type Entrega = Omit<z.output<typeof esquemaEntrega>, 'ponto'> & Ponto & Doc & {
  numero: number; codigo: string; situacao: SituacaoEntrega; entregadorId: string; entregadorUid: string; entregador: string; ordem: number; motivo: string; historico: { situacao: SituacaoEntrega; em: string }[]; criadoEm: string; temComprovante: boolean
}
const zImagem = (nome: string, max: number) => z.string().max(max, `${nome}: imagem grande demais.`).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/, `${nome}: imagem inválida.`)
export interface Comprovante extends Doc { entregaId: string; nome: string; assinatura: string; foto: string; em: string; entregadorUid: string }
export interface Consentimento extends Doc { uid: string; aceito: boolean; em: string; versao: number }
export const VERSAO_CONSENTIMENTO = 1

const ativas = (e: Entrega) => e.situacao === 'pendente' || e.situacao === 'em_rota'
export const porOrdem = (a: Entrega, b: Entrega) => a.ordem - b.ordem || a.numero - b.numero
const mover = (ctx: Contexto, e: Entrega, situacao: SituacaoEntrega, extra: Partial<Entrega> = {}) => ctx.tx.gravar<Entrega>('entregas', { ...e, ...extra, situacao, historico: [...e.historico, { situacao, em: ctx.agora.toISOString() }] })
/** O administrador escolhe o entregador; o entregador só mexe na própria rota. */
async function resolver(ctx: Contexto, id?: string): Promise<Entregador> {
  if (ctx.ator!.papel === 'admin') return exigir<Entregador>(ctx.tx, 'entregadores', id || falhar('entrada', 'Escolha o entregador.'), 'Entregador')
  const [eu] = await ctx.tx.listar<Entregador>('entregadores', [['uid', '==', ctx.ator!.uid]])
  if (!eu?.ativo) return falhar('permissao', 'Sua conta não está ligada a um entregador ativo.')
  return id && id !== eu.id ? falhar('permissao', 'Esta rota é de outro entregador.') : eu
}
const rotaDe = async (ctx: Contexto, entregadorId: string) => (await ctx.tx.listar<Entrega>('entregas', [['entregadorId', '==', entregadorId]])).filter(ativas).sort(porOrdem)
async function minhaEntrega(ctx: Contexto, id: string) {
  const e = await exigir<Entrega>(ctx.tx, 'entregas', id, 'Entrega')
  if (ctx.ator!.papel !== 'admin' && e.entregadorUid !== ctx.ator!.uid) falhar('permissao', 'Esta entrega é de outro entregador.')
  return e.situacao === 'em_rota' ? e : falhar('regra', 'Inicie a rota antes de encerrar a entrega.')
}
const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => letras[b % letras.length]).join('')
export const zCodigoRastreio = z.string().trim().toUpperCase().transform((c) => c.replace(/[\s-]/g, '')).pipe(z.string().regex(/^[A-Z0-9]{10}$/, 'O código tem 10 letras e números.'))
export interface Rastreio { numero: number; situacao: SituacaoEntrega; historico: Entrega['historico']; destino: Ponto | null; entregador: string; veiculo: string; posicao: (Ponto & { em: string }) | null; antes: number }

export const acoesLogistica = {
  'logistica.salvarEntregador': acao('admin', esquemaEntregador.extend({ id: zId.optional() }), async (ctx, { id, ...d }) => {
    const { tx } = ctx
    if (id) await exigir(tx, 'entregadores', id, 'Entregador')
    if (d.uid && (await tx.listar<Entregador>('entregadores', [['uid', '==', d.uid]])).some((e) => e.id !== id)) falhar('conflito', 'Esta conta já está ligada a outro entregador.')
    const rota = id ? await rotaDe(ctx, id) : []
    if (!d.ativo && rota.length) falhar('regra', 'Este entregador tem entregas abertas. Passe-as para outro antes.')
    const novo = id ?? tx.novoId()
    tx.gravar<Entregador>('entregadores', { id: novo, ...d })
    for (const e of rota) if (e.entregadorUid !== d.uid || e.entregador !== d.nome) tx.gravar<Entrega>('entregas', { ...e, entregadorUid: d.uid, entregador: d.nome })
    return { id: novo }
  }),
  'logistica.salvarEntrega': acao('admin', esquemaEntrega.extend({ id: zId.optional() }), async ({ tx, agora }, { id, ponto, ...d }) => {
    const antes = id ? await exigir<Entrega>(tx, 'entregas', id, 'Entrega') : null
    if (antes && antes.situacao !== 'pendente') falhar('regra', 'Só entregas pendentes podem ser editadas.')
    if (antes) { tx.gravar<Entrega>('entregas', { ...antes, ...d, ...ponto }); return { id: antes.id, codigo: antes.codigo } }
    const n = await proximoNumero(tx, 'entregas')
    const em = agora.toISOString(); const novo = tx.novoId(); const codigo = novoCodigo()
    n.salvar()
    tx.gravar<Entrega>('entregas', { id: novo, ...d, ...ponto, numero: n.valor, codigo, situacao: 'pendente', entregadorId: '', entregadorUid: '', entregador: '', ordem: 0, motivo: '', historico: [{ situacao: 'pendente', em }], criadoEm: em, temComprovante: false })
    return { id: novo, codigo }
  }),
  'logistica.atribuir': acao('admin', z.object({ entregaId: zId, entregadorId: z.union([z.literal(''), zId]) }), async (ctx, d) => {
    const e = await exigir<Entrega>(ctx.tx, 'entregas', d.entregaId, 'Entrega')
    if (e.situacao !== 'pendente') falhar('regra', 'Só entregas pendentes podem mudar de entregador.')
    const quem = d.entregadorId ? await exigir<Entregador>(ctx.tx, 'entregadores', d.entregadorId, 'Entregador') : null
    if (quem && !quem.ativo) falhar('regra', 'Este entregador está inativo.')
    const fim = quem ? Math.max(0, ...(await rotaDe(ctx, quem.id)).map((x) => x.ordem)) + 1 : 0
    ctx.tx.gravar<Entrega>('entregas', { ...e, entregadorId: quem?.id ?? '', entregadorUid: quem?.uid ?? '', entregador: quem?.nome ?? '', ordem: fim })
    return { ok: true }
  }),
  'logistica.ordenar': acao('equipe', z.object({ entregadorId: zId.optional(), ids: z.array(zId).min(1).max(100) }), async (ctx, d) => {
    const quem = await resolver(ctx, d.entregadorId)
    const rota = await rotaDe(ctx, quem.id)
    if (rota.length !== d.ids.length || new Set(d.ids).size !== d.ids.length || rota.some((e) => !d.ids.includes(e.id))) falhar('conflito', 'A rota mudou. Confira as paradas e tente de novo.')
    for (const e of rota) ctx.tx.gravar<Entrega>('entregas', { ...e, ordem: d.ids.indexOf(e.id) + 1 })
    return { ok: true }
  }),
  'logistica.iniciarRota': acao('equipe', z.object({ entregadorId: zId.optional() }), async (ctx, d) => {
    const pendentes = (await rotaDe(ctx, (await resolver(ctx, d.entregadorId)).id)).filter((e) => e.situacao === 'pendente')
    if (!pendentes.length) falhar('regra', 'Não há entregas pendentes nesta rota.')
    pendentes.forEach((e) => mover(ctx, e, 'em_rota'))
    return { iniciadas: pendentes.length }
  }),
  'logistica.concluir': acao('equipe', z.object({ id: zId, nome: zTexto('Quem recebeu', 80, 3), assinatura: zImagem('Assinatura', 120_000), foto: z.union([z.literal(''), zImagem('Foto', 450_000)]).default('') }), async (ctx, { id, ...d }) => {
    const e = await minhaEntrega(ctx, id)
    ctx.tx.gravar<Comprovante>('comprovantes', { id, entregaId: id, ...d, em: ctx.agora.toISOString(), entregadorUid: e.entregadorUid })
    mover(ctx, e, 'entregue', { temComprovante: true })
    return { ok: true }
  }),
  'logistica.ocorrencia': acao('equipe', z.object({ id: zId, motivo: zTexto('Motivo', 200, 3) }), async (ctx, d) => { mover(ctx, await minhaEntrega(ctx, d.id), 'ocorrencia', { motivo: d.motivo }); return { ok: true } }),
  'logistica.reabrir': acao('admin', z.object({ id: zId }), async (ctx, { id }) => {
    const e = await exigir<Entrega>(ctx.tx, 'entregas', id, 'Entrega')
    if (e.situacao !== 'ocorrencia') falhar('regra', 'Só entregas não realizadas podem ser reabertas.')
    mover(ctx, e, 'pendente', { entregadorId: '', entregadorUid: '', entregador: '', ordem: 0, motivo: '' })
    return { ok: true }
  }),
  'logistica.cancelar': acao('admin', z.object({ id: zId }), async (ctx, { id }) => {
    const e = await exigir<Entrega>(ctx.tx, 'entregas', id, 'Entrega')
    if (e.situacao === 'entregue' || e.situacao === 'cancelada') falhar('regra', 'Esta entrega já foi encerrada.')
    mover(ctx, e, 'cancelada')
    return { ok: true }
  }),
  /** Retirar o consentimento apaga a última posição na mesma hora. */
  'logistica.consentir': acao('equipe', z.object({ aceito: z.boolean() }), async (ctx, { aceito }) => {
    const eu = ctx.ator!.papel === 'admin' ? falhar('permissao', 'Só o entregador decide sobre a própria localização.') : await resolver(ctx)
    ctx.tx.gravar<Consentimento>('consentimentos', { id: ctx.ator!.uid, uid: ctx.ator!.uid, aceito, em: ctx.agora.toISOString(), versao: VERSAO_CONSENTIMENTO })
    if (!aceito) ctx.tx.apagar('posicoes', eu.id)
    return { ok: true }
  }),
  /** Guarda só a última posição, e só com rota em andamento. */
  'logistica.posicao': acao('equipe', zPonto.extend({ entregadorId: zId.optional(), precisao: z.number().min(0).max(100_000), em: z.iso.datetime(), simulado: z.boolean().default(false) }), async (ctx, { entregadorId, ...d }): Promise<{ aceita: boolean; motivo: string }> => {
    if (d.simulado ? !ctx.simulador : ctx.ator!.papel === 'admin') falhar('permissao', 'Esta posição não pode ser registrada.')
    const quem = await resolver(ctx, entregadorId)
    if (!d.simulado) {
      const c = await ctx.tx.ler<Consentimento>('consentimentos', ctx.ator!.uid)
      if (!c?.aceito || c.versao !== VERSAO_CONSENTIMENTO) falhar('permissao', 'Autorize o uso da localização antes de compartilhar.')
    }
    if (!(await rotaDe(ctx, quem.id)).some((e) => e.situacao === 'em_rota')) falhar('regra', 'A localização só é usada com uma rota em andamento.')
    const antes = await ctx.tx.ler<Posicao>('posicoes', quem.id)
    // Trocar entre GPS simulado e real recomeça a comparação.
    const motivo = avaliarLeitura(antes && antes.simulado === d.simulado ? antes : null, d, ctx.agora)
    if (motivo) return { aceita: false, motivo }
    ctx.tx.gravar<Posicao>('posicoes', { id: quem.id, ...d, uid: quem.uid })
    return { aceita: true, motivo: '' }
  }),
  /** Sem nome, telefone ou endereço: quem tem o código vê só o andamento. */
  'logistica.rastrear': acao('publico', z.object({ codigo: zCodigoRastreio }), async (ctx, { codigo }): Promise<Rastreio> => {
    const e = (await ctx.tx.listar<Entrega>('entregas', [['codigo', '==', codigo]]))[0] ?? falhar('nao_encontrado', 'Não encontramos este código. Confira as letras e tente de novo.')
    const naRua = e.situacao === 'em_rota'
    const quem = naRua && e.entregadorId ? await ctx.tx.ler<Entregador>('entregadores', e.entregadorId) : null
    const p = quem ? await ctx.tx.ler<Posicao>('posicoes', quem.id) : null
    const antes = quem ? (await rotaDe(ctx, quem.id)).filter((x) => x.situacao === 'em_rota' && porOrdem(x, e) < 0).length : 0
    // A posição só aparece quando esta é a próxima parada, para não expor as entregas dos outros.
    return { numero: e.numero, situacao: e.situacao, historico: e.historico, destino: naRua && antes === 0 ? { lat: e.lat, lng: e.lng } : null, entregador: quem?.nome.split(' ')[0] ?? '', veiculo: quem?.veiculo ?? '', posicao: p && antes === 0 && ctx.agora.getTime() - Date.parse(p.em) < 600_000 ? { lat: p.lat, lng: p.lng, em: p.em } : null, antes }
  }),
}
