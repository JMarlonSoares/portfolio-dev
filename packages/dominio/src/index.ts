import { z } from 'zod'
import { acoesComuns, esquemaCliente } from './comum'

export * from './base'
export * from './comum'

export const acoes = { ...acoesComuns }
export type Acoes = typeof acoes
export type NomeAcao = keyof Acoes
export type EntradaAcao<N extends NomeAcao> = z.input<Acoes[N]['entrada']>
export type SaidaAcao<N extends NomeAcao> = Awaited<ReturnType<Acoes[N]['executar']>>

/** Coleções que o painel grava direto. As regras do Firestore repetem estes limites. */
export const esquemas: Record<string, z.ZodType> = { clientes: esquemaCliente }
/** Exclusões que precisam conferir vínculos passam por uma ação. */
export const exclusaoPorAcao = ['clientes']
