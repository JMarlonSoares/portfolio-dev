import { createHash } from 'node:crypto'
import { acoes, ErroNegocio, falhar, rodarAcao, type Acao, type Ator, type Doc, type Filtro, type Tx } from '@pf/dominio'
import type { DocumentData, Firestore, Query, Transaction } from 'firebase-admin/firestore'

export function txFirestore(db: Firestore, t: Transaction): Tx {
  const limpo = <T extends Doc>(id: string, d: DocumentData | undefined) => ({ ...d, id }) as T
  return {
    async ler(c, id) { const s = await t.get(db.collection(c).doc(id)); return s.exists ? limpo(id, s.data()) : null },
    async listar<T extends Doc>(c: string, filtros: Filtro[] = []) {
      const q = filtros.reduce<Query>((a, [campo, op, v]) => a.where(campo, op, v), db.collection(c))
      return (await t.get(q)).docs.map((d) => limpo<T>(d.id, d.data()))
    },
    gravar(c, { id, ...dados }) { t.set(db.collection(c).doc(id), dados) },
    apagar(c, id) { t.delete(db.collection(c).doc(id)) },
    novoId: () => db.collection('_').doc().id,
  }
}

export interface Pedido { nome: string; dados: unknown; ator: Ator | null; ip?: string; agora?: Date; pagamentoTeste?: boolean; fuso?: string }
const LIMITE_POR_HORA = 60

/** Freio simples para ações abertas ao público. Guarda só um resumo do IP. */
async function limitar(db: Firestore, nome: string, ip: string, agora: Date) {
  const h = agora.toISOString().slice(0, 13)
  const ref = db.collection('limites').doc(createHash('sha256').update(`${ip}|${nome}|${h}`).digest('hex').slice(0, 40))
  const n = await db.runTransaction(async (t) => {
    const atual = ((await t.get(ref)).data()?.n as number | undefined) ?? 0
    if (atual <= LIMITE_POR_HORA) t.set(ref, { n: atual + 1, expiraEm: new Date(agora.getTime() + 7200_000) })
    return atual
  })
  if (n >= LIMITE_POR_HORA) falhar('limite', 'Muitas tentativas. Aguarde um pouco e tente de novo.')
}

export async function executarNoFirestore(db: Firestore, p: Pedido) {
  const a = Object.hasOwn(acoes, p.nome) ? (acoes as unknown as Record<string, Acao>)[p.nome] : undefined
  if (!a) throw new ErroNegocio('entrada', 'Ação desconhecida.')
  const agora = p.agora ?? new Date()
  if (a.acesso === 'publico' && p.ip) await limitar(db, p.nome, p.ip, agora)
  return db.runTransaction((t) => rodarAcao(a, {
    tx: txFirestore(db, t), ator: p.ator, agora, fuso: p.fuso ?? 'America/Sao_Paulo', pagamentoTeste: p.pagamentoTeste ?? false, simulador: false,
  }, p.dados))
}
