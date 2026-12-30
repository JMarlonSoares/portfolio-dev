import { agoraLocal, somarDias, somarItens, type Cliente, type ItemOrcamento, type Movimento, type Orcamento, type Ordem, type Peca, type SituacaoOrdem, type Veiculo } from '@pf/dominio'
import type { Semente } from '@pf/core'
import { config } from '../cliente.config'

const pecas: Peca[] = ([
  ['oleo', 'Óleo 5W30 sintético (litro)', 'OL-530', 5200, 12, 34], ['filtro', 'Filtro de óleo', 'FO-12', 3800, 5, 9], ['pastilha', 'Pastilha de freio dianteira (jogo)', 'PF-08', 16500, 3, 2],
  ['disco', 'Disco de freio (par)', 'DF-21', 32000, 2, 4], ['vela', 'Vela de ignição', 'VI-04', 4200, 8, 16], ['correia', 'Correia dentada', 'CD-33', 18900, 2, 1], ['bateria', 'Bateria 60 Ah', 'BT-60', 45900, 2, 3],
] as const).map(([id, nome, codigo, preco, minimo, quantidade]) => ({ id, nome, codigo, preco, minimo, quantidade, ativo: true }))
const peca = (id: string, quantidade = 1): ItemOrcamento => { const p = pecas.find((x) => x.id === id)!; return { tipo: 'peca', pecaId: id, descricao: p.nome, quantidade, valor: p.preco } }
const servico = (descricao: string, valor: number): ItemOrcamento => ({ tipo: 'servico', pecaId: '', descricao, quantidade: 1, valor })
const pessoas = ['Cliente Demo', 'Helena Exemplo', 'Ivo Exemplo', 'Joana Exemplo', 'Kauê Exemplo']
const carros = [['Fiat', 'Argo', 2021, 'ZZZ1A23', 'Branco'], ['Volkswagen', 'Gol', 2014, 'ZZZ4B56', 'Prata'], ['Chevrolet', 'Onix', 2019, 'ZZZ7C89', 'Vermelho'], ['Renault', 'Kwid', 2022, 'ZZZ2D34', 'Laranja'], ['Ford', 'Ka', 2012, 'ZZZ5678', 'Preto']] as const
const trabalhos: { quem: number; queixa: string; itens: ItemOrcamento[]; ordem?: SituacaoOrdem; envio?: 'enviado' | 'rascunho' | 'recusado'; dias: number; mecanico?: string; recado?: string }[] = [
  { quem: 0, queixa: 'Troca de óleo e revisão antes de viajar.', itens: [peca('oleo', 4), peca('filtro'), servico('Troca de óleo e revisão de 30 itens', 18000)], ordem: 'entregue', dias: 32, mecanico: 'Beto' },
  { quem: 1, queixa: 'Bateria não segura carga.', itens: [peca('bateria'), servico('Teste do sistema elétrico', 9000)], ordem: 'entregue', dias: 14, mecanico: 'Lia' },
  { quem: 2, queixa: 'Motor falhando em baixa rotação.', itens: [peca('vela', 4), servico('Limpeza de bicos e troca de velas', 22000)], ordem: 'em_execucao', dias: 3, mecanico: 'Lia', recado: 'Velas trocadas. Falta o teste de rua.' },
  { quem: 3, queixa: 'Revisão de 40 mil km.', itens: [peca('oleo', 3), peca('filtro'), servico('Revisão completa', 35000)], ordem: 'pronta', dias: 4, mecanico: 'Beto', recado: 'Pode retirar até as 18h.' },
  { quem: 4, queixa: 'Barulho no motor ao ligar.', itens: [peca('correia'), servico('Troca da correia dentada', 28000)], ordem: 'aberta', dias: 1 },
  { quem: 0, queixa: 'Freio chiando ao parar.', itens: [peca('pastilha'), peca('disco'), servico('Troca de pastilhas e discos dianteiros', 24000)], envio: 'enviado', dias: 1 },
  { quem: 1, queixa: 'Ar-condicionado não gela.', itens: [servico('Diagnóstico e recarga de gás', 26000)], envio: 'rascunho', dias: 0 },
  { quem: 3, queixa: 'Para-choque solto.', itens: [servico('Reparo e fixação do para-choque', 32000)], envio: 'recusado', dias: 20 },
]
const caminho: SituacaoOrdem[] = ['aberta', 'em_execucao', 'pronta', 'entregue']

