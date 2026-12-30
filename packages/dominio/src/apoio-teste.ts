import { acoes, rodarAcao, type Acao, type Ator, type Doc, type EntradaAcao, type NomeAcao, type Papel, type SaidaAcao } from './index'
import { criarTx, type Banco } from '../../core/src/backend/demo'

export const pessoa = (papel: Papel, uid: string = papel): Ator => ({ uid, papel, nome: `Pessoa ${uid}`, email: `${uid}@x.example`, emailVerificado: true })
/** Banco em memória com a mesma transação do demo. */
type Registro = Doc & Record<string, unknown>
export function mundo(inicial: Record<string, (Doc | Registro)[]>, agora = new Date('2026-03-02T12:00:00Z')) {
  const banco: Banco = Object.fromEntries(Object.entries(inicial).map(([c, d]) => [c, Object.fromEntries(d.map((x) => [x.id, structuredClone(x)]))]))
  const m = {
    agora,
    async agir<N extends NomeAcao>(ator: Ator | null, nome: N, dados: EntradaAcao<N>): Promise<SaidaAcao<N>> {
      const { tx, aplicar } = criarTx(banco)
      const r = await rodarAcao(acoes[nome] as unknown as Acao, { tx, ator, agora: m.agora, fuso: 'America/Sao_Paulo', pagamentoTeste: true, simulador: true }, dados)
      aplicar()
      return r as SaidaAcao<N>
    },
    ler: <T>(c: string, id: string) => banco[c]?.[id] as T,
    todos: <T>(c: string) => Object.values(banco[c] ?? {}) as T[],
  }
  return m
}
