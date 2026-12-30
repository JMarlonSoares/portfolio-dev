import { beforeEach, describe, expect, it } from 'vitest'
import type { Cupom, EntradaAcao, Pedido, Produto } from './index'
import { mundo, pessoa } from './apoio-teste'

const admin = pessoa('admin'); const ana = pessoa('cliente', 'ana')
const arte = { forma: 'pacote' as const, motivo: 'sol' as const, cor: '#aabbcc' }
const produto = { id: 'p1', nome: 'Café', descricao: 'Bom café', categoria: 'Cafés', notas: '', ativo: true, imagem: '', arte, variacoes: [{ id: 'v1', nome: '250 g', preco: 3000, peso: 250, estoque: 3 }, { id: 'v2', nome: '1 kg', preco: 9000, peso: 1000, estoque: 5 }] }
const cupom = (codigo: string, tipo: Cupom['tipo'], valor: number, x = {}) => ({ id: codigo, codigo, tipo, valor, minimo: 0, validade: '2026-12-31', limite: 2, usos: 0, ativo: true, ...x })
const endereco = { nome: 'Ana', telefone: '(00) 90000-0000', cep: '01000-000', rua: 'Rua Um', numero: '1', bairro: 'Centro', cidade: 'Cidade', uf: 'sp' }
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
describe('loja', () => {
  let m: ReturnType<typeof mundo>; let n = 0
  beforeEach(() => { m = mundo({ produtos: [produto], cupons: [cupom('DEZ', 'percentual', 10), cupom('FRETE', 'frete', 0), cupom('VELHO', 'valor', 500, { validade: '2026-01-01' }), cupom('ALTO', 'valor', 99999, { minimo: 6000 })] }) })
  const itens = (quantidade = 2) => [{ produtoId: 'p1', variacaoId: 'v1', quantidade }]
  const cotar = (d: Partial<EntradaAcao<'loja.cotar'>> = {}) => m.agir(null, 'loja.cotar', { itens: itens(), cep: '01000000', ...d })
  const comprar = async (d: Partial<EntradaAcao<'loja.finalizar'>> = {}) => { const c = await cotar({ itens: d.itens ?? itens(), cupom: d.cupom }); return m.agir(ana, 'loja.finalizar', { chave: uuid(++n), itens: itens(), frete: 'economico', endereco, pagamento: 'cartao', totalVisto: c.total, ...d }) }
  const estoque = () => m.ler<Produto>('produtos', 'p1').variacoes[0]!.estoque

  it('cota com frete, cupom e avisos', async () => {
    expect(await cotar()).toMatchObject({ subtotal: 6000, frete: 1530, total: 7530 }); expect(await cotar({ cupom: 'dez' })).toMatchObject({ desconto: 600, total: 6930 }); expect(await cotar({ cupom: 'FRETE' })).toMatchObject({ frete: 0 })
    expect((await cotar({ cupom: 'VELHO' })).erroCupom).toContain('venceu'); expect((await cotar({ cupom: 'ALTO' })).total).toBe(1530); expect((await cotar({ cupom: 'ALTO', itens: itens(1) })).erroCupom).toContain('60,00'); expect((await cotar({ itens: itens(9) })).avisos[0]).toContain('há só 3')
    expect((await cotar({ itens: [{ produtoId: 'x', variacaoId: 'y', quantidade: 1 }] })).avisos).toHaveLength(1); expect((await cotar({ itens: [{ produtoId: 'p1', variacaoId: 'v2', quantidade: 3 }] })).frete).toBe(0)
  })
  it('linhas repetidas somam contra o estoque', async () => { expect((await cotar({ itens: [...itens(2), ...itens(2)] })).avisos[0]).toContain('há só 3') })
  it('compra baixa o estoque e usa o cupom uma vez', async () => { const { id } = await comprar({ cupom: 'DEZ' }); expect(m.ler<Pedido>('pedidos', id)).toMatchObject({ situacao: 'pago', total: 6930, numero: 1001, teste: true }); expect(estoque()).toBe(1); expect(m.ler<Cupom>('cupons', 'DEZ').usos).toBe(1) })
  it('repetir o envio não duplica', async () => { const chave = uuid(999); await comprar({ chave }); await m.agir(ana, 'loja.finalizar', { chave, itens: itens(), frete: 'economico', endereco, pagamento: 'cartao', totalVisto: 0 }); expect(m.todos('pedidos')).toHaveLength(1); expect(estoque()).toBe(1) })
  it('recusa preço alterado, estoque insuficiente e cartão recusado sem gravar nada', async () => {
    await expect(comprar({ totalVisto: 1 })).rejects.toThrow('total mudou'); await expect(comprar({ itens: itens(9) })).rejects.toThrow('há só 3'); expect(await comprar({ resultadoTeste: 'recusado' })).toMatchObject({ recusado: true }); expect(m.todos('pedidos')).toHaveLength(0); expect(estoque()).toBe(3)
  })
  it('pix aguarda, paga ou cancela devolvendo estoque e cupom', async () => {
    const { id } = await comprar({ pagamento: 'pix', cupom: 'DEZ' }); expect(estoque()).toBe(1); await expect(m.agir(pessoa('cliente', 'rui'), 'loja.cancelarMeu', { id })).rejects.toThrow('outra conta'); await m.agir(ana, 'loja.cancelarMeu', { id }); expect(estoque()).toBe(3); expect(m.ler<Cupom>('cupons', 'DEZ').usos).toBe(0)
    const { id: b } = await comprar({ pagamento: 'pix' }); await m.agir(ana, 'loja.pagarPixTeste', { id: b }); await expect(m.agir(ana, 'loja.cancelarMeu', { id: b })).rejects.toThrow('antes do pagamento')
  })
  it('painel segue a ordem das etapas', async () => { const { id } = await comprar(); await expect(m.agir(admin, 'loja.mudarPedido', { id, situacao: 'entregue' })).rejects.toThrow('não pode ir'); for (const situacao of ['separando', 'enviado', 'entregue'] as const) await m.agir(admin, 'loja.mudarPedido', { id, situacao, rastreio: 'BR1' }); expect(m.ler<Pedido>('pedidos', id)).toMatchObject({ situacao: 'entregue', rastreio: 'BR1' }) })
  it('editar o produto preserva o estoque atual', async () => {
    await comprar(); const { id, ...p } = produto; await m.agir(admin, 'loja.salvarProduto', { id, ...p, nome: 'Café novo' }); expect(estoque()).toBe(1); await expect(m.agir(admin, 'loja.ajustarEstoque', { produtoId: 'p1', variacaoId: 'v1', quantidade: -2 })).rejects.toThrow('negativo')
    await expect(m.agir(admin, 'loja.salvarCupom', { novo: true, cupom: { codigo: 'DEZ', tipo: 'percentual', valor: 5, minimo: 0, validade: '2026-12-31', limite: 1, ativo: true } })).rejects.toThrow('Já existe'); await expect(m.agir(admin, 'loja.salvarCupom', { novo: true, cupom: { codigo: 'CEM', tipo: 'percentual', valor: 500, minimo: 0, validade: '2026-12-31', limite: 1, ativo: true } })).rejects.toThrow('1 a 100')
  })
})
