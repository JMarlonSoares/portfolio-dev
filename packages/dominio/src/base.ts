import { z } from 'zod'

export type Papel = 'admin' | 'cliente' | 'entregador'
export interface Ator { uid: string; papel: Papel; nome: string; email: string; emailVerificado: boolean }

export type Doc = { id: string }
export type Operador = '==' | '>=' | '<=' | 'array-contains'
export type Filtro = [campo: string, op: Operador, valor: string | number | boolean]

/** Transação: o demo a executa no navegador e as Functions, no Firestore. Leituras vêm antes das gravações. */
export interface Tx {
  ler<T extends Doc>(colecao: string, id: string): Promise<T | null>
  listar<T extends Doc>(colecao: string, filtros?: Filtro[]): Promise<T[]>
  gravar<T extends Doc>(colecao: string, doc: T): void
  apagar(colecao: string, id: string): void
  novoId(): string
}

export interface Contexto {
  tx: Tx
  ator: Ator | null
  agora: Date
  fuso: string
  /** Em produção só é verdadeiro com PAGAMENTO_TESTE=true. */
  pagamentoTeste: boolean
  /** Liga o simulador de conversa. Sempre falso em produção. */
  simulador: boolean
}

export type CodigoErro = 'entrada' | 'login' | 'permissao' | 'nao_encontrado' | 'conflito' | 'regra' | 'limite'
export class ErroNegocio extends Error {
  codigo: CodigoErro
  constructor(codigo: CodigoErro, mensagem: string) {
    super(mensagem)
    this.name = 'ErroNegocio'
    this.codigo = codigo
  }
}
export const falhar = (codigo: CodigoErro, mensagem: string): never => { throw new ErroNegocio(codigo, mensagem) }

export interface Acao<E = unknown, S = unknown, I = unknown> {
  entrada: z.ZodType<E, I>
  acesso: 'publico' | 'logado' | 'admin' | 'equipe'
  executar(ctx: Contexto, dados: E): Promise<S>
}
export const acao = <E, S, I>(
  acesso: Acao['acesso'], entrada: z.ZodType<E, I>, executar: (ctx: Contexto, dados: E) => Promise<S>,
): Acao<E, S, I> => ({ acesso, entrada, executar })

export const mensagemZod = (erro: z.ZodError) => {
  const p = erro.issues[0]
  return p ? p.message : 'Dados inválidos.'
}

export async function rodarAcao<E, S, I>(a: Acao<E, S, I>, ctx: Contexto, bruto: unknown): Promise<S> {
  if (a.acesso !== 'publico' && !ctx.ator) falhar('login', 'Entre na sua conta para continuar.')
  if (a.acesso === 'admin' && ctx.ator?.papel !== 'admin') falhar('permissao', 'Só o administrador pode fazer isso.')
  if (a.acesso === 'equipe' && ctx.ator?.papel !== 'admin' && ctx.ator?.papel !== 'entregador') {
    falhar('permissao', 'Só a equipe pode fazer isso.')
  }
  const r = a.entrada.safeParse(bruto)
  if (!r.success) throw new ErroNegocio('entrada', mensagemZod(r.error))
  return a.executar(ctx, r.data)
}

export async function exigir<T extends Doc>(tx: Tx, colecao: string, id: string, nome: string): Promise<T> {
  return (await tx.ler<T>(colecao, id)) ?? falhar('nao_encontrado', `${nome}: registro não encontrado.`)
}

/** Lê o contador e devolve o próximo número. A gravação fica para depois das demais leituras. */
export async function proximoNumero(tx: Tx, nome: string) {
  const atual = await tx.ler<{ id: string; valor: number }>('contadores', nome)
  const valor = (atual?.valor ?? 1000) + 1
  return { valor, salvar: () => tx.gravar('contadores', { id: nome, valor }) }
}

// Datas: dia local "AAAA-MM-DD" e minutos desde a meia-noite; instantes em ISO.
export function agoraLocal(agora: Date, fuso: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(agora).map((x) => [x.type, x.value]),
  )
  return { data: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) }
}
const utc = (data: string) => new Date(`${data}T12:00:00Z`)
export const somarDias = (data: string, n: number) => {
  const d = utc(data)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const diaSemana = (data: string) => utc(data).getUTCDay()
export const diasEntre = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 86400000)
export const hora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const dataBR = (data: string) => data.slice(0, 10).split('-').reverse().join('/')
export const diaExtenso = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(utc(data))
export const instanteBR = (iso: string, fuso = 'America/Sao_Paulo') =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: fuso }).format(new Date(iso))

export const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
/** "1.234,56" ou "1234.56" para centavos; null se inválido. */
export function centavos(texto: string): number | null {
  const t = texto.replace(/[R$\s]/g, '')
  const n = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return /^\d+(\.\d{1,2})?$/.test(n) ? Math.round(Number(n) * 100) : null
}
export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Peças de esquema reutilizadas
export const zId = z.string().min(1, 'Registro inválido.').max(128).regex(/^[\w-]+$/, 'Registro inválido.')
export const zTexto = (nome: string, max = 120, min = 1) =>
  z.string().trim().min(min, min > 1 ? `${nome}: use pelo menos ${min} caracteres.` : `Informe ${nome.toLowerCase()}.`)
    .max(max, `${nome}: use até ${max} caracteres.`)
export const zOpcional = (nome: string, max = 500) => z.string().trim().max(max, `${nome}: use até ${max} caracteres.`).default('')
export const zEmail = z.string().trim().toLowerCase().max(160).pipe(z.email('Informe um e-mail válido.'))
export const zTelefone = z.string().trim()
  .refine((v) => { const n = v.replace(/\D/g, '').length; return n >= 10 && n <= 13 }, 'Informe um telefone com DDD.')
  .refine((v) => v.length <= 25 && /^[\d\s()+-]+$/.test(v), 'Informe um telefone com DDD.')
export const zData = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escolha uma data.')
  .refine((d) => !Number.isNaN(utc(d).getTime()) && utc(d).toISOString().startsWith(d), 'Data inválida.')
export const zMinutos = z.number().int().min(0).max(1440)
export const zCentavos = z.number({ error: 'Informe um valor válido.' }).int('Informe um valor válido.').min(0, 'O valor não pode ser negativo.').max(100_000_000, 'Valor alto demais.')
export const zEmailOpcional = z.union([z.literal(''), zEmail]).default('')
export const zTelefoneOpcional = z.union([z.literal(''), zTelefone]).default('')
