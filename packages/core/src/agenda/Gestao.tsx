import { useState, type FormEvent } from 'react'
import { centavos, hora, reais, type Profissional, type Servico } from '@pf/dominio'
import { useApp, useTarefa } from '../contexto'
import { AreaTexto, Botao, Campo, Carregando, Cartao, Etiqueta, Marcar, Modal, Tabela } from '../ui/basicos'
import { Titulo } from '../paginas/Painel'
import { useAgenda } from './EscolherHorario'

export function PaginaServicos() {
  const { servicos, carregando } = useAgenda()
  const [editar, setEditar] = useState<Servico | 'novo' | null>(null)
  return (
    <>
      <Titulo acoes={<Botao icone="mais" onClick={() => setEditar('novo')}>Novo serviço</Botao>}>Serviços</Titulo>
      <Cartao>{carregando ? <Carregando /> : <Tabela rotulo="Serviços" itens={servicos} vazio="Cadastre o primeiro serviço." colunas={[
        { titulo: 'Nome', celula: (s) => <strong>{s.nome}</strong> }, { titulo: 'Duração', celula: (s) => `${s.duracao} min` },
        { titulo: 'Preço', celula: (s) => reais(s.preco), direita: true }, { titulo: 'Situação', celula: (s) => <Etiqueta tom={s.ativo ? 'bom' : 'neutro'}>{s.ativo ? 'Ativo' : 'Inativo'}</Etiqueta> }]}
        acoes={(s) => <Botao variante="discreto" icone="editar" onClick={() => setEditar(s)}>Editar</Botao>} />}</Cartao>
      {editar && <FormServico servico={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} />}
    </>
  )
}
function FormServico({ servico, aoFechar }: { servico?: Servico; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: servico?.nome ?? '', descricao: servico?.descricao ?? '', duracao: String(servico?.duracao ?? 30), preco: servico ? (servico.preco / 100).toFixed(2).replace('.', ',') : '', ativo: servico?.ativo ?? true })
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const dados = { ...d, duracao: Number(d.duracao), preco: centavos(d.preco) ?? NaN }
    if (await rodar(async () => { await (servico ? backend.dados.atualizar('servicos', servico.id, dados) : backend.dados.criar('servicos', dados)); return true }, 'Serviço salvo.')) aoFechar()
  }
  return (
    <Modal titulo={servico ? 'Editar serviço' : 'Novo serviço'} aoFechar={aoFechar}><form onSubmit={enviar}>
      <Campo rotulo="Nome" required value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} />
      <AreaTexto rotulo="Descrição (opcional)" rows={2} value={d.descricao} onChange={(e) => setD({ ...d, descricao: e.target.value })} />
      <Campo rotulo="Duração em minutos" type="number" min={5} max={480} step={5} required value={d.duracao} onChange={(e) => setD({ ...d, duracao: e.target.value })} />
      <Campo rotulo="Preço em reais" inputMode="decimal" required placeholder="0,00" value={d.preco} onChange={(e) => setD({ ...d, preco: e.target.value })} />
      <Marcar rotulo="Disponível para agendamento" checked={d.ativo} onChange={(e) => setD({ ...d, ativo: e.target.checked })} />
      <Botao type="submit" ocupado={ocupado}>Salvar</Botao></form></Modal>
  )
}

