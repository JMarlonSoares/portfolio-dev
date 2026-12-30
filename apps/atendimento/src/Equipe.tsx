import { useState } from 'react'
import { dataBR, hora, instanteBR, nomesModo, reais, type Agendamento, type Conversa, type Empresa, type Mensagem, type ModoAtendimento } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, Cartao, Confirmar, Etiqueta, Exportar, Selecao, Tabela, Titulo, Vazio, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { Escrever, Mensagens } from './Mensagens'

const situacao = { fila: ['Aguardando', 'atencao'], humano: ['Com a equipe', 'bom'], bot: ['Automático', 'neutro'] } as const
const peso = { fila: 0, humano: 1, bot: 2 }
export function Conversas() {
  const { backend } = useApp()
  const { itens, carregando, erro } = useColecao<Conversa>('conversas')
  const historico = useColecao<Mensagem>('mensagens')
  const { ocupado, rodar } = useTarefa()
  const [id, setId] = useState('')
  const [excluir, setExcluir] = useState(false)
  const lista = [...itens].sort((a, b) => peso[a.atendimento] - peso[b.atendimento] || b.ultimaEm.localeCompare(a.ultimaEm))
  const c = itens.find((x) => x.id === id)
  const nome = new Map(itens.map((x) => [x.id, x.nome]))
  return (
    <>
      <Titulo texto={`${itens.filter((x) => x.atendimento === 'fila').length} aguardando a equipe`} acoes={config.modulos.exportacao && <Exportar nome="conversas" itens={[...historico.itens].sort((a, b) => a.em.localeCompare(b.em))} colunas={[
        { titulo: 'Quando', valor: (m) => instanteBR(m.em) }, { titulo: 'Conversa', valor: (m) => nome.get(m.conversaId) ?? '', largura: 24 }, { titulo: 'Autor', valor: (m) => m.autor, largura: 12 }, { titulo: 'Mensagem', valor: (m) => m.texto, largura: 80 }]} />}>Conversas</Titulo>
      {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : !lista.length ? <Vazio titulo="Nenhuma conversa ainda." /> : (
        <div className={c ? 'caixa aberta' : 'caixa'}>
          <ul aria-label="Lista de conversas">{lista.map((x) => <li key={x.id}><button type="button" aria-current={x.id === id} onClick={() => setId(x.id)}>
            <span><b>{x.nome}</b><time>{new Date(x.ultimaEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time></span><span className="previa">{x.ultima || 'Sem mensagens'}</span>
            <span><Etiqueta tom={situacao[x.atendimento][1]}>{situacao[x.atendimento][0]}</Etiqueta>{x.naoLidas > 0 && <em aria-label={`${x.naoLidas} não lidas`}>{x.naoLidas}</em>}</span></button></li>)}</ul>
          {c ? <section aria-label={`Conversa com ${c.nome}`}>
            <header><Botao variante="discreto" className="voltar" onClick={() => setId('')}>← Conversas</Botao><div><h2>{c.nome}</h2><span className="suave">{c.telefone}</span></div>
              <div className="linha">{c.atendimento === 'humano' ? <Botao variante="secundario" ocupado={ocupado} onClick={() => rodar(() => backend.executar('atendimento.devolver', { conversaId: c.id }), 'Conversa devolvida ao bot.')}>Devolver ao bot</Botao>
                : <Botao ocupado={ocupado} onClick={() => rodar(() => backend.executar('atendimento.assumir', { conversaId: c.id }))}>Assumir</Botao>}
                <Botao variante="discreto" icone="lixo" aria-label="Excluir conversa" onClick={() => setExcluir(true)} /></div></header>
            <Mensagens conversa={c} lado="equipe" />
            {c.atendimento === 'humano' ? <Escrever rotulo="Responder ao cliente" desligado={ocupado} aoEnviar={(texto) => rodar(() => backend.executar('atendimento.responder', { conversaId: c.id, texto }))} />
              : <div className="rodape-bot"><Selecao rotulo="Quem responde" opcoes={Object.entries(nomesModo)} value={c.modo} disabled={ocupado} onChange={(e) => rodar(() => backend.executar('atendimento.modo', { conversaId: c.id, modo: e.target.value as ModoAtendimento }), 'Modo alterado.')} /><p className="suave">Assuma a conversa para responder.</p></div>}
          </section> : <section className="nenhuma"><Vazio titulo="Escolha uma conversa." /></section>}
        </div>)}
      {excluir && c && <Confirmar titulo="Excluir conversa" acao="Excluir" ocupado={ocupado} aoFechar={() => setExcluir(false)}
        aoConfirmar={async () => { await rodar(() => backend.executar('atendimento.excluir', { conversaId: c.id }), 'Conversa excluída.'); setExcluir(false); setId('') }}><p>O histórico de <strong>{c.nome}</strong> será apagado.</p></Confirmar>}
    </>
  )
}

export function Horarios() {
  const { backend } = useApp()
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: config.fuso })
  const { itens, carregando } = useColecao<Agendamento>('agendamentos', [['data', '>=', hoje]])
  const { ocupado, rodar } = useTarefa()
  const [cancelar, setCancelar] = useState<Agendamento | null>(null)
  const [origem, setOrigem] = useState('')
  const lista = itens.filter((a) => a.situacao === 'confirmado' && (!origem || a.origem === origem)).sort((a, b) => (a.data + hora(a.inicio)).localeCompare(b.data + hora(b.inicio)))
  return (
    <><Titulo texto="De hoje em diante. Os marcados pela conversa aparecem com essa origem." acoes={config.modulos.exportacao && <Exportar itens={lista} nome="horarios" colunas={[{ titulo: 'Data', valor: (a) => dataBR(a.data) }, { titulo: 'Hora', valor: (a) => hora(a.inicio) }, { titulo: 'Cliente', valor: (a) => a.cliente }, { titulo: 'Serviço', valor: (a) => a.servico }, { titulo: 'Profissional', valor: (a) => a.profissional }, { titulo: 'Origem', valor: (a) => a.origem }]} />}>Horários marcados</Titulo>
      <Selecao rotulo="Origem" opcoes={[['', 'Todas'], ['conversa', 'Conversa'], ['painel', 'Painel']]} value={origem} onChange={(e) => setOrigem(e.target.value)} />
      <Cartao>{carregando ? <Carregando /> : <Tabela rotulo="Horários" itens={lista} vazio="Nenhum horário marcado." colunas={[{ titulo: 'Quando', celula: (a) => `${dataBR(a.data)} ${hora(a.inicio)}` }, { titulo: 'Cliente', celula: (a) => <strong>{a.cliente}</strong> }, { titulo: 'Serviço', celula: (a) => a.servico },
        { titulo: 'Profissional', celula: (a) => a.profissional }, { titulo: 'Valor', celula: (a) => reais(a.preco), direita: true }, { titulo: 'Origem', celula: (a) => <Etiqueta tom={a.origem === 'conversa' ? 'info' : 'neutro'}>{a.origem === 'conversa' ? 'Conversa' : a.origem === 'site' ? 'Site' : 'Painel'}</Etiqueta> }]}
        acoes={(a) => <Botao variante="discreto" onClick={() => setCancelar(a)}>Cancelar</Botao>} />}</Cartao>
      {cancelar && <Confirmar titulo="Cancelar horário" acao="Cancelar horário" ocupado={ocupado} aoFechar={() => setCancelar(null)} aoConfirmar={async () => { await rodar(() => backend.executar('agenda.cancelar', { id: cancelar.id }), 'Horário cancelado.'); setCancelar(null) }}>
        <p>{cancelar.servico} de {cancelar.cliente}, {dataBR(cancelar.data)} às {hora(cancelar.inicio)}. O cliente não é avisado automaticamente.</p></Confirmar>}</>
  )
}

