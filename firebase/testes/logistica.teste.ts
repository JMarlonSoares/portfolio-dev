import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { abrir, agir, ator, como, semear } from './apoio'

let env: RulesTestEnvironment; let id = ''; let codigo = ''
const admin = ator('admin'); const teo = ator('entregador', 'teo')
beforeAll(async () => { env = await abrir() })
beforeEach(async () => {
  await env.clearFirestore(); await semear({ entregadores: [{ id: 'e1', nome: 'Téo', telefone: '(00) 90000-0000', veiculo: 'Moto', uid: 'teo', ativo: true } as never] })
  ;({ id, codigo } = await agir(admin, 'logistica.salvarEntrega', { cliente: 'Ana', endereco: 'Rua Um, 1', ponto: { lat: 0, lng: 0 } })); await agir(admin, 'logistica.atribuir', { entregaId: id, entregadorId: 'e1' }); await agir(teo, 'logistica.iniciarRota', {})
})
afterAll(() => env.cleanup())
it('posição: exige consentimento e não aceita simulação em produção', async () => {
  const p = { lat: 0, lng: 0, precisao: 5, em: new Date().toISOString() }; await expect(agir(teo, 'logistica.posicao', { ...p, simulado: true })).rejects.toThrow('não pode'); await expect(agir(teo, 'logistica.posicao', p)).rejects.toThrow('Autorize')
  await agir(teo, 'logistica.consentir', { aceito: true }); expect(await agir(teo, 'logistica.posicao', { ...p, em: new Date().toISOString() })).toMatchObject({ aceita: true }); expect((await agir(null, 'logistica.rastrear', { codigo })).posicao).not.toBeNull()
})
it('conclusões simultâneas gravam um comprovante', async () => { const r = await Promise.allSettled([1, 2, 3].map(() => agir(teo, 'logistica.concluir', { id, nome: 'Ana', assinatura: 'data:image/png;base64,AAAA' }))); expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1) })
it('regras: entregador lê só a própria rota; ninguém grava direto', async () => {
  const q = (uid: string, papel: 'entregador' | 'cliente' = 'entregador') => getDocs(query(collection(como(env, papel, uid), 'entregas'), where('entregadorUid', '==', 'teo')))
  expect((await assertSucceeds(q('teo'))).size).toBe(1); await assertFails(q('bia')); await assertFails(q('teo', 'cliente')); const t = como(env, 'entregador', 'teo'); await assertFails(getDocs(collection(t, 'entregas'))); await assertFails(getDocs(collection(t, 'comprovantes'))); await agir(teo, 'logistica.consentir', { aceito: true }); await assertSucceeds(getDoc(doc(t, 'consentimentos/teo'))); await assertSucceeds(getDocs(query(collection(t, 'consentimentos'), where('uid', '==', 'teo')))); await assertFails(getDoc(doc(como(env, 'entregador', 'bia'), 'consentimentos/teo'))); await assertFails(getDoc(doc(t, 'consentimentos/bia')))
  for (const c of ['entregas', 'entregadores', 'posicoes', 'comprovantes', 'consentimentos']) { await assertSucceeds(getDocs(collection(como(env, 'admin'), c))); await assertFails(getDocs(collection(como(env), c))); await assertFails(setDoc(doc(como(env, 'admin'), `${c}/x`), { a: 1 })); await assertFails(setDoc(doc(t, `${c}/teo`), { a: 1 })) }
})
