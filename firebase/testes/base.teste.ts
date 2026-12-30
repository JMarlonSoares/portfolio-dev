import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { abrir, agir, ator, como, db } from './apoio'

let env: RulesTestEnvironment
beforeAll(async () => { env = await abrir() })
beforeEach(() => env.clearFirestore())
afterAll(() => env.cleanup())
const cliente = { nome: 'Ana', telefone: '(00) 90000-0000', email: '', observacoes: '', criadoEm: '2026-01-01' }

describe('regras da base', () => {
  it('clientes: só o administrador lê e grava, com dados válidos', async () => {
    const a = como(env, 'admin')
    await assertSucceeds(addDoc(collection(a, 'clientes'), cliente)); await assertSucceeds(getDocs(collection(a, 'clientes')))
    await assertFails(addDoc(collection(a, 'clientes'), { ...cliente, nome: 'A' })); await assertFails(addDoc(collection(a, 'clientes'), { ...cliente, extra: 1 }))
    await assertFails(deleteDoc(doc(a, 'clientes/1')))
    for (const p of ['cliente', 'entregador', undefined] as const) {
      await assertFails(getDocs(collection(como(env, p), 'clientes'))); await assertFails(addDoc(collection(como(env, p), 'clientes'), cliente))
    }
  })
  it('contatos: ninguém grava direto; só o administrador lê', async () => {
    await assertFails(setDoc(doc(como(env, 'admin'), 'contatos/1'), { a: 1 })); await assertFails(setDoc(doc(como(env), 'contatos/1'), { a: 1 }))
    await assertSucceeds(getDoc(doc(como(env, 'admin'), 'contatos/1'))); await assertFails(getDoc(doc(como(env, 'cliente'), 'contatos/1')))
  })
  it('coleções internas ficam fechadas até para o administrador', async () => {
    for (const c of ['limites/1', 'contadores/1', 'qualquer/1']) { await assertFails(getDoc(doc(como(env, 'admin'), c))); await assertFails(setDoc(doc(como(env, 'admin'), c), { a: 1 })) }
  })
})
describe('ações no servidor', () => {
  const dados = { nome: 'Ana', email: 'ana@x.example', telefone: '', assunto: 'Outro', mensagem: 'Preciso de ajuda.', consentimento: true as const }
  it('grava o contato e recusa ação desconhecida ou sem permissão', async () => {
    await agir(null, 'site.enviarContato', dados)
    const d = (await db.collection('contatos').get()).docs; expect(d).toHaveLength(1); expect(d[0]!.data()).not.toHaveProperty('site')
    await expect(agir(null, 'constructor' as never, {} as never)).rejects.toThrow('desconhecida')
    await expect(agir(ator('cliente'), 'site.excluirContato', { id: d[0]!.id })).rejects.toThrow('administrador')
  })
  it('limita envios repetidos do mesmo endereço', async () => {
    const r = await Promise.allSettled(Array.from({ length: 5 }, () => agir(null, 'site.enviarContato', dados, { ip: '1.1.1.1' }))); expect(r.every((x) => x.status === 'fulfilled')).toBe(true)
    const l = await db.collection('limites').get(); await l.docs[0]!.ref.update({ n: 60 })
    await expect(agir(null, 'site.enviarContato', dados, { ip: '1.1.1.1' })).rejects.toThrow('Muitas tentativas')
  })
})