const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export function PaginaProfissionais() {
  const { profissionais, servicos, carregando } = useAgenda()
  const [editar, setEditar] = useState<Profissional | 'novo' | null>(null)
  return (
    <>
      <Titulo acoes={<Botao icone="mais" onClick={() => setEditar('novo')}>Novo profissional</Botao>}>Profissionais</Titulo>
      <Cartao>{carregando ? <Carregando /> : <Tabela rotulo="Profissionais" itens={profissionais} vazio="Cadastre a primeira pessoa da equipe." colunas={[
        { titulo: 'Nome', celula: (p) => <strong>{p.nome}</strong> }, { titulo: 'Função', celula: (p) => p.funcao || '—' },
        { titulo: 'Serviços', celula: (p) => p.servicos.map((id) => servicos.find((s) => s.id === id)?.nome).filter(Boolean).join(', ') },
        { titulo: 'Situação', celula: (p) => <Etiqueta tom={p.ativo ? 'bom' : 'neutro'}>{p.ativo ? 'Ativo' : 'Inativo'}</Etiqueta> }]}
        acoes={(p) => <Botao variante="discreto" icone="editar" onClick={() => setEditar(p)}>Editar</Botao>} />}</Cartao>
      {editar && <FormProfissional profissional={editar === 'novo' ? undefined : editar} servicos={servicos} aoFechar={() => setEditar(null)} />}
    </>
  )
}
const paraMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
function FormProfissional({ profissional: p, servicos, aoFechar }: { profissional?: Profissional; servicos: Servico[]; aoFechar: () => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: p?.nome ?? '', funcao: p?.funcao ?? '', servicos: p?.servicos ?? [], ativo: p?.ativo ?? true, jornada: p?.jornada ?? Array.from({ length: 7 }, (_, i) => ({ periodos: i > 0 && i < 6 ? [{ inicio: 540, fim: 1080 }] : [] })) })
  const periodos = (dia: number, novos: { inicio: number; fim: number }[]) => setD({ ...d, jornada: d.jornada.map((j, i) => (i === dia ? { periodos: novos } : j)) })
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (await rodar(async () => { await (p ? backend.dados.atualizar('profissionais', p.id, d) : backend.dados.criar('profissionais', d)); return true }, 'Profissional salvo.')) aoFechar()
  }
  return (
    <Modal titulo={p ? 'Editar profissional' : 'Novo profissional'} aoFechar={aoFechar} largo><form onSubmit={enviar}>
      <div className="grade"><Campo rotulo="Nome" required value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} />
        <Campo rotulo="Função (opcional)" value={d.funcao} onChange={(e) => setD({ ...d, funcao: e.target.value })} /></div>
      <fieldset><legend>Serviços que realiza</legend><div className="grade" style={{ '--min': '11rem', gap: 0 } as React.CSSProperties}>{servicos.map((s) => <Marcar key={s.id} rotulo={s.nome} checked={d.servicos.includes(s.id)}
        onChange={(e) => setD({ ...d, servicos: e.target.checked ? [...d.servicos, s.id] : d.servicos.filter((x) => x !== s.id) })} />)}</div></fieldset>
      <fieldset><legend>Expediente</legend>{dias.map((nome, i) => { const ps = d.jornada[i]!.periodos; return (
        <div key={nome} className="expediente"><Marcar rotulo={nome} checked={ps.length > 0} onChange={(e) => periodos(i, e.target.checked ? [{ inicio: 540, fim: 1080 }] : [])} />
          <div>{ps.map((x, k) => <div key={k} className="linha">
            <input type="time" aria-label={`${nome}, início do período ${k + 1}`} required value={hora(x.inicio)} onChange={(e) => e.target.value && periodos(i, ps.map((y, j) => (j === k ? { ...y, inicio: paraMin(e.target.value) } : y)))} />
            <span>às</span><input type="time" aria-label={`${nome}, fim do período ${k + 1}`} required value={hora(x.fim)} onChange={(e) => e.target.value && periodos(i, ps.map((y, j) => (j === k ? { ...y, fim: paraMin(e.target.value) } : y)))} />
            {k > 0 && <Botao variante="discreto" onClick={() => periodos(i, ps.filter((_, j) => j !== k))}>Tirar</Botao>}</div>)}
            {ps.length === 1 && <Botao variante="discreto" onClick={() => periodos(i, [{ inicio: ps[0]!.inicio, fim: 720 }, { inicio: 780, fim: Math.max(840, ps[0]!.fim) }])}>Incluir intervalo</Botao>}</div></div>) })}</fieldset>
      <Marcar rotulo="Recebe agendamentos" checked={d.ativo} onChange={(e) => setD({ ...d, ativo: e.target.checked })} />
      <Botao type="submit" ocupado={ocupado}>Salvar</Botao></form></Modal>
  )
}

export function PaginaAjustesAgenda() {
  const { ajustes, carregando } = useAgenda()
  return <><Titulo texto="Valem para o site e para o painel.">Regras da agenda</Titulo>{carregando ? <Carregando /> : <FormAjustes key={JSON.stringify(ajustes)} inicial={ajustes} />}</>
}
function FormAjustes({ inicial }: { inicial: ReturnType<typeof useAgenda>['ajustes'] }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ intervalo: inicial.intervalo, antecedencia: inicial.antecedencia, limiteCancelar: inicial.limiteCancelar, diasAbertos: inicial.diasAbertos })
  const campo = (k: keyof typeof d, rotulo: string, dica: string) => <Campo rotulo={rotulo} dica={dica} type="number" min={0} required value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.valueAsNumber || 0 })} />
  return (
    <Cartao><form onSubmit={(e) => { e.preventDefault(); void rodar(() => backend.dados.atualizar('ajustes', 'agenda', d), 'Regras salvas.') }}><div className="grade">
      {campo('intervalo', 'Intervalo entre horários', 'Em minutos. Ex.: 30 mostra 9:00, 9:30, 10:00.')}
      {campo('antecedencia', 'Antecedência mínima', 'Em minutos, para quem agenda pelo site.')}
      {campo('limiteCancelar', 'Prazo para cancelar ou remarcar', 'Em horas antes do horário.')}
      {campo('diasAbertos', 'Dias abertos à frente', 'Até quando a agenda aceita marcações.')}</div>
      <div><Botao type="submit" ocupado={ocupado}>Salvar regras</Botao></div></form></Cartao>
  )
}
