import { z } from 'zod'
import { acoesAgenda, esquemaAjustesAgenda, esquemaProfissional, esquemaServico } from './agenda'
import { acoesAtendimento, esquemaEmpresa } from './atendimento'
import { acoesComuns, esquemaCliente } from './comum'
import { acoesLogistica } from './logistica'
import { acoesLoja } from './loja'
import { acoesOficina } from './oficina'

export * from './base'
export * from './comum'
export * from './agenda'
export * from './atendimento'
export * from './interpretar'
export * from './oficina'
export * from './loja'
export * from './logistica'

export const acoes = { ...acoesComuns, ...acoesAgenda, ...acoesAtendimento, ...acoesOficina, ...acoesLoja, ...acoesLogistica }
export type Acoes = typeof acoes
export type NomeAcao = keyof Acoes
export type EntradaAcao<N extends NomeAcao> = z.input<Acoes[N]['entrada']>
export type SaidaAcao<N extends NomeAcao> = Awaited<ReturnType<Acoes[N]['executar']>>

/** Coleções que o painel grava direto. As regras do Firestore repetem estes limites. */
export const esquemas: Record<string, z.ZodType> = {
  clientes: esquemaCliente, servicos: esquemaServico, profissionais: esquemaProfissional, ajustes: esquemaAjustesAgenda,
  empresa: esquemaEmpresa,
}
/** Não se apaga direto: ou há uma ação que confere vínculos, ou o registro é apenas desativado. */
export const exclusaoPorAcao = ['clientes', 'servicos', 'profissionais', 'ajustes', 'empresa']
