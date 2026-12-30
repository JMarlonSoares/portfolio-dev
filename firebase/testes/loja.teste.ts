import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { abrir, agir, ator, como, db, semear } from './apoio'

let env: RulesTestEnvironment
beforeAll(async () => { env = await abrir() })
beforeEach(async () => {
  await env.clearFirestore()
  const p = { nome: 'Café', descricao: 'Bom', categoria: 'Cafés', notas: '', ativo: true, imagem: '', arte: {}, variacoes: [{ id: 'v', nome: '250 g', preco: 3000, peso: 250, estoque: 2 }] }
  await semear({ produtos: [{ id: 'p', ...p } as never, { id: 'oculto', ...p, ativo: false } as never], cupons: [{ id: 'DEZ', codigo: 'DEZ', tipo: 'percentual', valor: 10, minimo: 0, validade: '2099-01-01', limite: 1, usos: 0, ativo: true } as never] })
})
afterAll(() => env.cleanup())
const endereco = { nome: 'Ana', telefone: '(00) 90000-0000', cep: '01000000', rua: 'Rua Um', numero: '1', bairro: 'Centro', cidade: 'Cidade', uf: 'SP' }
const comprar = (uid: string, x: { pagamentoTeste?: boolean; cupom?: string; chave?: string; totalVisto?: number } = {}) => agir(ator('cliente', uid), 'loja.finalizar', { chave: x.chave ?? randomUUID(), itens: [{ produtoId: 'p', variacaoId: 'v', quantidade: 1 }], frete: 'economico', endereco, pagamento: 'cartao', totalVisto: x.totalVisto ?? 4530, cupom: x.cupom }, { pagamentoTeste: x.pagamentoTeste ?? true })
it('cinco compras disputam duas unidades', async () => { const r = await Promise.allSettled(['a', 'b', 'c', 'd', 'e'].map((u) => comprar(u))); expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(2); expect((await db.collection('produtos').doc('p').get()).data()!.variacoes[0].estoque).toBe(0) })
it('cupom de uso único não passa do limite e envio repetido não duplica', async () => {
  const r = await Promise.allSettled(['a', 'b'].map((u) => comprar(u, { cupom: 'DEZ', totalVisto: 4230 }))); expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  const chave = randomUUID(); await Promise.all([comprar('z', { chave }), comprar('z', { chave })]); expect((await db.collection('pedidos').get()).size).toBe(2)
})
it('sem pagamento configurado, a produção não aceita pedidos', async () => { await expect(comprar('a', { pagamentoTeste: false })).rejects.toThrow('não foi configurado') })
it('regras: catálogo ativo é público; cupom, preço e pedido alheio não', async () => {
  const fora = como(env); await assertSucceeds(getDocs(query(collection(fora, 'produtos'), where('ativo', '==', true)))); await assertFails(getDocs(collection(fora, 'produtos'))); await assertFails(getDocs(collection(fora, 'cupons')))
  const { id } = await comprar('a'); const a = como(env, 'cliente', 'a'); await assertSucceeds(getDocs(query(collection(a, 'pedidos'), where('clienteUid', '==', 'a')))); await assertFails(getDocs(query(collection(como(env, 'cliente', 'b'), 'pedidos'), where('clienteUid', '==', 'a'))))
  await assertFails(updateDoc(doc(a, `pedidos/${id}`), { situacao: 'pago' })); for (const x of ['cliente', 'admin'] as const) for (const c of ['produtos', 'cupons', 'pedidos']) await assertFails(setDoc(doc(como(env, x), `${c}/x`), { preco: 1 }))
})
