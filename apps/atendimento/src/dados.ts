import type { Conversa, Empresa, Mensagem, Profissional, Servico } from '@pf/dominio'
import { expediente, semearAgenda, type Semente } from '@pf/core'
import { config } from '../cliente.config'

const servicos: Servico[] = [
  { id: 'banho', nome: 'Banho', descricao: 'Banho, secagem e escovação.', duracao: 60, preco: 6500, ativo: true },
  { id: 'tosa', nome: 'Tosa e banho', descricao: 'Tosa higiênica ou completa, com banho.', duracao: 90, preco: 11000, ativo: true },
  { id: 'consulta', nome: 'Consulta veterinária', descricao: 'Avaliação clínica.', duracao: 30, preco: 16000, ativo: true },
  { id: 'vacina', nome: 'Vacina', descricao: 'Aplicação com registro na carteirinha.', duracao: 30, preco: 9000, ativo: true },
]
const profissionais: Profissional[] = [
  { id: 'teo', nome: 'Téo', funcao: 'Banho e tosa', servicos: ['banho', 'tosa'], jornada: expediente([1, 2, 3, 4, 5, 6], [[480, 720], [780, 1080]]), ativo: true },
  { id: 'iara', nome: 'Dra. Iara', funcao: 'Veterinária', servicos: ['consulta', 'vacina'], jornada: expediente([1, 2, 3, 4, 5], [[540, 1020]]), ativo: true },
]
const conversa = (id: string, nome: string, atras: number, agora: Date, falas: [Mensagem['autor'], string][], extra: Partial<Conversa> = {}): [Conversa, Mensagem[]] => {
  const inicio = agora.getTime() - atras * 60_000
  const ms = falas.map(([autor, texto], i): Mensagem => ({ id: `${id}-${i}`, conversaId: id, autor, texto, opcoes: [], em: new Date(inicio + i * 40_000).toISOString(), ordem: i + 1 }))
  return [{ id, nome, telefone: '(00) 90000-0010', canal: 'demo', modo: 'misto', atendimento: 'bot', etapa: 'menu', dados: {}, n: ms.length, ultima: falas.at(-1)![1], ultimaEm: ms.at(-1)!.em, naoLidas: 0, atendente: '', ...extra }, ms]
}
export const semente: Semente = {
  versao: 1,
  contas: [{ uid: 'demo-admin', papel: 'admin', nome: 'Atendente', email: 'equipe@petluar.example', rotulo: 'Entrar como administrador' }],
  criar: (agora) => {
    const [a, ma] = conversa('ex1', 'Laura Exemplo', 25, agora, [
      ['cliente', 'Oi! Meu cachorro comeu um pedaço de chocolate'], ['ia', config.textos.transferencia], ['sistema', 'Conversa transferida para a equipe.'], ['cliente', 'Consigo levar ele agora?']], { atendimento: 'fila', naoLidas: 2 })
    const [b, mb] = conversa('ex2', 'Marcos Exemplo', 180, agora, [
      ['cliente', 'quanto custa a tosa?'], ['ia', 'Banho: R$ 65,00 (60 min)\nConsulta veterinária: R$ 160,00 (30 min)\nTosa e banho: R$ 110,00 (90 min)\nVacina: R$ 90,00 (30 min)\n\nQuer agendar?'], ['cliente', 'depois eu vejo, obrigado']])
    const empresa: Empresa = {
      id: 'atendimento', nome: config.nome, saudacao: config.textos.saudacao, endereco: config.contatos.endereco, horario: config.contatos.horario, transferencia: config.textos.transferencia,
      informacoes: 'Atende cães e gatos. Tem estacionamento na porta. Não faz cirurgia. (Informações fictícias.)',
    }
    return { ...semearAgenda(agora, config.fuso, servicos, profissionais), conversas: [a, b], mensagens: [...ma, ...mb], empresa: [empresa], clientes: [] }
  },
}
