import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { diaExtenso, hora, reais, type Agendamento } from '@pf/dominio'
import { Botao, Carregando, Confirmar, EscolherHorario, Etiqueta, Icone, Modal, Titulo, Vazio, useAgenda, useApp, useColecao, useTarefa, type Tom, type Vaga } from '@pf/core'
import { config } from '../cliente.config'
import { Topo } from './Agendar'

export const situacoes: Record<Agendamento['situacao'], [string, Tom]> = { confirmado: ['Confirmado', 'info'], concluido: ['Concluído', 'bom'], faltou: ['Não veio', 'ruim'], cancelado: ['Cancelado', 'neutro'] }
export const quando = (a: Agendamento) => `${diaExtenso(a.data)}, das ${hora(a.inicio)} às ${hora(a.fim)}`

export function Remarcar({ a, aoFechar }: { a: Agendamento; aoFechar: () => void }) {
  const { backend, sessao } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [vaga, setVaga] = useState<Vaga | null>(null)
  return (
    <Modal titulo="Remarcar" aoFechar={aoFechar} largo><div className="pilha">
      <p>{a.servico} com {a.profissional}. Hoje está em <strong>{quando(a)}</strong>.</p>
      <EscolherHorario servico={{ id: a.servicoId, duracao: a.fim - a.inicio }} profissionalId={a.profissionalId} valor={vaga} aoEscolher={setVaga} ignorar={a.id} equipe={sessao?.papel === 'admin'} />
      <div className="linha fim"><Botao variante="secundario" onClick={aoFechar}>Voltar</Botao>
        <Botao disabled={!vaga} ocupado={ocupado} onClick={async () => { if (await rodar(() => backend.executar('agenda.remarcar', { id: a.id, ...vaga! }), 'Horário remarcado.')) aoFechar() }}>
          {vaga ? `Mudar para ${hora(vaga.inicio)}` : 'Escolha um horário'}</Botao></div></div></Modal>
  )
}
export function Cancelar({ a, aoFechar }: { a: Agendamento; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  return <Confirmar titulo="Cancelar horário" acao="Cancelar horário" ocupado={ocupado} aoFechar={aoFechar}
    aoConfirmar={async () => { await rodar(() => backend.executar('agenda.cancelar', { id: a.id }), 'Horário cancelado.'); aoFechar() }}><p>{a.servico} de {a.cliente}, {quando(a)}. O horário volta a ficar livre.</p></Confirmar>
}

export function Conta() {
  const { backend, sessao } = useApp()
  const { ajustes, agora } = useAgenda()
  const { itens, carregando, erro } = useColecao<Agendamento>('agendamentos', [['clienteUid', '==', sessao!.uid]])
  const novo = (useLocation().state as { novo?: string } | null)?.novo
  const [mudar, setMudar] = useState<[Agendamento, 'remarcar' | 'cancelar'] | null>(null)
  const ordem = [...itens].sort((a, b) => (a.data + hora(a.inicio)).localeCompare(b.data + hora(b.inicio)))
  const ativo = (a: Agendamento) => a.situacao === 'confirmado' && (a.data > agora.data || (a.data === agora.data && a.fim > agora.minutos))
  const proximos = ordem.filter(ativo)
  const antigos = ordem.filter((a) => !ativo(a)).reverse()
  return (
    <><Topo /><main className="miolo pilha conta">
      <Titulo texto={`Remarque ou cancele até ${ajustes.limiteCancelar} h antes.`} acoes={<><Link className="botao primario" to="/">Novo horário</Link>
        <Botao variante="discreto" icone="sair" onClick={() => backend.auth.sair()}>Sair</Botao></>}>Meus horários</Titulo>
      {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <>
        {!proximos.length && <Vazio titulo="Você não tem horários marcados."><Link to="/">Agendar agora</Link></Vazio>}
        {proximos.map((a) => <article key={a.id} className={a.id === novo ? 'ticket novo' : 'ticket'}>
          <div className="data"><b>{Number(a.data.slice(8))}</b><span>{new Date(`${a.data}T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', '')}</span></div>
          <div><h2>{a.servico}</h2><p>{quando(a)}</p><p className="suave">Com {a.profissional}, {reais(a.preco)}. {config.contatos.endereco}</p></div>
          <div className="linha"><Botao variante="secundario" onClick={() => setMudar([a, 'remarcar'])}>Remarcar</Botao><Botao variante="discreto" onClick={() => setMudar([a, 'cancelar'])}>Cancelar</Botao></div></article>)}
        {antigos.length > 0 && <section className="antigos"><h2>Anteriores</h2><ul>{antigos.map((a) => <li key={a.id}><Icone nome="agenda" /><span>{a.servico} com {a.profissional}<br /><small>{quando(a)}</small></span><Etiqueta tom={situacoes[a.situacao][1]}>{situacoes[a.situacao][0]}</Etiqueta></li>)}</ul></section>}
      </>}
      {mudar?.[1] === 'remarcar' && <Remarcar a={mudar[0]} aoFechar={() => setMudar(null)} />}{mudar?.[1] === 'cancelar' && <Cancelar a={mudar[0]} aoFechar={() => setMudar(null)} />}
    </main></>
  )
}
