import { metros, type Comprovante, type Entrega, type Entregador, type Posicao, type SituacaoEntrega } from '@pf/dominio'
import type { Semente } from '@pf/core'
import { naGrade } from './cidade'

const entregadores: Entregador[] = [
  { id: 'teo', nome: 'Téo Exemplo', telefone: '(00) 90000-0201', veiculo: 'Moto amarela', uid: 'demo-entregador', ativo: true },
  { id: 'iara', nome: 'Iara Exemplo', telefone: '(00) 90000-0202', veiculo: 'Bicicleta cargueira', uid: 'ficticio-iara', ativo: true },
  { id: 'caio', nome: 'Caio Exemplo', telefone: '(00) 90000-0203', veiculo: 'Furgão', uid: '', ativo: true },
]
type Linha = [cliente: string, endereco: string, u: number, v: number, situacao: SituacaoEntrega, quem: string]
const linhas: Linha[] = [
  ['Alba Exemplo', 'Rua das Garças, 120', -1000, 330, 'entregue', 'iara'], ['Breno Exemplo', 'Rua do Sabiá, 45', -750, -70, 'em_rota', 'iara'], ['Célia Exemplo', 'Rua das Garças, 610', -1000, -430, 'em_rota', 'iara'], ['Davi Exemplo', 'Av. dos Ipês, 900', -500, -690, 'em_rota', 'iara'],
  ['Elza Exemplo', 'Rua do Canário, 77', 1000, 290, 'pendente', 'teo'], ['Fausto Exemplo', 'Rua da Saíra, 310', -250, -330, 'pendente', 'teo'], ['Gil Exemplo', 'Rua da Andorinha, 15', 750, -490, 'pendente', 'teo'], ['Hugo Exemplo', 'Rua da Coruja, 402', 250, 150, 'pendente', 'teo'], ['Inês Exemplo', 'Av. do Mercado, 1200', 500, -130, 'pendente', 'teo'],
  ['Jonas Exemplo', 'Rua do Sabiá, 800', -750, 730, 'pendente', ''], ['Kátia Exemplo', 'Rua da Coruja, 90', 250, 850, 'pendente', ''], ['Lino Exemplo', 'Av. do Mercado, 33', 500, 680, 'ocorrencia', 'caio'],
]
const assinatura = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
export const codigoDemo = 'DEMO222222'
export const semente: Semente = {
  versao: 1,
  contas: [
    { uid: 'demo-admin', papel: 'admin', nome: 'Central de entregas', email: 'central@bemtevi.example', rotulo: 'Entrar como administrador' },
    { uid: 'demo-entregador', papel: 'entregador', nome: 'Téo Exemplo', email: 'teo@bemtevi.example', rotulo: 'Entrar como entregador' },
  ],
  criar: (agora) => {
    const em = (min: number) => new Date(agora.getTime() - min * 60_000).toISOString()
    const ordem: Record<string, number> = {}
    const entregas = linhas.map(([cliente, endereco, u, v, situacao, quem], i): Entrega => {
      const e = entregadores.find((x) => x.id === quem); const historico: Entrega['historico'] = [{ situacao: 'pendente', em: em(180) }]
      if (situacao !== 'pendente') historico.push({ situacao: 'em_rota', em: em(50) }); if (situacao === 'entregue' || situacao === 'ocorrencia') historico.push({ situacao, em: em(12) })
      return { id: `ent${i + 1}`, numero: 1001 + i, codigo: `DEMO${String(i + 1).repeat(6).slice(0, 6)}`, cliente, telefone: `(00) 90000-03${String(i).padStart(2, '0')}`, endereco, ...naGrade(u, v), observacao: i === 5 ? 'Deixar na portaria.' : '', situacao, entregadorId: quem, entregadorUid: e?.uid ?? '', entregador: e?.nome ?? '', ordem: quem ? (ordem[quem] = (ordem[quem] ?? 0) + 1) : 0, motivo: situacao === 'ocorrencia' ? 'Ninguém para receber.' : '', historico, criadoEm: em(180), temComprovante: situacao === 'entregue' }
    })
    const posicoes: Posicao[] = [{ id: 'iara', ...naGrade(-1000, 60), precisao: 8, em: em(1), simulado: true, uid: 'ficticio-iara' }]
    const comprovantes: Comprovante[] = [{ id: 'ent1', entregaId: 'ent1', nome: 'Alba Exemplo', assinatura, foto: '', em: em(12), entregadorUid: 'ficticio-iara' }]
    return { entregadores, entregas, posicoes, comprovantes, contadores: [{ id: 'entregas', valor: 1000 + entregas.length } as never] }
  },
}
export const quilometros = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`)
export { metros }
