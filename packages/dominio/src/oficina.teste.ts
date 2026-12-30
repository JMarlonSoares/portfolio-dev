import { beforeEach, describe, expect, it } from 'vitest'
import type { Movimento, Orcamento, Ordem, Peca } from './index'
import { mundo, pessoa } from './apoio-teste'

const admin = pessoa('admin')
const cliente = { id: 'c1', nome: 'Ana', telefone: '(00) 90000-0000', email: 'ana@x.example', observacoes: '', criadoEm: '' }
const peca = { id: 'oleo', nome: 'Óleo', codigo: 'O1', preco: 5000, minimo: 2, quantidade: 5, ativo: true }
const item = (quantidade = 4) => [{ tipo: 'peca' as const, pecaId: 'oleo', quantidade, valor: 5000 }, { tipo: 'servico' as const, descricao: 'Troca', quantidade: 1, valor: 8000 }]
describe('oficina', () => {
  let m: ReturnType<typeof mundo>; let veiculoId: string
  beforeEach(async () => { m = mundo({ clientes: [cliente, { ...cliente, id: 'c2' }], pecas: [peca] }); veiculoId = (await m.agir(admin, 'oficina.salvarVeiculo', { clienteId: 'c1', placa: 'abc-1d23', marca: 'Fiat', modelo: 'Uno', ano: 2010, km: 1000 })).id })
  const criar = async (q = 4, extra = {}) => (await m.agir(admin, 'oficina.salvarOrcamento', { clienteId: 'c1', veiculoId, queixa: 'Barulho', itens: item(q), desconto: 1000, validade: '2026-03-10', ...extra })).id
  const enviar = async (q = 4) => { const id = await criar(q); return { id, token: (await m.agir(admin, 'oficina.enviarOrcamento', { id })).token } }
  const aprovar = async (q = 4) => { const { id, token } = await enviar(q); await m.agir(null, 'oficina.responderOrcamento', { token, aprovar: true, nome: 'Ana' }); return m.ler<Orcamento>('orcamentos', id).ordemId }
  const estoque = () => m.ler<Peca>('pecas', 'oleo').quantidade
  const mudar = (id: string, situacao: Ordem['situacao']) => m.agir(admin, 'oficina.mudarSituacao', { id, situacao })

  it('normaliza a placa e não repete', async () => { expect(m.ler<{ placa: string }>('veiculos', veiculoId).placa).toBe('ABC1D23'); await expect(m.agir(admin, 'oficina.salvarVeiculo', { clienteId: 'c2', placa: 'ABC1D23', marca: 'x', modelo: 'y', ano: 2000, km: 0 })).rejects.toThrow('placa'); await expect(m.agir(admin, 'oficina.salvarVeiculo', { clienteId: 'c2', placa: '123', marca: 'x', modelo: 'y', ano: 2000, km: 0 })).rejects.toThrow('placa válida') })
  it('calcula o total no sistema e valida os itens', async () => {
    const o = m.ler<Orcamento>('orcamentos', await criar()); expect(o).toMatchObject({ total: 27000, numero: 1001, situacao: 'rascunho', cliente: 'Ana' }); expect(o.itens[0]!.descricao).toBe('Óleo')
    await expect(criar(4, { desconto: 9999999 })).rejects.toThrow('desconto'); await expect(criar(4, { itens: [] })).rejects.toThrow('item'); await expect(criar(4, { clienteId: 'c2' })).rejects.toThrow('outro cliente'); await expect(criar(4, { itens: [{ tipo: 'peca', quantidade: 1, valor: 1 }] })).rejects.toThrow('Escolha a peça')
  })
  it('o link mostra só o necessário e deixa de valer se o orçamento for editado', async () => {
    const { id, token } = await enviar(); const v = await m.agir(null, 'oficina.verOrcamento', { token }); expect(v).toMatchObject({ total: 27000, vencido: false }); expect(JSON.stringify(v)).not.toMatch(/ana@|90000|pecaId|token/)
    await criar(1, { id }); await expect(m.agir(null, 'oficina.verOrcamento', { token })).rejects.toThrow('link'); await expect(m.agir(null, 'oficina.verOrcamento', { token: '' })).rejects.toThrow()
  })
  it('aprova uma única vez e abre a ordem', async () => { const { id, token } = await enviar(); await m.agir(null, 'oficina.responderOrcamento', { token, aprovar: true, nome: 'Ana' }); await expect(m.agir(null, 'oficina.responderOrcamento', { token, aprovar: true, nome: 'Ana' })).rejects.toThrow('já foi respondido'); expect(m.todos('ordens')).toHaveLength(1); await expect(criar(1, { id })).rejects.toThrow('respondido') })
  it('orçamento vencido pode ser recusado, mas não aprovado', async () => { const { token } = await enviar(); m.agora = new Date('2026-03-12T12:00:00Z'); await expect(m.agir(null, 'oficina.responderOrcamento', { token, aprovar: true, nome: 'Ana' })).rejects.toThrow('venceu'); await m.agir(null, 'oficina.responderOrcamento', { token, aprovar: false, nome: 'Ana', motivo: 'Caro' }); expect(m.todos<Orcamento>('orcamentos')[0]).toMatchObject({ situacao: 'recusado', motivo: 'Caro' }); expect(m.todos('ordens')).toHaveLength(0) })
  it('baixa o estoque uma vez ao iniciar e devolve ao cancelar', async () => {
    const id = await aprovar(); expect(estoque()).toBe(5); await mudar(id, 'em_execucao'); expect(estoque()).toBe(1); await mudar(id, 'pronta'); await mudar(id, 'em_execucao'); expect(estoque()).toBe(1)
    await mudar(id, 'cancelada'); expect(estoque()).toBe(5); expect(m.todos<Movimento>('movimentos').map((x) => x.quantidade)).toEqual([-4, 4]); await expect(mudar(id, 'aberta')).rejects.toThrow('não pode ir')
  })
  it('sem estoque, nada muda', async () => { const id = await aprovar(6); await expect(mudar(id, 'em_execucao')).rejects.toThrow('há 5 e são necessárias 6'); expect(estoque()).toBe(5); expect(m.ler<Ordem>('ordens', id).situacao).toBe('aberta') })
  it('estoque não fica negativo e vínculos impedem exclusão', async () => { await expect(m.agir(admin, 'oficina.movimentar', { pecaId: 'oleo', quantidade: -6, motivo: 'Perda' })).rejects.toThrow('negativo'); await m.agir(admin, 'oficina.movimentar', { pecaId: 'oleo', quantidade: 3, motivo: 'Compra' }); expect(estoque()).toBe(8); await m.agir(admin, 'oficina.salvarPeca', { id: 'oleo', nome: 'Óleo 5W', preco: 1, minimo: 0 }); expect(estoque()).toBe(8); await criar(); await expect(m.agir(admin, 'oficina.excluirVeiculo', { id: veiculoId })).rejects.toThrow('não pode'); await expect(m.agir(admin, 'clientes.excluir', { id: 'c1' })).rejects.toThrow('orçamentos') })
  it('cliente comum não opera a oficina', async () => { await expect(m.agir(pessoa('cliente'), 'oficina.movimentar', { pecaId: 'oleo', quantidade: 1, motivo: 'teste' })).rejects.toThrow('administrador') })
})
