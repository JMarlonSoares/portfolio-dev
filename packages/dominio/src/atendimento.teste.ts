import { beforeEach, describe, expect, it } from 'vitest'
import { interpretarSimulado, type Agendamento, type Conversa, type Mensagem, type ModoAtendimento } from './index'
import { mundo, pessoa } from './apoio-teste'

const dia = { periodos: [{ inicio: 540, fim: 1080 }] }
const servicos = [{ id: 'banho', nome: 'Banho', descricao: '', duracao: 60, preco: 6000, ativo: true }, { id: 'vet', nome: 'Consulta veterinária', descricao: '', duracao: 30, preco: 15000, ativo: true }]
const prof = { id: 'p', nome: 'Téo', funcao: '', servicos: ['banho', 'vet'], jornada: [{ periodos: [] }, dia, dia, dia, dia, dia, { periodos: [] }], ativo: true }
const empresa = { id: 'atendimento', nome: 'X', saudacao: 'Olá! Sou o bot.', endereco: 'Rua Um', horario: 'Seg a sex', transferencia: 'Vou chamar a equipe.', informacoes: '' }

describe('intérprete simulado', () => {
  const i = (t: string) => interpretarSimulado(t, { servicos, hoje: '2026-03-02' })
  it('entende serviço, dia e hora em português', () => {
    expect(i('Quero marcar um banho amanhã às 15h')).toMatchObject({ intencao: 'agendar', servicoId: 'banho', data: '2026-03-03', minutos: 900, periodo: null })
    expect(i('consulta na sexta de manhã')).toMatchObject({ servicoId: 'vet', data: '2026-03-06', periodo: 'manha' }); expect(i('às 3 da tarde')).toMatchObject({ minutos: 900 }); expect(i('dia 10 às 9:30')).toMatchObject({ data: '2026-03-10', minutos: 570 })
  })
  it('reconhece as outras intenções', () => {
    expect(i('quanto custa o banho?').intencao).toBe('precos'); expect(i('onde fica?').intencao).toBe('endereco'); expect(i('quero falar com um atendente').intencao).toBe('humano'); expect(i('Sim, pode').intencao).toBe('confirmar'); expect(i('Bom dia').intencao).toBe('saudacao'); expect(i('abacaxi').intencao).toBe('outro')
  })
})
describe('conversa', () => {
  let m: ReturnType<typeof mundo>; let id: string
  const admin = pessoa('admin')
  beforeEach(() => { m = mundo({ servicos, profissionais: [prof], empresa: [empresa] }) })
  const comecar = async (modo: ModoAtendimento) => { id = (await m.agir(null, 'atendimento.iniciar', { nome: 'Ana', modo })).id }
  const msgs = () => m.todos<Mensagem>('mensagens').sort((a, b) => a.ordem - b.ordem)
  const falar = async (texto: string) => { await m.agir(null, 'atendimento.simular', { conversaId: id, texto }); return msgs().at(-1)! }
  const conversa = () => m.ler<Conversa>('conversas', id)

  it('regras: menu, agendamento por números e consulta', async () => {
    await comecar('regras'); expect((await falar('oi')).opcoes).toContain('Agendar')
    expect((await falar('1')).texto).toContain('Qual serviço'); expect((await falar('Banho')).texto).toContain('Qual prefere'); expect((await falar('2')).texto).toContain('Horários para Banho')
    expect((await falar('1')).texto).toContain('Confirma?'); expect((await falar('Confirmar')).texto).toContain('Pronto!')
    expect(m.todos<Agendamento>('agendamentos')[0]).toMatchObject({ servico: 'Banho', data: '2026-03-03', inicio: 540, origem: 'conversa', clienteUid: id }); expect((await falar('3')).texto).toContain('Banho')
  })
  it('regras: não entende frase livre e ensina a voltar', async () => { await comecar('regras'); await falar('oi'); expect((await falar('quero banho amanhã')).texto).toContain('Não entendi'); expect((await falar('xyz')).texto).toContain('menu'); expect((await falar('menu')).opcoes).toHaveLength(5) })
  it('IA: marca com uma frase e sugere outro horário se estiver ocupado', async () => {
    await comecar('ia'); const r = await falar('Quero um banho amanhã às 15h'); expect(r.autor).toBe('ia'); expect(r.texto).toContain('às 15:00'); await falar('sim'); expect(m.todos('agendamentos')).toHaveLength(1)
    await falar('banho amanhã às 15h'); expect(msgs().at(-1)!.texto).toContain('15:00 não está livre'); expect((await falar('às 16h')).texto).toContain('às 16:00')
  })
  it('bot + IA: aceita número e frase na mesma conversa', async () => { await comecar('misto'); await falar('oi'); expect((await falar('1')).autor).toBe('bot'); const r = await falar('consulta na quinta às 10h'); expect(r.autor).toBe('ia'); expect(r.texto).toContain('às 10:00'); expect((await falar('1')).texto).toContain('Pronto!') })
  it('bot + IA: a primeira mensagem já pode ser um pedido completo', async () => { await comecar('misto'); expect((await falar('quero um banho amanhã às 15h')).texto).toContain('Confirma?') })
  it('usa a resposta da IA real só para assuntos livres e ignora serviço inventado', async () => {
    const { receberMensagem } = await import('./atendimento'); const { criarTx } = await import('../../core/src/backend/demo')
    await comecar('ia'); const banco = Object.fromEntries(['servicos', 'profissionais', 'empresa', 'conversas'].map((c) => [c, Object.fromEntries(m.todos<{ id: string }>(c).map((d) => [d.id, d]))]))
    const { tx, aplicar } = criarTx(banco)
    await receberMensagem({ tx, ator: null, agora: m.agora, fuso: 'America/Sao_Paulo', pagamentoTeste: false, simulador: false }, { conversa: conversa(), texto: 'x', ia: { intencao: 'agendar', servicoId: 'inventado', data: null, minutos: null, periodo: null, resposta: 'Já agendei!' } })
    aplicar(); expect(Object.values(banco.mensagens!).map((x) => (x as Mensagem).texto).join()).toContain('Qual serviço'); expect(JSON.stringify(banco)).not.toContain('Já agendei')
  })
  it('transferência: bot se cala, equipe assume, responde e devolve', async () => {
    await comecar('misto'); await falar('quero falar com uma pessoa'); expect(conversa().atendimento).toBe('fila')
    const antes = msgs().length; await falar('alô?'); expect(msgs()).toHaveLength(antes + 1); expect(conversa().naoLidas).toBe(2)
    await expect(m.agir(admin, 'atendimento.responder', { conversaId: id, texto: 'Oi' })).rejects.toThrow('Assuma'); await m.agir(admin, 'atendimento.assumir', { conversaId: id }); await m.agir(admin, 'atendimento.responder', { conversaId: id, texto: 'Oi, sou a Bia.' })
    expect(msgs().at(-1)).toMatchObject({ autor: 'humano' }); expect(conversa().naoLidas).toBe(0); await m.agir(admin, 'atendimento.devolver', { conversaId: id }); expect((await falar('menu')).autor).toBe('bot')
    await m.agir(admin, 'atendimento.excluir', { conversaId: id }); expect(m.todos('mensagens')).toHaveLength(0)
  })
  it('se a vaga sumir antes de confirmar, oferece outra', async () => {
    await comecar('ia'); await falar('banho amanhã às 15h'); await m.agir(admin, 'agenda.agendar', { servicoId: 'banho', profissionalId: 'p', data: '2026-03-03', inicio: 900, nome: 'Rui', telefone: '(00) 90000-0000' })
    expect((await falar('sim')).texto).toContain('Horários para Banho'); expect(m.todos('agendamentos')).toHaveLength(1)
  })
})
