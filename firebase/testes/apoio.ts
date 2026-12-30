import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import type { Ator, EntradaAcao, NomeAcao, Papel, SaidaAcao } from '@pf/dominio'
import { executarNoFirestore } from '../functions/src/executar'

export const projeto = 'demo-portfolio'
export const abrir = (): Promise<RulesTestEnvironment> => initializeTestEnvironment({
  projectId: projeto, firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
})
export const como = (e: RulesTestEnvironment, papel?: Papel, uid = `uid-${papel}`) =>
  (papel ? e.authenticatedContext(uid, papel === 'cliente' ? {} : { papel }) : e.unauthenticatedContext()).firestore()

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Rode com npm run teste:regras (usa o emulador).')
if (!getApps().length) initializeApp({ projectId: projeto })
export const db = getFirestore()
export const ator = (papel: Papel, uid = `uid-${papel}`): Ator => ({ uid, papel, nome: `Pessoa ${uid}`, email: `${uid}@x.example`, emailVerificado: true })
export const agir = <N extends NomeAcao>(quem: Ator | null, nome: N, dados: EntradaAcao<N>, extra: { agora?: Date; pagamentoTeste?: boolean; ip?: string } = {}) =>
  executarNoFirestore(db, { nome, dados, ator: quem, ...extra }) as Promise<SaidaAcao<N>>
export const semear = async (dados: Record<string, { id: string }[]>) => {
  const l = db.batch()
  for (const [c, docs] of Object.entries(dados)) for (const { id, ...d } of docs) l.set(db.collection(c).doc(id), d)
  await l.commit()
}
