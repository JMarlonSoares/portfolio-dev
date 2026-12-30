import { agoraLocal, calcularFrete, somarDias, type Cupom, type Pedido, type Produto, type SituacaoPedido } from '@pf/dominio'
import type { Semente } from '@pf/core'
import { config } from '../cliente.config'

const cafe = (preco: number, estoque: [number, number, number, number]) => [
  { id: 'g250', nome: '250 g, em grãos', preco, peso: 270, estoque: estoque[0] }, { id: 'm250', nome: '250 g, moído', preco, peso: 270, estoque: estoque[1] },
  { id: 'g1000', nome: '1 kg, em grãos', preco: Math.round(preco * 3.6), peso: 1040, estoque: estoque[2] }, { id: 'm1000', nome: '1 kg, moído', preco: Math.round(preco * 3.6), peso: 1040, estoque: estoque[3] }]
const p = (id: string, nome: string, categoria: string, notas: string, descricao: string, arte: Produto['arte'], variacoes: Produto['variacoes']): Produto => ({ id, nome, categoria, notas, descricao, arte, variacoes, imagem: '', ativo: true })
const produtos: Produto[] = [
  p('neblina', 'Neblina', 'Cafés', 'Torra clara, cítrico e floral', 'Torra clara para coados delicados. Acidez viva, corpo leve e final de flor de laranjeira.', { forma: 'pacote', motivo: 'montanha', cor: '#8ec5d6' }, cafe(3890, [18, 12, 6, 4])),
  p('quintal', 'Quintal', 'Cafés', 'Torra média, caramelo e castanha', 'O café de todo dia. Doce, encorpado na medida e bom em qualquer método.', { forma: 'pacote', motivo: 'sol', cor: '#ffc23d' }, cafe(3290, [30, 26, 10, 9])),
  p('brasa', 'Brasa', 'Cafés', 'Torra escura, cacau e melaço', 'Para quem gosta de café forte e de espresso. Amargor macio e final longo.', { forma: 'pacote', motivo: 'ondas', cor: '#e8573f' }, cafe(3490, [14, 0, 5, 2])),
  p('mata', 'Mata Fina', 'Cafés', 'Torra média, frutas vermelhas', 'Fermentação lenta, perfume de frutas vermelhas e doçura de rapadura.', { forma: 'pacote', motivo: 'folhas', cor: '#79b86b' }, cafe(4690, [9, 7, 3, 3])),
  p('sereno', 'Sereno', 'Cafés', 'Descafeinado, doce e leve', 'Descafeinado para o fim da tarde. Notas de baunilha e biscoito.', { forma: 'pacote', motivo: 'flor', cor: '#b9a5e3' }, cafe(4190, [11, 10, 4, 0])),
  p('coador', 'Coador Miúdo', 'Preparo', 'Cerâmica, para 2 xícaras', 'Coador de cerâmica com ranhuras altas. Use com filtro de papel nº 2.', { forma: 'coador', motivo: 'ondas', cor: '#ff8162' }, [{ id: 'coral', nome: 'Coral', preco: 8900, peso: 520, estoque: 7 }, { id: 'verde', nome: 'Verde', preco: 8900, peso: 520, estoque: 5 }]),
  p('moedor', 'Moedor de Manivela', 'Preparo', 'Mós de cerâmica, 30 g', 'Moagem ajustável, do espresso à prensa. Desmonta para limpar.', { forma: 'moedor', motivo: 'graos', cor: '#3c7a5c' }, [{ id: 'unico', nome: 'Único', preco: 17900, peso: 780, estoque: 6 }]),
  p('caneca', 'Caneca Cumbuca', 'Utensílios', 'Esmaltada, 300 ml', 'Caneca esmaltada, leve e resistente. Não vai ao micro-ondas.', { forma: 'caneca', motivo: 'montanha', cor: '#ffc23d' }, [{ id: 'amarela', nome: 'Amarela', preco: 4900, peso: 310, estoque: 15 }, { id: 'azul', nome: 'Azul', preco: 4900, peso: 310, estoque: 2 }]),
]
export const semente: Semente = {
  versao: 1,
  contas: [
    { uid: 'demo-admin', papel: 'admin', nome: 'Gerente da loja', email: 'loja@serramiuda.example', rotulo: 'Entrar como administrador' },
    { uid: 'demo-cliente', papel: 'cliente', nome: 'Cliente Demo', email: 'cliente@serramiuda.example', rotulo: 'Entrar como cliente' },
  ],
  criar: (agora) => {
    const hoje = agoraLocal(agora, config.fuso).data
    const cupons: Cupom[] = [{ codigo: 'BEMVINDO10', tipo: 'percentual', valor: 10, minimo: 0, limite: 500 }, { codigo: 'FRETEGRATIS', tipo: 'frete', valor: 0, minimo: 8000, limite: 200 }, { codigo: 'MENOS20', tipo: 'valor', valor: 2000, minimo: 12000, limite: 100 }]
      .map((c) => ({ id: c.codigo, ...c, validade: somarDias(hoje, 90), usos: 0, ativo: true }) as Cupom)
    const caminho: SituacaoPedido[] = ['pago', 'separando', 'enviado', 'entregue']
    const feitos: [string, string, number, SituacaoPedido, number][] = [['quintal', 'm250', 2, 'entregue', 24], ['neblina', 'g250', 1, 'entregue', 19], ['moedor', 'unico', 1, 'entregue', 15], ['brasa', 'g1000', 1, 'enviado', 5], ['caneca', 'amarela', 3, 'enviado', 4], ['quintal', 'g250', 3, 'separando', 2], ['mata', 'm250', 1, 'pago', 1], ['coador', 'coral', 1, 'aguardando', 0], ['quintal', 'g1000', 1, 'pago', 0]]
    const pedidos = feitos.map(([pid, vid, quantidade, situacao, dias], i): Pedido => {
      const prod = produtos.find((x) => x.id === pid)!; const v = prod.variacoes.find((x) => x.id === vid)!; const meu = i % 4 === 0; const nome = meu ? 'Cliente Demo' : ['Bento', 'Dora', 'Edu'][i % 3]! + ' Exemplo'
      const subtotal = v.preco * quantidade; const f = calcularFrete('01000000', v.peso * quantidade, subtotal)[0]!; const em = (k = 0) => new Date(agora.getTime() - dias * 86400_000 - 3600_000 + k * 1800_000).toISOString()
      return { id: `ped${i}`, numero: 1001 + i, clienteUid: meu ? 'demo-cliente' : `ficticio-${i}`, cliente: nome, email: meu ? 'cliente@serramiuda.example' : `pessoa${i}@exemplo.example`, endereco: { nome, telefone: '(00) 90000-0000', cep: '01000000', rua: 'Rua de Exemplo', numero: String(10 + i), complemento: '', bairro: 'Centro', cidade: 'Cidade Exemplo', uf: 'SP' },
        itens: [{ produtoId: pid, variacaoId: vid, nome: prod.nome, variacao: v.nome, preco: v.preco, quantidade }], subtotal, desconto: 0, frete: f.valor, total: subtotal + f.valor, cupom: '', entrega: f.nome, prazo: f.dias, pagamento: situacao === 'aguardando' || i % 2 ? 'pix' : 'cartao', teste: true, situacao,
        historico: situacao === 'aguardando' ? [{ situacao, em: em() }] : caminho.slice(0, caminho.indexOf(situacao) + 1).map((s, k) => ({ situacao: s, em: em(k) })), rastreio: ['enviado', 'entregue'].includes(situacao) ? `EXEMPLO${1001 + i}` : '', criadoEm: em() }
    })
    return { produtos, cupons, pedidos, contadores: [{ id: 'pedidos', valor: 1000 + pedidos.length } as never] }
  },
}
