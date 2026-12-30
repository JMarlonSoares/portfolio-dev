import { diaSemana, semAcento, somarDias } from './base'
import type { Servico } from './agenda'

export const intencoes = ['agendar', 'precos', 'endereco', 'meus_horarios', 'humano', 'saudacao', 'confirmar', 'negar', 'outro'] as const
/** O que a IA (real ou simulada) devolve. Ela só interpreta: quem confere vaga e grava é o sistema. */
export interface Interpretacao {
  intencao: (typeof intencoes)[number]
  servicoId: string | null
  data: string | null
  minutos: number | null
  periodo: 'manha' | 'tarde' | null
  /** Resposta livre, usada só quando a intenção é "outro". */
  resposta: string | null
}

const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
function acharData(t: string, hoje: string): string | null {
  if (/depois de amanha/.test(t)) return somarDias(hoje, 2)
  if (/\bamanha\b/.test(t)) return somarDias(hoje, 1)
  if (/\bhoje\b/.test(t)) return hoje
  const dm = t.match(/\b(\d{1,2})\/(\d{1,2})\b/)
  const d = dm ?? t.match(/\bdia (\d{1,2})\b/)
  if (d) {
    const dia = Number(d[1])
    for (let i = 0; i < 366; i++) {
      const x = somarDias(hoje, i)
      if (Number(x.slice(8)) === dia && (!dm || Number(x.slice(5, 7)) === Number(dm[2]))) return x
    }
    return null
  }
  const s = dias.findIndex((n) => new RegExp(`\\b${n}\\b`).test(t))
  return s < 0 ? null : somarDias(hoje, (s - diaSemana(hoje) + 7) % 7 || 7)
}
function acharHora(t: string): number | null {
  const m = t.match(/\b(\d{1,2})(?::|h)(\d{2})\b/) ?? t.match(/\b(\d{1,2}) ?(?:h|hs|horas?)\b/) ?? t.match(/\bas (\d{1,2})\b/)
  if (!m) return /meio[- ]dia/.test(t) ? 720 : null
  let h = Number(m[1])
  if (h < 7 && !/manha|madrugada/.test(t.replace(/amanha/g, ''))) h += 12
  return h > 23 ? null : h * 60 + Number(m[2] ?? 0)
}

/** Intérprete por palavras-chave. Faz o papel da IA quando não há chave configurada. */
export function interpretarSimulado(texto: string, c: { servicos: Pick<Servico, 'id' | 'nome'>[]; hoje: string }): Interpretacao {
  const t = ` ${semAcento(texto).replace(/[!?.,;]/g, ' ')} `
  const pontos = c.servicos.map((s) => ({ id: s.id, n: semAcento(s.nome).split(/\s+/).filter((p) => p.length > 3 && new RegExp(`\\b${p.slice(0, Math.max(4, p.length - 1))}`).test(t)).length }))
  const servicoId = pontos.sort((a, b) => b.n - a.n)[0]
  const data = acharData(t, c.hoje)
  const minutos = acharHora(t)
  const semAmanha = t.replace(/amanha/g, '')
  const periodo = /\bmanha\b/.test(semAmanha) ? 'manha' : /\btarde\b/.test(t) ? 'tarde' : null
  const r = { servicoId: servicoId?.n ? servicoId.id : null, data, minutos, periodo, resposta: null } as const
  const e = (x: RegExp) => x.test(t)
  if (e(/atendente|humano|\bpessoa\b|alguem|reclama|gerente/)) return { ...r, intencao: 'humano' }
  if (e(/^ (sim|isso|pode|confirmo|confirmar|confirma|ok|fechado|perfeito|certo|claro)\b/) && !e(/preco|quanto/)) return { ...r, intencao: 'confirmar' }
  if (e(/^ (nao|cancela|deixa|outro|outra|mudar|trocar)\b/)) return { ...r, intencao: 'negar' }
  if (e(/meus? (horario|agendamento)|que horas (e|esta) (o )?meu|ja marquei/)) return { ...r, intencao: 'meus_horarios' }
  if (e(/preco|valor|quanto|custa|servicos|tabela/) && !data && minutos === null) return { ...r, intencao: 'precos' }
  if (e(/endereco|onde|fica|localiza|que horas (abre|fecha)|horario de|abre|fecha|funciona/)) return { ...r, intencao: 'endereco' }
  if (r.servicoId || data || minutos !== null || periodo || e(/agendar|marcar|horario|vaga|agenda/)) return { ...r, intencao: 'agendar' }
  if (e(/^ (oi|ola|bom dia|boa tarde|boa noite|opa|e ai)\b/)) return { ...r, intencao: 'saudacao' }
  return { ...r, intencao: 'outro' }
}
