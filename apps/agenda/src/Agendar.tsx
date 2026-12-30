import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { diaExtenso, hora, reais } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, EscolherHorario, Icone, Marca, useAgenda, useApp, useTarefa, type Vaga } from '@pf/core'
import { config } from '../cliente.config'

const t = config.textos
/** O pedido sobrevive ao login: fica nesta aba até ser confirmado. */
const guardado = 'agenda:pedido'
interface Pedido { servicoId: string; profissionalId: string; vaga: Vaga | null; nome: string; telefone: string; observacao: string }
const vazio: Pedido = { servicoId: '', profissionalId: '', vaga: null, nome: '', telefone: '', observacao: '' }
const recuperar = (): Pedido => { try { return { ...vazio, ...JSON.parse(sessionStorage.getItem(guardado) ?? '{}') as Partial<Pedido> } } catch { return vazio } }

export function Topo() {
  const { sessao } = useApp()
  return (
    <header className="topo"><div className="miolo"><Link to="/" aria-label={`${config.nome}, início`}><Marca /></Link>
      <nav aria-label="Principal">{sessao?.papel === 'admin' ? <Link to="/painel">Painel</Link> : <Link to="/conta">Meus horários</Link>}{!sessao && <Link to="/entrar">Entrar</Link>}</nav></div></header>
  )
}
const Fios = () => (
  <svg className="fios" viewBox="0 0 600 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="600" height="700" fill="#8a1f45" /><circle cx="395" cy="215" r="170" fill="#ffb8a3" />
    <path d="M-20 720C40 500 210 470 250 330S300 60 470 70c150 10 190 150 170 290S560 560 640 720z" fill="#5a1530" />
    {[['#a8623a', 0], ['#c98350', 46], ['#8a4a2a', 92], ['#e0a878', 138], ['#a8623a', 184]].map(([c, d]) => (
      <path key={d} d={`M${-60 + Number(d)} 720C${30 + Number(d)} 560 ${150 + Number(d)} 480 ${190 + Number(d)} 350S${240 + Number(d)} 130 ${400 + Number(d) * 0.4} ${96 + Number(d) * 0.5}`} fill="none" stroke={String(c)} strokeWidth="44" strokeLinecap="round" />
    ))}
    <g transform="translate(330 420) rotate(-18)"><rect width="230" height="46" rx="12" fill="#fff3ee" /><rect y="30" width="230" height="16" rx="8" fill="#e9c9bf" />
      {Array.from({ length: 17 }, (_, i) => <rect key={i} x={12 + i * 12.6} y="42" width="6" height="78" rx="3" fill={i % 2 ? '#fff3ee' : '#f4dcd4'} />)}</g>
  </svg>
)

export function Agendar() {
  const { backend, sessao } = useApp()
  const { servicos, profissionais, carregando, erro } = useAgenda()
  const { ocupado, rodar } = useTarefa()
  const ir = useNavigate()
  const [p, setP] = useState(recuperar)
  const mudar = (n: Partial<Pedido>) => { const novo = { ...p, ...n }; setP(novo); try { sessionStorage.setItem(guardado, JSON.stringify(novo)) } catch { /* só não sobrevive ao login */ } }
  const servico = servicos.find((s) => s.id === p.servicoId && s.ativo)
  const quem = profissionais.filter((x) => x.ativo && servico && x.servicos.includes(servico.id))
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!sessao) { void ir('/entrar', { state: { de: '/' } }); return }
    void rodar(async () => {
      const { id } = await backend.executar('agenda.agendar', { servicoId: servico!.id, ...p.vaga!, nome: p.nome || sessao.nome, telefone: p.telefone, observacao: p.observacao })
      sessionStorage.removeItem(guardado)
      await ir('/conta', { state: { novo: id } })
    }, t.confirmado).then(() => undefined)
  }
  return (
    <><Topo />
      <main className="agendar">
        <section className="chamada"><Fios /><div><h1>{t.chamada}</h1><p>{config.descricao}</p><p className="local">{config.contatos.endereco}<br />{config.contatos.horario}</p></div></section>
        <section className="passos" aria-label="Agendar">
          {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : <>
            <h2>{t.servico}</h2>
            <div className="lista-servicos" role="group" aria-label="Serviço">{servicos.filter((s) => s.ativo && (!servico || s.id === servico.id)).map((s) => (
              <button key={s.id} type="button" aria-pressed={s.id === p.servicoId} onClick={() => mudar({ servicoId: servico ? '' : s.id, profissionalId: '', vaga: null })}>
                <span><b>{s.nome}</b><small>{s.descricao}</small></span><span className="valor"><b>{reais(s.preco)}</b><small>{servico ? 'Trocar' : `${s.duracao} min`}</small></span></button>))}</div>
            {servico && config.modulos.escolherProfissional && <><h2>{t.profissional}</h2>
              <div className="quem" role="group" aria-label="Profissional">{[{ id: '', nome: 'Tanto faz', funcao: 'Mais horários' }, ...quem].map((x) => (
                <button key={x.id} type="button" aria-pressed={p.profissionalId === x.id} onClick={() => mudar({ profissionalId: x.id, vaga: null })}><b>{x.nome}</b><small>{x.funcao}</small></button>))}</div></>}
            {servico && <><h2>{t.horario}</h2>
              <EscolherHorario key={servico.id + p.profissionalId} servico={servico} profissionalId={p.profissionalId || undefined} valor={p.vaga} aoEscolher={(vaga) => mudar({ vaga })} /></>}
            {servico && p.vaga && <form onSubmit={enviar}><h2>{t.dados}</h2>
              <p className="resumo"><Icone nome="agenda" /><span><b>{servico.nome}</b> com {profissionais.find((x) => x.id === p.vaga!.profissionalId)?.nome}<br />{diaExtenso(p.vaga.data)}, às {hora(p.vaga.inicio)}</span></p>
              <Campo rotulo="Nome" autoComplete="name" required minLength={2} value={p.nome || (sessao?.papel === 'cliente' ? sessao.nome : '')} onChange={(e) => mudar({ nome: e.target.value })} />
              <Campo rotulo="Telefone com DDD" type="tel" autoComplete="tel" required placeholder="(00) 90000-0000" value={p.telefone} onChange={(e) => mudar({ telefone: e.target.value })} />
              <AreaTexto rotulo="Observação (opcional)" rows={2} maxLength={300} value={p.observacao} onChange={(e) => mudar({ observacao: e.target.value })} />
              <Botao type="submit" ocupado={ocupado}>{sessao ? 'Confirmar horário' : 'Entrar e confirmar'}</Botao></form>}
          </>}
        </section>
      </main></>
  )
}