export function Textos() {
  const { itens, carregando } = useColecao<Empresa>('empresa')
  return <><Titulo texto="Usados pelo bot e enviados à IA como contexto.">Textos do atendimento</Titulo>{carregando ? <Carregando /> : <FormTextos inicial={itens[0]} />}</>
}
function FormTextos({ inicial }: { inicial?: Empresa }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: inicial?.nome ?? '', saudacao: inicial?.saudacao ?? '', endereco: inicial?.endereco ?? '', horario: inicial?.horario ?? '', transferencia: inicial?.transferencia ?? '', informacoes: inicial?.informacoes ?? '' })
  const p = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  return (
    <Cartao><form onSubmit={(e) => { e.preventDefault(); void rodar(() => backend.dados.atualizar('empresa', 'atendimento', d), 'Textos salvos.') }}>
      <div className="grade"><Campo rotulo="Nome" required {...p('nome')} /><Campo rotulo="Endereço" required {...p('endereco')} /><Campo rotulo="Horário de funcionamento" required {...p('horario')} /></div>
      <AreaTexto rotulo="Saudação" rows={2} required {...p('saudacao')} /><AreaTexto rotulo="Mensagem ao transferir para a equipe" rows={2} required {...p('transferencia')} />
      <AreaTexto rotulo="Informações para a IA" dica="A IA só responde perguntas livres com o que estiver aqui. No demo, este campo não é usado." rows={5} maxLength={2000} {...p('informacoes')} />
      <div><Botao type="submit" ocupado={ocupado}>Salvar textos</Botao></div></form></Cartao>
  )
}
