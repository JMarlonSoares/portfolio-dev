import {
  agoraLocal, ajustesPadrao, horariosLivres, idOcupacao, somarDias, type Agendamento, type Doc, type Ocupacao, type Profissional, type Servico,
} from '@pf/dominio'

const pessoas = ['Alice Exemplo', 'Bruno Exemplo', 'Clara Exemplo', 'Davi Exemplo', 'Elisa Exemplo', 'Fábio Exemplo', 'Gabi Exemplo', 'Hugo Exemplo']
/** Preenche a agenda em volta de hoje, sem conflitos e sempre igual para o mesmo dia. */
export function semearAgenda(agora: Date, fuso: string, servicos: Servico[], profissionais: Profissional[], clienteUid?: { uid: string; nome: string; telefone: string }) {
  const hoje = agoraLocal(agora, fuso)
  const agendamentos: Agendamento[] = []
  const ocupacao: Ocupacao[] = []
  let n = 0
  const marcar = (p: Profissional, s: Servico, data: string, inicio: number, itens: Ocupacao['itens'], dono?: typeof clienteUid) => {
    n += 1
    const nome = dono?.nome ?? pessoas[n % pessoas.length]!
    const passado = data < hoje.data || (data === hoje.data && inicio + s.duracao <= hoje.minutos)
    const a: Agendamento = {
      id: `a${n}`, servicoId: s.id, servico: s.nome, profissionalId: p.id, profissional: p.nome, data, inicio, fim: inicio + s.duracao, preco: s.preco,
      clienteUid: dono?.uid ?? '', cliente: nome, telefone: dono?.telefone ?? `(00) 90000-00${String(n % 100).padStart(2, '0')}`, observacao: '',
      situacao: passado ? (n % 9 === 0 ? 'faltou' : 'concluido') : 'confirmado', origem: n % 3 ? 'site' : 'painel', criadoEm: new Date(agora.getTime() - 86400000 * 3).toISOString(),
    }
    agendamentos.push(a)
    itens.push({ ref: a.id, inicio: a.inicio, fim: a.fim })
  }
  let doCliente = 0
  for (let d = -10; d <= 8; d++) {
    const data = somarDias(hoje.data, d)
    for (const [k, p] of profissionais.entries()) {
      const itens: Ocupacao['itens'] = []
      const quantos = d < 0 ? 3 : 3 - Math.floor(d / 4)
      for (let i = 0; i < quantos; i++) {
        const s = servicos.find((x) => x.id === p.servicos[(d + 10 + i + k) % p.servicos.length])!
        const livres = horariosLivres({ servico: s, profissional: p, data, ocupados: itens, agora: { data, minutos: 0 }, ajustes: { ...ajustesPadrao, antecedencia: 0 } })
        const h = livres[Math.floor((livres.length * ((i * 5 + k * 3 + d + 20) % 11)) / 11)]
        if (h === undefined) continue
        const dono = clienteUid && k === 0 && i === 0 && ((d === -7 && doCliente === 0) || (d >= 2 && doCliente < 2)) ? clienteUid : undefined
        if (dono) doCliente += d < 0 ? 1 : 2
        marcar(p, s, data, h, itens, dono)
      }
      if (itens.length) ocupacao.push({ id: idOcupacao(p.id, data), profissionalId: p.id, data, itens: itens.sort((a, b) => a.inicio - b.inicio) })
    }
  }
  const ajustes = [{ id: 'agenda', ...ajustesPadrao } as Doc]
  return { servicos, profissionais, agendamentos, ocupacao, ajustes, bloqueios: [] as Doc[] }
}
export const expediente = (dias: number[], periodos: [number, number][] = [[540, 720], [780, 1140]]) =>
  Array.from({ length: 7 }, (_, d) => ({ periodos: dias.includes(d) ? periodos.map(([inicio, fim]) => ({ inicio, fim })) : [] }))
