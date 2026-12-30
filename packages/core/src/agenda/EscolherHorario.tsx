import { useEffect, useMemo, useRef, useState } from 'react'
import {
  agoraLocal, ajustesPadrao, diaExtenso, diaSemana, hora, horariosLivres, proximosDias, type AjustesAgenda, type Doc, type Ocupacao, type Profissional, type Servico,
} from '@pf/dominio'
import { useApp, useColecao } from '../contexto'
import { Carregando, Vazio } from '../ui/basicos'

export function useAgenda() {
  const { config } = useApp()
  const servicos = useColecao<Servico>('servicos')
  const profissionais = useColecao<Profissional>('profissionais')
  const ajustes = useColecao<AjustesAgenda & Doc>('ajustes')
  const [agora, setAgora] = useState(() => agoraLocal(new Date(), config.fuso))
  useEffect(() => { const t = setInterval(() => setAgora(agoraLocal(new Date(), config.fuso)), 30_000); return () => clearInterval(t) }, [config.fuso])
  const nome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, 'pt-BR')
  return {
    servicos: [...servicos.itens].sort(nome), profissionais: [...profissionais.itens].sort(nome), agora,
    ajustes: { ...ajustesPadrao, ...ajustes.itens.find((a) => a.id === 'agenda') } as AjustesAgenda,
    carregando: servicos.carregando || profissionais.carregando || ajustes.carregando, erro: servicos.erro ?? profissionais.erro,
  }
}
export interface Vaga { profissionalId: string; data: string; inicio: number }
const semana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** Dias e horários livres. Sem profissional definido, mostra a união e escolhe quem estiver livre. */
export function EscolherHorario({ servico, profissionalId, valor, aoEscolher, ignorar, equipe }: {
  servico: Pick<Servico, 'id' | 'duracao'>; profissionalId?: string; valor: Vaga | null; aoEscolher: (v: Vaga | null) => void; ignorar?: string; equipe?: boolean
}) {
  const { profissionais, ajustes, agora, carregando } = useAgenda()
  const candidatos = useMemo(() => profissionais.filter((p) => p.ativo && p.servicos.includes(servico.id) && (!profissionalId || p.id === profissionalId)), [profissionais, servico.id, profissionalId])
  const abre = (d: string) => candidatos.some((p) => p.jornada[diaSemana(d)]?.periodos.length)
  const dias = proximosDias(agora.data, ajustes.diasAbertos)
  const [escolhido, setDia] = useState<string | null>(valor?.data ?? null)
  const temVaga = (d: string) => candidatos.some((p) => horariosLivres({ servico, profissional: p, data: d, ocupados: [], agora, ajustes, semAntecedencia: equipe }).length)
  const dia = escolhido ?? dias.find(temVaga) ?? agora.data
  const ocupacao = useColecao<Ocupacao>('ocupacao', [['data', '==', dia]])
  const faixa = useRef<HTMLDivElement>(null)
  useEffect(() => { faixa.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [carregando])
  if (carregando) return <Carregando />
  if (!candidatos.length) return <Vazio titulo="Ninguém da equipe faz este serviço no momento." />
  const vagas = new Map<number, string>()
  for (const p of candidatos) {
    const ocupados = ocupacao.itens.find((o) => o.profissionalId === p.id)?.itens ?? []
    for (const h of horariosLivres({ servico, profissional: p, data: dia, ocupados, agora, ajustes, ignorar, semAntecedencia: equipe })) if (!vagas.has(h)) vagas.set(h, p.id)
  }
  const horas = [...vagas.keys()].sort((a, b) => a - b)
  return (
    <div className="horario">
      <div className="dias rolar" ref={faixa} role="group" aria-label="Dia" tabIndex={0}>
        {dias.map((d) => (
          <button key={d} type="button" aria-pressed={d === dia} aria-label={diaExtenso(d)} disabled={!abre(d)} onClick={() => { setDia(d); aoEscolher(null) }}>
            <span>{semana[diaSemana(d)]}</span><b>{Number(d.slice(8))}</b></button>
        ))}
      </div>
      <p className="dia-atual">{diaExtenso(dia)}</p>
      {ocupacao.carregando ? <Carregando /> : !horas.length ? <Vazio titulo="Sem horários livres neste dia.">Tente outro dia{profissionalId ? ' ou outra pessoa da equipe' : ''}.</Vazio> : (
        <div className="horas" role="group" aria-label="Horário">
          {horas.map((h) => <button key={h} type="button" aria-pressed={valor?.data === dia && valor.inicio === h} onClick={() => aoEscolher({ profissionalId: vagas.get(h)!, data: dia, inicio: h })}>{hora(h)}</button>)}
        </div>
      )}
    </div>
  )
}
