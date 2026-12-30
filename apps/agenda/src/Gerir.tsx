import { useState, type FormEvent } from 'react'
import { cruza, dataBR, diaExtenso, diaSemana, hora, reais, semAcento, somarDias, type Agendamento, type Bloqueio } from '@pf/dominio'
import {
  Botao, Campo, Carregando, Cartao, Confirmar, EscolherHorario, Etiqueta, Exportar, Indicador, Modal, Selecao, Tabela, Titulo, Vazio, useAgenda, useApp, useColecao, useTarefa, type Vaga,
} from '@pf/core'
import { config } from '../cliente.config'
import { Cancelar, Remarcar, quando, situacoes } from './Conta'

export function NovoAgendamento({ aoFechar }: { aoFechar: () => void }) {
  const { backend } = useApp()
  const { servicos, profissionais } = useAgenda()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ servicoId: '', profissionalId: '', nome: '', telefone: '', observacao: '' })
  const [vaga, setVaga] = useState<Vaga | null>(null)
  const servico = servicos.find((s) => s.id === d.servicoId)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!vaga) return
    if (await rodar(() => backend.executar('agenda.agendar', { servicoId: d.servicoId, ...vaga, nome: d.nome, telefone: d.telefone, observacao: d.observacao }), 'Agendamento criado.')) aoFechar()
  }
  return (
    <Modal titulo="Novo agendamento" aoFechar={aoFechar} largo><form onSubmit={enviar}>
      <div className="grade"><Campo rotulo="Cliente" required value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} /><Campo rotulo="Telefone" type="tel" required value={d.telefone} onChange={(e) => setD({ ...d, telefone: e.target.value })} />
        <Selecao rotulo="Serviço" required vazio="Escolha" opcoes={servicos.filter((s) => s.ativo).map((s) => [s.id, `${s.nome} (${s.duracao} min)`] as const)} value={d.servicoId} onChange={(e) => { setVaga(null); setD({ ...d, servicoId: e.target.value, profissionalId: '' }) }} />
        <Selecao rotulo="Profissional" vazio="Quem estiver livre" opcoes={profissionais.filter((p) => p.ativo && p.servicos.includes(d.servicoId)).map((p) => [p.id, p.nome] as const)} value={d.profissionalId} onChange={(e) => { setVaga(null); setD({ ...d, profissionalId: e.target.value }) }} /></div>
      {servico && <EscolherHorario key={servico.id + d.profissionalId} servico={servico} profissionalId={d.profissionalId || undefined} valor={vaga} aoEscolher={setVaga} equipe />}
      <Botao type="submit" disabled={!vaga} ocupado={ocupado}>{vaga ? `Agendar às ${hora(vaga.inicio)}` : 'Escolha serviço e horário'}</Botao></form></Modal>
  )
}
function Bloquear({ data, aoFechar }: { data: string; aoFechar: () => void }) {
  const { backend } = useApp()
  const { profissionais } = useAgenda()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ profissionalId: '', data, inicio: '12:00', fim: '13:00', motivo: '' })
  const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
  return (
    <Modal titulo="Bloquear horário" aoFechar={aoFechar}><form onSubmit={async (e) => { e.preventDefault(); if (await rodar(() => backend.executar('agenda.bloquear', { ...d, inicio: min(d.inicio), fim: min(d.fim) }), 'Horário bloqueado.')) aoFechar() }}>
      <Selecao rotulo="Profissional" required vazio="Escolha" opcoes={profissionais.map((p) => [p.id, p.nome] as const)} value={d.profissionalId} onChange={(e) => setD({ ...d, profissionalId: e.target.value })} />
      <Campo rotulo="Data" type="date" required value={d.data} onChange={(e) => setD({ ...d, data: e.target.value })} />
      <div className="grade" style={{ '--min': '8rem' } as React.CSSProperties}><Campo rotulo="Das" type="time" required value={d.inicio} onChange={(e) => setD({ ...d, inicio: e.target.value })} /><Campo rotulo="Até" type="time" required value={d.fim} onChange={(e) => setD({ ...d, fim: e.target.value })} /></div>
      <Campo rotulo="Motivo (opcional, só a equipe vê)" maxLength={120} value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} />
      <Botao type="submit" ocupado={ocupado}>Bloquear</Botao></form></Modal>
  )
}
function Detalhe({ a, aoFechar }: { a: Agendamento; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [passo, setPasso] = useState<'ver' | 'remarcar' | 'cancelar'>('ver')
  if (passo === 'remarcar') return <Remarcar a={a} aoFechar={aoFechar} />
  if (passo === 'cancelar') return <Cancelar a={a} aoFechar={aoFechar} />
  const marcar = async (situacao: 'concluido' | 'faltou' | 'confirmado') => { await rodar(() => backend.executar('agenda.concluir', { id: a.id, situacao }), 'Situação atualizada.'); aoFechar() }
  return (
    <Modal titulo={a.cliente} aoFechar={aoFechar}><div className="pilha">
      <div><Etiqueta tom={situacoes[a.situacao][1]}>{situacoes[a.situacao][0]}</Etiqueta></div>
      <p><strong>{a.servico}</strong> com {a.profissional}<br />{quando(a)}<br />{reais(a.preco)}</p><p>{a.telefone}{a.observacao && <><br />{a.observacao}</>}</p>
      <div className="linha">{a.situacao === 'confirmado' ? <><Botao ocupado={ocupado} onClick={() => marcar('concluido')}>Concluir</Botao><Botao variante="secundario" ocupado={ocupado} onClick={() => marcar('faltou')}>Não veio</Botao>
        <Botao variante="secundario" onClick={() => setPasso('remarcar')}>Remarcar</Botao><Botao variante="discreto" onClick={() => setPasso('cancelar')}>Cancelar</Botao></>
        : a.situacao !== 'cancelado' && <Botao variante="secundario" ocupado={ocupado} onClick={() => marcar('confirmado')}>Voltar para confirmado</Botao>}</div></div></Modal>
  )
}

export function Dia() {
  const { backend } = useApp()
  const { profissionais, agora, carregando } = useAgenda()
  const [escolhido, setData] = useState<string | null>(null)
  const data = escolhido ?? agora.data
  const lista = useColecao<Agendamento>('agendamentos', [['data', '==', data]])
  const bloqueios = useColecao<Bloqueio>('bloqueios', [['data', '==', data]])
  const [abrir, setAbrir] = useState<'novo' | 'bloquear' | null>(null)
  const [ver, setVer] = useState<Agendamento | null>(null)
  const [livrar, setLivrar] = useState<Bloqueio | null>(null)
  const { ocupado, rodar } = useTarefa()
  const ags = lista.itens.filter((a) => a.situacao !== 'cancelado')
  const colunas = profissionais.filter((p) => p.ativo || ags.some((a) => a.profissionalId === p.id))
    .sort((a, b) => Number(!a.jornada[diaSemana(data)]?.periodos.length) - Number(!b.jornada[diaSemana(data)]?.periodos.length))
  const periodos = [...colunas.flatMap((p) => p.jornada[diaSemana(data)]?.periodos ?? []), ...ags, ...bloqueios.itens]
  const ini = Math.floor(Math.min(...periodos.map((p) => p.inicio), 1440) / 60) * 60
  const fim = Math.ceil(Math.max(...periodos.map((p) => p.fim), 0) / 60) * 60
  const lugar = (x: { inicio: number; fim: number }) => ({ top: `calc(${(x.inicio - ini) / 60} * var(--h))`, height: `calc(${(x.fim - x.inicio) / 60} * var(--h) - 3px)` })
  return (
    <>
      <Titulo acoes={<><Botao variante="secundario" onClick={() => setAbrir('bloquear')}>Bloquear horário</Botao><Botao icone="mais" onClick={() => setAbrir('novo')}>Novo agendamento</Botao></>}>{diaExtenso(data).replace(/^./, (c) => c.toUpperCase())}</Titulo>
      <div className="linha navegar"><Botao variante="secundario" onClick={() => setData(somarDias(data, -1))} aria-label="Dia anterior">←</Botao><Botao variante="secundario" onClick={() => setData(null)}>Hoje</Botao>
        <Botao variante="secundario" onClick={() => setData(somarDias(data, 1))} aria-label="Próximo dia">→</Botao><input type="date" aria-label="Ir para a data" value={data} onChange={(e) => e.target.value && setData(e.target.value)} /></div>
      <div className="grade" style={{ '--min': '9rem' } as React.CSSProperties}><Indicador rotulo="Agendamentos" valor={ags.length} /><Indicador rotulo="Previsto no dia" valor={reais(ags.filter((a) => a.situacao !== 'faltou').reduce((s, a) => s + a.preco, 0))} />
        <Indicador rotulo="Concluídos" valor={ags.filter((a) => a.situacao === 'concluido').length} /></div>
      {carregando || lista.carregando ? <Carregando /> : !periodos.length ? <Vazio titulo="Sem expediente neste dia." /> : (
        <div className="grade-dia rolar" tabIndex={0} role="region" aria-label="Agenda do dia por profissional"><div style={{ '--n': colunas.length, '--linhas': (fim - ini) / 60 } as React.CSSProperties}>
          <div className="horas-dia">{Array.from({ length: (fim - ini) / 60 }, (_, i) => <span key={i}>{hora(ini + i * 60)}</span>)}</div>
          {colunas.map((p) => <section key={p.id}><h2>{p.nome}</h2><div className="coluna">
            {(p.jornada[diaSemana(data)]?.periodos ?? []).map((x) => <i key={x.inicio} style={lugar(x)} />)}
            {ags.filter((a) => a.profissionalId === p.id).map((a) => <button key={a.id} type="button" className={`marcado ${a.situacao}${a.fim - a.inicio < 45 ? ' curto' : ''}`} style={lugar(a)} onClick={() => setVer(a)}><b>{hora(a.inicio)} {a.cliente}</b><span>{a.servico}</span></button>)}
            {bloqueios.itens.filter((b) => b.profissionalId === p.id).map((b) => <button key={b.id} type="button" className={`marcado bloqueio${b.fim - b.inicio < 45 ? ' curto' : ''}`} style={lugar(b)} onClick={() => setLivrar(b)}><b>{hora(b.inicio)} Bloqueado</b><span>{b.motivo}</span></button>)}
            {data === agora.data && cruza({ inicio: ini, fim }, { inicio: agora.minutos, fim: agora.minutos + 1 }) && <hr style={{ top: lugar({ inicio: agora.minutos, fim: agora.minutos }).top }} />}
          </div></section>)}
        </div></div>)}
      {abrir === 'novo' && <NovoAgendamento aoFechar={() => setAbrir(null)} />}{abrir === 'bloquear' && <Bloquear data={data < agora.data ? agora.data : data} aoFechar={() => setAbrir(null)} />}{ver && <Detalhe a={ver} aoFechar={() => setVer(null)} />}
      {livrar && <Confirmar titulo="Liberar horário" acao="Liberar" perigo={false} ocupado={ocupado} aoFechar={() => setLivrar(null)}
        aoConfirmar={async () => { await rodar(() => backend.executar('agenda.desbloquear', { id: livrar.id }), 'Horário liberado.'); setLivrar(null) }}><p>Das {hora(livrar.inicio)} às {hora(livrar.fim)}. {livrar.motivo}</p></Confirmar>}
    </>
  )
}

export function Lista() {
  const { profissionais, agora } = useAgenda()
  const { itens, carregando, erro } = useColecao<Agendamento>('agendamentos')
  const [f, setF] = useState({ de: '', ate: '', profissional: '', situacao: '', busca: '' })
  const [ver, setVer] = useState<Agendamento | null>(null)
  const de = f.de || somarDias(agora.data, -7); const ate = f.ate || somarDias(agora.data, 14); const b = semAcento(f.busca)
  const lista = itens.filter((a) => a.data >= de && a.data <= ate && (!f.profissional || a.profissionalId === f.profissional) && (!f.situacao || a.situacao === f.situacao) && semAcento(`${a.cliente} ${a.telefone} ${a.servico}`).includes(b))
    .sort((x, y) => (x.data + hora(x.inicio)).localeCompare(y.data + hora(y.inicio)))
  return (
    <>
      <Titulo texto={`${lista.length} no período`} acoes={config.modulos.exportacao && <Exportar itens={lista} nome="agendamentos" colunas={[
        { titulo: 'Data', valor: (a) => dataBR(a.data), largura: 12 }, { titulo: 'Início', valor: (a) => hora(a.inicio), largura: 8 }, { titulo: 'Fim', valor: (a) => hora(a.fim), largura: 8 }, { titulo: 'Cliente', valor: (a) => a.cliente, largura: 28 },
        { titulo: 'Telefone', valor: (a) => a.telefone }, { titulo: 'Serviço', valor: (a) => a.servico, largura: 24 }, { titulo: 'Profissional', valor: (a) => a.profissional }, { titulo: 'Valor (R$)', valor: (a) => a.preco / 100, largura: 12 },
        { titulo: 'Situação', valor: (a) => situacoes[a.situacao][0], largura: 14 }, { titulo: 'Observação', valor: (a) => a.observacao, largura: 40 }]} />}>Agendamentos</Titulo>
      <Cartao><div className="grade" style={{ '--min': '10rem' } as React.CSSProperties}>
        <Campo rotulo="De" type="date" value={de} onChange={(e) => setF({ ...f, de: e.target.value })} /><Campo rotulo="Até" type="date" value={ate} onChange={(e) => setF({ ...f, ate: e.target.value })} />
        <Selecao rotulo="Profissional" vazio="Todos" opcoes={profissionais.map((p) => [p.id, p.nome] as const)} value={f.profissional} onChange={(e) => setF({ ...f, profissional: e.target.value })} />
        <Selecao rotulo="Situação" vazio="Todas" opcoes={Object.entries(situacoes).map(([k, [r]]) => [k, r] as const)} value={f.situacao} onChange={(e) => setF({ ...f, situacao: e.target.value })} />
        <Campo rotulo="Buscar" type="search" value={f.busca} onChange={(e) => setF({ ...f, busca: e.target.value })} /></div>
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <Tabela rotulo="Agendamentos" itens={lista} vazio="Nenhum agendamento com esses filtros." colunas={[
          { titulo: 'Quando', celula: (a) => `${dataBR(a.data)} ${hora(a.inicio)}` }, { titulo: 'Cliente', celula: (a) => <strong>{a.cliente}</strong> }, { titulo: 'Serviço', celula: (a) => a.servico }, { titulo: 'Profissional', celula: (a) => a.profissional },
          { titulo: 'Valor', celula: (a) => reais(a.preco), direita: true }, { titulo: 'Situação', celula: (a) => <Etiqueta tom={situacoes[a.situacao][1]}>{situacoes[a.situacao][0]}</Etiqueta> }]}
          acoes={(a) => <Botao variante="discreto" onClick={() => setVer(a)}>Abrir</Botao>} />}</Cartao>
      {ver && <Detalhe a={ver} aoFechar={() => setVer(null)} />}
    </>
  )
}