export const semente: Semente = {
  versao: 1,
  contas: [
    { uid: 'demo-admin', papel: 'admin', nome: 'Gerente da oficina', email: 'oficina@torque8.example', rotulo: 'Entrar como administrador' },
    { uid: 'demo-cliente', papel: 'cliente', nome: 'Cliente Demo', email: 'cliente@torque8.example', rotulo: 'Entrar como cliente' },
  ],
  criar: (agora) => {
    const hoje = agoraLocal(agora, config.fuso).data
    const quando = (dias: number, horas = 0) => new Date(agora.getTime() - dias * 86400_000 + horas * 3600_000).toISOString()
    const clientes: Cliente[] = pessoas.map((nome, i) => ({ id: `c${i}`, nome, telefone: `(00) 90000-01${i}0`, email: i ? `pessoa${i}@exemplo.example` : 'cliente@torque8.example', observacoes: '', criadoEm: quando(60) }))
    const veiculos: Veiculo[] = carros.map(([marca, modelo, ano, placa, cor], i) => ({ id: `v${i}`, clienteId: `c${i}`, cliente: pessoas[i]!, marca, modelo, ano, placa, cor, km: 21000 + i * 17350 }))
    const orcamentos: Orcamento[] = []; const ordens: Ordem[] = []
    trabalhos.forEach((t, i) => {
      const c = clientes[t.quem]!; const v = veiculos[t.quem]!; const criadoEm = quando(t.dias, -2); const total = somarItens(t.itens); const situacao = t.ordem ? 'aprovado' : t.envio!
      const comum = { clienteId: c.id, cliente: c.nome, clienteEmail: c.email, veiculoId: v.id, veiculo: `${v.marca} ${v.modelo} ${v.ano}`, placa: v.placa, queixa: t.queixa, itens: t.itens, total }
      orcamentos.push({ id: `o${i}`, numero: 1001 + i, ...comum, telefone: c.telefone, desconto: 0, validade: somarDias(hoje, 10 - t.dias), observacoes: 'Garantia de 90 dias para peças e serviços.', situacao, visivel: situacao !== 'rascunho', token: situacao === 'rascunho' ? '' : `demo-orcamento-${1001 + i}`,
        criadoEm, respondidoEm: t.ordem || t.envio === 'recusado' ? quando(t.dias, -1) : '', respondidoPor: t.ordem || t.envio === 'recusado' ? c.nome : '', motivo: t.envio === 'recusado' ? 'Vou deixar para depois.' : '', ordemId: t.ordem ? `os${i}` : '' })
      if (t.ordem) {
        const historico = caminho.slice(0, caminho.indexOf(t.ordem) + 1).map((s, k) => ({ situacao: s, em: quando(t.dias, k * 7 - 1) })).filter((h) => h.em <= agora.toISOString())
        ordens.push({ id: `os${i}`, numero: 1001 + ordens.length, orcamentoId: `o${i}`, ...comum, situacao: t.ordem, historico, mecanico: t.mecanico ?? '', previsao: t.ordem === 'entregue' ? '' : somarDias(hoje, 1), recado: t.recado ?? '', baixado: t.ordem !== 'aberta', criadoEm })
      }
    })
    const movimentos: Movimento[] = pecas.map((p, i) => ({ id: `m${i}`, pecaId: p.id, peca: p.nome, quantidade: p.quantidade, saldo: p.quantidade, motivo: 'Contagem inicial', por: 'Gerente da oficina', em: quando(40) }))
    return { clientes, veiculos, pecas, movimentos, orcamentos, ordens, contadores: [{ id: 'orcamentos', valor: 1000 + orcamentos.length } as never, { id: 'ordens', valor: 1000 + ordens.length } as never] }
  },
}
