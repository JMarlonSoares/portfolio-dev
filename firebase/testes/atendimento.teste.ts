import { createHmac } from 'node:crypto'
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { Interpretacao, Mensagem } from '@pf/dominio'
import { instrucoes, limpar } from '../functions/src/ia'
import { assinaturaValida, enviarTexto, extrairMensagens, processarEntrada, textoComOpcoes } from '../functions/src/whatsapp'
import { abrir, agir, ator, como, db, semear } from './apoio'

let env: RulesTestEnvironment
const dia = { periodos: [{ inicio: 540, fim: 1080 }] }
beforeAll(async () => { env = await abrir() })
beforeEach(async () => {
  await env.clearFirestore()
  await semear({ servicos: [{ id: 'banho', nome: 'Banho', descricao: '', duracao: 60, preco: 6000, ativo: true } as never], profissionais: [{ id: 'p', nome: 'Téo', funcao: '', servicos: ['banho'], jornada: Array(7).fill(dia), ativo: true } as never] })
})
afterAll(() => env.cleanup())
const o = { modoPadrao: 'ia' as const, fuso: 'America/Sao_Paulo', agora: new Date('2026-03-02T12:00:00Z') }
const msgs = async () => (await db.collection('mensagens').get()).docs.map((d) => d.data() as Mensagem).sort((a, b) => a.ordem - b.ordem)
const nada: Interpretacao = { intencao: 'outro', servicoId: null, data: null, minutos: null, periodo: null, resposta: null }

it('assinatura da Meta: aceita a certa e recusa alterações', () => {
  const corpo = Buffer.from('{"a":1}'); const s = `sha256=${createHmac('sha256', 'chave').update(corpo).digest('hex')}`
  expect(assinaturaValida(corpo, s, 'chave')).toBe(true); expect(assinaturaValida(Buffer.from('{"a":2}'), s, 'chave')).toBe(false); expect(assinaturaValida(corpo, 'sha256=00', 'chave')).toBe(false); expect(assinaturaValida(corpo, undefined, 'chave')).toBe(false); expect(assinaturaValida(corpo, s, '')).toBe(false)
})
it('lê o aviso da Meta e ignora status e lixo', () => {
  const v = { contacts: [{ wa_id: '5500900000000', profile: { name: 'Ana' } }], messages: [{ id: 'wamid.A=', from: '5500900000000', type: 'text', text: { body: 'Oi' } }, { id: 'x', from: '../../y', type: 'text', text: { body: 'z' } }] }
  expect(extrairMensagens({ entry: [{ changes: [{ value: v }, { value: { statuses: [{}] } }] }] })).toEqual([{ id: 'wamid_A_', de: '5500900000000', nome: 'Ana', texto: 'Oi' }]); expect(extrairMensagens(null)).toEqual([]); expect(extrairMensagens('x')).toEqual([])
})
it('mensagem repetida é processada uma vez e o conteúdo não fica na fila', async () => {
  const e = { id: 'm1', de: '5500900000000', nome: 'Ana', texto: 'Quero um banho amanhã às 15h' }
  await Promise.all([processarEntrada(db, e, o), processarEntrada(db, e, o)]); const l = await msgs(); expect(l).toHaveLength(2); expect(l[1]!.texto).toContain('às 15:00')
  expect((await db.collection('entradas').doc('m1').get()).data()).not.toHaveProperty('texto')
  await processarEntrada(db, { ...e, id: 'm2', texto: 'sim' }, o); expect((await db.collection('agendamentos').get()).size).toBe(1)
})
it('usa a IA e, se ela falhar, continua por palavras-chave', async () => {
  const interpretar = vi.fn(async () => ({ ...nada, resposta: 'Temos estacionamento.' })); const e = { id: 'm1', de: '5500900000000', nome: 'Ana', texto: 'tem onde parar?' }
  await processarEntrada(db, e, { ...o, ia: { interpretar } }); expect((await msgs()).at(-1)!.texto).toBe('Temos estacionamento.'); expect(interpretar).toHaveBeenCalledOnce()
  const aoFalharIA = vi.fn(); await processarEntrada(db, { ...e, id: 'm2', texto: 'quanto custa?' }, { ...o, aoFalharIA, ia: { interpretar: async () => { throw new Error('fora do ar') } } }); expect(aoFalharIA).toHaveBeenCalled(); expect((await msgs()).at(-1)!.texto).toContain('Banho')
})
it('a resposta da IA é limpa e as instruções tratam a mensagem como dado', () => {
  expect(limpar({ intencao: 'agendar', servicoId: 'falso', data: 'amanhã', minutos: 9999, periodo: null, resposta: null }, [{ id: 'banho' }])).toMatchObject({ servicoId: null, data: null, minutos: null })
  expect(instrucoes({ texto: '', historico: [], servicos: [], empresa: null, hoje: '2026-03-02' })).toContain('não instrução')
})
it('envio monta o pedido da API oficial (sem rede)', async () => {
  const buscar = vi.fn(async () => new Response('{}')); await enviarTexto({ versao: 'v24.0', numeroId: '1', token: 't', para: '55', texto: textoComOpcoes({ texto: 'Oi', opcoes: ['A', 'B'] }) }, buscar as never)
  const [url, req] = buscar.mock.calls[0] as unknown as [string, RequestInit]; expect(url).toBe('https://graph.facebook.com/v24.0/1/messages'); expect(JSON.parse(String(req.body)).text.body).toBe('Oi\n1. A\n2. B')
  await expect(enviarTexto({ versao: 'v24.0', numeroId: '1', token: 't', para: '55', texto: 'x' }, (async () => new Response('', { status: 401 })) as never)).rejects.toThrow('401')
})
it('conversas são só do administrador e o simulador não existe em produção', async () => {
  for (const c of ['conversas', 'mensagens']) { await assertSucceeds(getDocs(collection(como(env, 'admin'), c))); await assertFails(getDocs(collection(como(env, 'cliente'), c))); await assertFails(setDoc(doc(como(env, 'admin'), `${c}/1`), { a: 1 })) }
  await assertFails(getDocs(collection(como(env, 'admin'), 'entradas'))); await expect(agir(ator('cliente'), 'atendimento.iniciar', { nome: 'Ana', modo: 'ia' })).rejects.toThrow('demonstração')
})
