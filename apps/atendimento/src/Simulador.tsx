import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { dataBR, hora, nomesModo, type Conversa, type ModoAtendimento, type Servico } from '@pf/dominio'
import { Botao, Etiqueta, Marca, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { Escrever, Mensagens } from './Mensagens'

const m = config.modulos
const modos = ([['misto', m.modoMisto, 'Menu numerado, e a IA entende frases livres.'], ['regras', m.modoRegras, 'Só o menu e as opções numeradas.'], ['ia', m.modoIA, 'Conversa livre, sem menu.']] as const).filter(([, ligado]) => ligado)
const sugestoes: Record<ModoAtendimento, string[]> = {
  regras: ['oi', '1', 'menu'], ia: ['Quero um banho amanhã às 15h', 'Quanto custa a vacina?', 'Quero falar com uma pessoa'], misto: ['oi', 'Consulta na sexta de manhã', 'Quero falar com uma pessoa'],
}
const chave = 'atendimento:conversa'
const etapas: Record<Conversa['etapa'], string> = { menu: 'Livre', servico: 'Escolhendo o serviço', dia: 'Escolhendo o dia', hora: 'Escolhendo a hora', confirmar: 'Aguardando confirmação' }
const situacao = { bot: ['Automático', 'info'], fila: ['Na fila da equipe', 'atencao'], humano: ['Com uma pessoa', 'bom'] } as const

export function Simulador() {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [id, setId] = useState(() => sessionStorage.getItem(chave) ?? '')
  const [modo, setModo] = useState<ModoAtendimento>(modos[0]![0])
  const [digitando, setDigitando] = useState(false)
  const conversas = useColecao<Conversa>('conversas')
  const servicos = useColecao<Servico>('servicos')
  const c = conversas.itens.find((x) => x.id === id)
  const nova = async (escolhido = modo) => {
    const r = await rodar(() => backend.executar('atendimento.iniciar', { nome: 'Você (cliente)', modo: escolhido }))
    if (r) { sessionStorage.setItem(chave, r.id); setId(r.id) }
    return r?.id
  }
  // Depois de restaurar os dados, a conversa antiga deixa de existir.
  useEffect(() => { if (id && !conversas.carregando && !c) { sessionStorage.removeItem(chave); setId('') } }, [id, c, conversas.carregando])
  const enviar = async (texto: string) => {
    const conversaId = c?.id ?? (await nova())
    if (!conversaId) return
    setDigitando((c?.atendimento ?? 'bot') === 'bot')
    await new Promise((r) => setTimeout(r, 450))
    await rodar(() => backend.executar('atendimento.simular', { conversaId, texto }))
    setDigitando(false)
  }
  const trocar = async (n: ModoAtendimento) => { setModo(n); if (c) await rodar(() => backend.executar('atendimento.simularModo', { conversaId: c.id, modo: n }), `Modo: ${nomesModo[n]}.`) }
  const atual = c?.modo ?? modo
  const s = servicos.itens.find((x) => x.id === c?.dados.servicoId)
  return (
    <main className="simulador">
      <section className="apresentacao">
        <Marca /><h1>{config.textos.chamada}</h1><p>{config.textos.explicacao}</p>
        <div className="modos" role="group" aria-label="Modo do atendimento">{modos.map(([v, , texto]) => <button key={v} type="button" aria-pressed={atual === v} disabled={ocupado} onClick={() => trocar(v)}><b>{nomesModo[v]}</b><span>{texto}</span></button>)}</div>
        <p className="nota"><strong>Respostas simuladas.</strong> {atual === 'regras' ? 'Nada é enviado ao WhatsApp.' : 'Nenhuma IA está conectada: um intérprete por palavras-chave faz o papel dela. Nada é enviado ao WhatsApp.'}</p>
        <div className="bastidores"><h2>Bastidores</h2><dl>
          <dt>Quem atende</dt><dd><Etiqueta tom={situacao[c?.atendimento ?? 'bot'][1]}>{situacao[c?.atendimento ?? 'bot'][0]}</Etiqueta></dd><dt>Etapa</dt><dd>{etapas[c?.etapa ?? 'menu']}</dd>
          <dt>Serviço</dt><dd>{s?.nome ?? 'não informado'}</dd><dt>Dia</dt><dd>{c?.dados.data ? dataBR(c.dados.data) : 'não informado'}</dd><dt>Hora</dt><dd>{c?.dados.inicio !== undefined ? hora(c.dados.inicio) : 'não informada'}</dd></dl>
          <Link to="/painel" className="botao secundario">Ver como a equipe</Link></div>
      </section>
      <section className="aparelho" aria-label="Conversa simulada">
        <header><img src={import.meta.env.BASE_URL + config.logo} alt="" width="40" height="40" /><div><b>{config.nome}</b><span>{c?.atendimento === 'humano' ? c.atendente : nomesModo[atual]}</span></div>
          <button type="button" onClick={() => { sessionStorage.removeItem(chave); setId('') }} disabled={!c}>Recomeçar</button></header>
        {c ? <Mensagens conversa={c} lado="cliente" aoEscolher={enviar} digitando={digitando} /> : <div className="mensagens vazia"><p>Mande uma mensagem ou toque em uma sugestão.</p>{digitando && <div className="fala digitando"><i /><i /><i /></div>}</div>}
        <div className="sugestoes">{sugestoes[atual].map((x) => <Botao key={x} variante="secundario" disabled={digitando || ocupado} onClick={() => enviar(x)}>{x}</Botao>)}</div>
        <Escrever rotulo="Escreva como cliente" aoEnviar={enviar} desligado={digitando || ocupado} />
      </section>
    </main>
  )
}
