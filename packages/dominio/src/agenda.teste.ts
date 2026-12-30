import { beforeEach, describe, expect, it } from 'vitest'
import { ajustesPadrao, horariosLivres, type Agendamento, type Ocupacao, type Profissional, type Servico } from './index'
import { mundo, pessoa } from './apoio-teste'

const servico: Servico = { id: 's', nome: 'Corte', descricao: '', duracao: 60, preco: 5000, ativo: true }
const dia = { periodos: [{ inicio: 540, fim: 720 }, { inicio: 780, fim: 1080 }] }
const prof: Profissional = { id: 'p', nome: 'Lia', funcao: '', servicos: ['s'], jornada: [{ periodos: [] }, dia, dia, dia, dia, dia, { periodos: [] }], ativo: true }
// 02/03/2026 é segunda; meio-dia em Londres são 9h em São Paulo.
const agora = { data: '2026-03-02', minutos: 540 }
const base = { servico, profissional: prof, data: '2026-03-03', ocupados: [], agora, ajustes: ajustesPadrao }

describe('horários livres', () => {
  it('respeita expediente, almoço e duração', () => {
    const h = horariosLivres(base); expect(h[0]).toBe(540); expect(h).toContain(660); expect(h).not.toContain(690); expect(h).not.toContain(720); expect(h.at(-1)).toBe(1020)
  })
  it('tira conflitos, mas aceita horários encostados', () => {
    const h = horariosLivres({ ...base, ocupados: [{ ref: 'x', inicio: 600, fim: 660 }] }); expect(h.slice(0, 2)).toEqual([540, 660])
    expect(horariosLivres({ ...base, ocupados: [{ ref: 'x', inicio: 600, fim: 660 }], ignorar: 'x' })).toContain(600)
  })
  it('respeita antecedência, folga, passado e limite de dias', () => {
    expect(horariosLivres({ ...base, data: '2026-03-02' })[0]).toBe(600); expect(horariosLivres({ ...base, data: '2026-03-02', semAntecedencia: true })[0]).toBe(540)
    for (const data of ['2026-03-01', '2026-03-08', '2026-05-04']) expect(horariosLivres({ ...base, data })).toEqual([])
    expect(horariosLivres({ ...base, agora: { data: '2026-03-02', minutos: 1430 }, ajustes: { ...ajustesPadrao, antecedencia: 720 } })[0]).toBe(720 + 60)
  })
})
describe('agendamentos', () => {
  let m: ReturnType<typeof mundo>
  const ana = pessoa('cliente', 'ana'); const bia = pessoa('cliente', 'bia'); const admin = pessoa('admin')
  const pedido = { servicoId: 's', profissionalId: 'p', data: '2026-03-03', inicio: 600, nome: 'Ana', telefone: '(00) 90000-0000' }
  beforeEach(() => { m = mundo({ servicos: [servico], profissionais: [prof, { ...prof, id: 'q', nome: 'Rui' }] }) })
  const ocupados = (id: string) => (m.ler<Ocupacao>('ocupacao', id)?.itens ?? []).map((i) => i.inicio)

  it('bloqueia conflito, até parcial, e exige login', async () => {
    await expect(m.agir(null, 'agenda.agendar', pedido)).rejects.toThrow('Entre')
    await m.agir(ana, 'agenda.agendar', pedido)
    await expect(m.agir(bia, 'agenda.agendar', pedido)).rejects.toThrow('indisponível'); await expect(m.agir(bia, 'agenda.agendar', { ...pedido, inicio: 570 })).rejects.toThrow('indisponível')
    await expect(m.agir(bia, 'agenda.agendar', { ...pedido, inicio: 601 })).rejects.toThrow('indisponível')
    await m.agir(bia, 'agenda.agendar', { ...pedido, profissionalId: 'q' }); expect(m.todos('agendamentos')).toHaveLength(2); expect(m.ler('clientes', 'ana')).toMatchObject({ nome: 'Ana', email: 'ana@x.example' })
  })
  it('remarca liberando o horário antigo, inclusive no mesmo dia', async () => {
    const { id } = await m.agir(ana, 'agenda.agendar', pedido)
    await m.agir(ana, 'agenda.remarcar', { id, profissionalId: 'p', data: '2026-03-03', inicio: 630 }); expect(ocupados('p_2026-03-03')).toEqual([630])
    await m.agir(ana, 'agenda.remarcar', { id, profissionalId: 'q', data: '2026-03-04', inicio: 540 }); expect(ocupados('p_2026-03-03')).toEqual([]); expect(ocupados('q_2026-03-04')).toEqual([540])
    expect(m.ler<Agendamento>('agendamentos', id)).toMatchObject({ profissional: 'Rui', data: '2026-03-04', inicio: 540, fim: 600 })
  })
  it('cancela, protege contas alheias e respeita o prazo', async () => {
    const { id } = await m.agir(ana, 'agenda.agendar', pedido)
    await expect(m.agir(bia, 'agenda.cancelar', { id })).rejects.toThrow('outra conta')
    m.agora = new Date('2026-03-03T10:30:00Z'); await expect(m.agir(ana, 'agenda.cancelar', { id })).rejects.toThrow('4 h antes')
    await m.agir(admin, 'agenda.cancelar', { id }); expect(ocupados('p_2026-03-03')).toEqual([]); await expect(m.agir(admin, 'agenda.cancelar', { id })).rejects.toThrow('confirmados')
  })
  it('bloqueio de agenda impede e depois libera', async () => {
    const b = { profissionalId: 'p', data: '2026-03-03', inicio: 540, fim: 720, motivo: 'Curso' }
    await expect(m.agir(ana, 'agenda.bloquear', b)).rejects.toThrow('administrador')
    const { id } = await m.agir(admin, 'agenda.bloquear', b); await expect(m.agir(ana, 'agenda.agendar', pedido)).rejects.toThrow('indisponível')
    await m.agir(admin, 'agenda.desbloquear', { id }); await m.agir(ana, 'agenda.agendar', pedido); await expect(m.agir(admin, 'agenda.bloquear', b)).rejects.toThrow('Remarque')
  })
})
