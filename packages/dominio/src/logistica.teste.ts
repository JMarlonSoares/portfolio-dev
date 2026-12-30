import { beforeEach, describe, expect, it } from 'vitest'
import { avaliarLeitura, distanciaTotal, metros, otimizarRota, type Entrega, type Posicao } from './index'
import { mundo, pessoa } from './apoio-teste'

const admin = pessoa('admin'); const teo = pessoa('entregador', 'teo'); const bia = pessoa('entregador', 'bia')
const png = 'data:image/png;base64,AAAA'
const p = (lat: number, lng: number) => ({ lat, lng })
describe('geografia', () => {
  it('mede distâncias', () => { expect(metros(p(0, 0), p(0, 1))).toBeGreaterThan(111_000); expect(metros(p(0, 0), p(0, 1))).toBeLessThan(111_400) })
  it('encurta a rota sem perder paradas', () => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let t = 0; t < 30; t++) { const pts = Array.from({ length: 12 }, (_, id) => ({ id, lat: r() / 50, lng: r() / 50 })); const o = otimizarRota(p(0, 0), pts); expect(new Set(o.map((x) => x.id)).size).toBe(12); expect(distanciaTotal(p(0, 0), o)).toBeLessThanOrEqual(distanciaTotal(p(0, 0), pts)) }
    expect(otimizarRota(p(0, 0), [p(0, 3), p(0, 1), p(0, 2)]).map((x) => x.lng)).toEqual([1, 2, 3]); expect(otimizarRota(p(0, 0), [])).toEqual([])
  })
  it('descarta leituras ruins', () => {
    const agora = new Date('2026-03-02T12:00:10Z'); const l = (lat: number, s: number, precisao = 10) => ({ lat, lng: 0, precisao, em: new Date(Date.parse('2026-03-02T12:00:00Z') + s * 1000).toISOString() })
    expect(avaliarLeitura(l(0, 0), l(0.001, 10), agora)).toBeNull(); expect(avaliarLeitura(null, l(0, 5, 80), agora)).toContain('precisão'); expect(avaliarLeitura(l(0, 0), l(0.1, 10), agora)).toContain('salto'); expect(avaliarLeitura(l(0, 9), l(0, 5), agora)).toContain('antiga'); expect(avaliarLeitura(null, l(0, -600), agora)).toContain('horário')
  })
})
describe('logística', () => {
  let m: ReturnType<typeof mundo>; let e1: { id: string; codigo: string }; let e2: { id: string; codigo: string }
  const e = (id: string) => m.ler<Entrega>('entregas', id)
  const nova = (cliente: string, lat: number) => m.agir(admin, 'logistica.salvarEntrega', { cliente, endereco: 'Rua Um, 10', ponto: p(lat, 0) })
  const leitura = (x = {}) => ({ lat: 0, lng: 0, precisao: 10, em: m.agora.toISOString(), ...x })
  beforeEach(async () => {
    const ent = (id: string) => ({ id, nome: `${id} Silva`, telefone: '(00) 90000-0000', veiculo: 'Moto', uid: id, ativo: true })
    m = mundo({ entregadores: [ent('teo'), ent('bia')] }); e1 = await nova('Ana', 0.001); e2 = await nova('Rui', 0.002); for (const x of [e1, e2]) await m.agir(admin, 'logistica.atribuir', { entregaId: x.id, entregadorId: 'teo' })
  })
  it('atribui, ordena e inicia só a própria rota', async () => {
    expect([e(e1.id).ordem, e(e2.id).ordem]).toEqual([1, 2]); await m.agir(teo, 'logistica.ordenar', { ids: [e2.id, e1.id] }); expect(e(e2.id).ordem).toBe(1)
    await expect(m.agir(teo, 'logistica.ordenar', { ids: [e1.id] })).rejects.toThrow('rota mudou'); await expect(m.agir(bia, 'logistica.ordenar', { entregadorId: 'teo', ids: [e1.id, e2.id] })).rejects.toThrow('outro entregador'); await m.agir(teo, 'logistica.iniciarRota', {}); expect(e(e1.id).situacao).toBe('em_rota'); await expect(m.agir(teo, 'logistica.iniciarRota', {})).rejects.toThrow('Não há')
    await expect(m.agir(pessoa('cliente'), 'logistica.iniciarRota', {})).rejects.toThrow('equipe')
  })
  it('conclui com comprovante válido', async () => {
    const d = { id: e1.id, nome: 'Ana Maria', assinatura: png }; await expect(m.agir(teo, 'logistica.concluir', d)).rejects.toThrow('Inicie a rota'); await m.agir(teo, 'logistica.iniciarRota', {}); await expect(m.agir(bia, 'logistica.concluir', d)).rejects.toThrow('outro'); await expect(m.agir(teo, 'logistica.concluir', { ...d, assinatura: 'data:text/html;base64,AAAA' })).rejects.toThrow('inválida')
    await m.agir(teo, 'logistica.concluir', d); expect(e(e1.id)).toMatchObject({ situacao: 'entregue', temComprovante: true }); await expect(m.agir(teo, 'logistica.concluir', d)).rejects.toThrow()
  })
  it('ocorrência pode ser reaberta', async () => { await m.agir(teo, 'logistica.iniciarRota', {}); await m.agir(teo, 'logistica.ocorrencia', { id: e1.id, motivo: 'Ninguém em casa' }); await m.agir(admin, 'logistica.reabrir', { id: e1.id }); expect(e(e1.id)).toMatchObject({ situacao: 'pendente', entregadorId: '' }) })
  it('localização real exige consentimento, rota e pode ser retirada', async () => {
    await expect(m.agir(teo, 'logistica.posicao', leitura())).rejects.toThrow('Autorize'); await m.agir(teo, 'logistica.consentir', { aceito: true }); await expect(m.agir(teo, 'logistica.posicao', leitura())).rejects.toThrow('rota em andamento'); await m.agir(teo, 'logistica.iniciarRota', {})
    expect(await m.agir(teo, 'logistica.posicao', leitura())).toMatchObject({ aceita: true }); expect(await m.agir(teo, 'logistica.posicao', leitura({ precisao: 900 }))).toMatchObject({ aceita: false }); expect(m.ler<Posicao>('posicoes', 'teo').precisao).toBe(10)
    await expect(m.agir(admin, 'logistica.posicao', leitura({ entregadorId: 'teo' }))).rejects.toThrow(); await m.agir(teo, 'logistica.consentir', { aceito: false }); expect(m.todos('posicoes')).toHaveLength(0); await expect(m.agir(teo, 'logistica.posicao', leitura())).rejects.toThrow('Autorize')
  })
  it('rastreio não expõe dados pessoais nem a posição antes da hora', async () => {
    await m.agir(teo, 'logistica.iniciarRota', {}); await m.agir(admin, 'logistica.posicao', leitura({ entregadorId: 'teo', simulado: true })); const a = await m.agir(null, 'logistica.rastrear', { codigo: e1.codigo.toLowerCase() }); expect(a).toMatchObject({ situacao: 'em_rota', antes: 0, entregador: 'teo' }); expect(a.posicao).not.toBeNull(); expect(JSON.stringify(a)).not.toMatch(/Ana|Rua|Silva|90000/)
    expect(await m.agir(null, 'logistica.rastrear', { codigo: e2.codigo })).toMatchObject({ antes: 1, posicao: null, destino: null }); await expect(m.agir(null, 'logistica.rastrear', { codigo: 'ZZZZZZZZZZ' })).rejects.toThrow('Não encontramos'); await m.agir(teo, 'logistica.concluir', { id: e1.id, nome: 'Ana', assinatura: png }); expect(await m.agir(null, 'logistica.rastrear', { codigo: e1.codigo })).toMatchObject({ posicao: null, entregador: '' })
  })
  it('entregador com rota aberta não é desativado', async () => { await expect(m.agir(admin, 'logistica.salvarEntregador', { id: 'teo', nome: 'Teo', telefone: '(00) 90000-0000', veiculo: 'Moto', uid: 'teo', ativo: false })).rejects.toThrow('entregas abertas'); await expect(m.agir(admin, 'logistica.salvarEntregador', { nome: 'Outro', telefone: '(00) 90000-0000', veiculo: 'Moto', uid: 'teo', ativo: true })).rejects.toThrow('outro entregador') })
})
