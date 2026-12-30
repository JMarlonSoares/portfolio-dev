import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { abrir, agir, ator, como, db, semear } from './apoio'

let env: RulesTestEnvironment
const servico = { nome: 'Corte', descricao: '', duracao: 60, preco: 5000, ativo: true }
const dia = { periodos: [{ inicio: 540, fim: 1080 }] }
const prof = { nome: 'Lia', funcao: '', servicos: ['s'], jornada: Array(7).fill(dia), ativo: true }
beforeAll(async () => { env = await abrir() })
beforeEach(async () => { await env.clearFirestore(); await semear({ servicos: [{ id: 's', ...servico } as never], profissionais: [{ id: 'p', ...prof } as never] }) })
afterAll(() => env.cleanup())
const agora = new Date('2026-03-02T12:00:00Z')
const pedido = { servicoId: 's', profissionalId: 'p', data: '2026-03-03', inicio: 600, nome: 'Ana', telefone: '(00) 90000-0000' }

it('catálogo da agenda: todos leem, só o administrador grava dados válidos', async () => {
  await assertSucceeds(getDocs(collection(como(env), 'servicos'))); await assertSucceeds(getDocs(collection(como(env), 'profissionais')))
  await assertSucceeds(setDoc(doc(como(env, 'admin'), 'servicos/n'), servico)); await assertFails(setDoc(doc(como(env, 'admin'), 'servicos/n'), { ...servico, preco: -1 }))
  await assertFails(setDoc(doc(como(env, 'cliente'), 'servicos/n'), servico)); await assertSucceeds(setDoc(doc(como(env, 'admin'), 'profissionais/n'), prof))
  await assertFails(setDoc(doc(como(env, 'admin'), 'profissionais/n'), { ...prof, jornada: [] })); await assertFails(setDoc(doc(como(env, 'admin'), 'ajustes/outro'), { a: 1 }))
})
it('cada cliente lê só os próprios agendamentos e ninguém grava direto', async () => {
  const { id } = await agir(ator('cliente', 'ana'), 'agenda.agendar', pedido, { agora })
  const ana = como(env, 'cliente', 'ana'); const bia = como(env, 'cliente', 'bia')
  await assertSucceeds(getDoc(doc(ana, `agendamentos/${id}`))); await assertFails(getDoc(doc(bia, `agendamentos/${id}`))); await assertFails(getDocs(collection(bia, 'agendamentos')))
  await assertSucceeds(getDocs(query(collection(ana, 'agendamentos'), where('clienteUid', '==', 'ana')))); await assertFails(setDoc(doc(ana, `agendamentos/${id}`), { preco: 0 }))
  await assertFails(setDoc(doc(ana, 'ocupacao/p_2026-03-03'), { itens: [] }))
  const publica = JSON.stringify((await getDoc(doc(como(env), 'ocupacao/p_2026-03-03'))).data()); expect(publica).not.toContain('Ana')
})
it('dez pessoas no mesmo horário ao mesmo tempo: só uma consegue', async () => {
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => agir(ator('cliente', `c${i}`), 'agenda.agendar', pedido, { agora })))
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1); expect((await db.collection('agendamentos').get()).size).toBe(1)
})
