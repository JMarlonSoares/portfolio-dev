import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { abrir, agir, ator, como, db, semear } from './apoio'

let env: RulesTestEnvironment
const admin = ator('admin')
beforeAll(async () => { env = await abrir() })
beforeEach(async () => {
  await env.clearFirestore()
  await semear({ clientes: [{ id: 'c1', nome: 'Ana', telefone: '(00) 90000-0000', email: 'ana@x.example', observacoes: '', criadoEm: '' } as never], pecas: [{ id: 'p', nome: 'Pastilha', codigo: '', preco: 100, minimo: 1, quantidade: 1, ativo: true } as never] })
})
afterAll(() => env.cleanup())
const preparar = async () => {
  const placa = `AAA${Math.floor(1000 + Math.random() * 8999)}`
  const { id: veiculoId } = await agir(admin, 'oficina.salvarVeiculo', { clienteId: 'c1', placa, marca: 'Fiat', modelo: 'Uno', ano: 2010, km: 1 })
  const { id } = await agir(admin, 'oficina.salvarOrcamento', { clienteId: 'c1', veiculoId, queixa: 'Freio', validade: '2099-01-01', itens: [{ tipo: 'peca', pecaId: 'p', quantidade: 1, valor: 100 }] })
  return { id, token: (await agir(admin, 'oficina.enviarOrcamento', { id })).token }
}
it('aprovações simultâneas abrem uma única ordem', async () => {
  const { token } = await preparar(); const r = await Promise.allSettled([1, 2, 3, 4].map(() => agir(null, 'oficina.responderOrcamento', { token, aprovar: true, nome: 'Ana' })))
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1); expect((await db.collection('ordens').get()).size).toBe(1)
})
it('duas ordens disputam a última peça e só uma começa', async () => {
  const ids = []; for (let i = 0; i < 2; i++) { const { id } = await preparar(); ids.push((await agir(admin, 'oficina.registrarResposta', { id, aprovar: true })).ordemId) }
  const r = await Promise.allSettled(ids.map((id) => agir(admin, 'oficina.mudarSituacao', { id, situacao: 'em_execucao' }))); expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1); expect((await db.collection('pecas').doc('p').get()).data()?.quantidade).toBe(0)
})
it('cliente lê só o que é do seu e-mail confirmado', async () => {
  await preparar(); const com = (email: string, email_verified: boolean) => env.authenticatedContext('u', { email, email_verified }).firestore()
  const q = (b: ReturnType<typeof com>, email: string) => getDocs(query(collection(b, 'orcamentos'), where('clienteEmail', '==', email), where('visivel', '==', true)))
  const ana = com('ana@x.example', true); expect((await assertSucceeds(q(ana, 'ana@x.example'))).size).toBe(1)
  await assertFails(q(com('ana@x.example', false), 'ana@x.example')); await assertFails(q(com('rui@x.example', true), 'ana@x.example')); await assertFails(q(com('', true), '')); await assertFails(getDocs(collection(ana, 'orcamentos')))
  await assertSucceeds(getDocs(query(collection(ana, 'ordens'), where('clienteEmail', '==', 'ana@x.example'))))
  for (const c of ['veiculos', 'pecas', 'movimentos', 'clientes']) await assertFails(getDocs(collection(ana, c)))
  for (const c of ['veiculos', 'pecas', 'orcamentos', 'ordens']) { await assertSucceeds(getDocs(collection(como(env, 'admin'), c))); await assertFails(setDoc(doc(como(env, 'admin'), `${c}/x`), { a: 1 })) }
})
