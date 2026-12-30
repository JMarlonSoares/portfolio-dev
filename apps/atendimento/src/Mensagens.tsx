import { useEffect, useRef, useState } from 'react'
import type { Conversa, Mensagem } from '@pf/dominio'
import { Icone, useColecao } from '@pf/core'

const autores: Record<Mensagem['autor'], string> = { cliente: 'Cliente', bot: 'Bot', ia: 'IA', humano: 'Equipe', sistema: '' }
/** A mesma conversa vista pelo cliente ou pela equipe. */
export function Mensagens({ conversa, lado, aoEscolher, digitando }: { conversa: Conversa; lado: 'cliente' | 'equipe'; aoEscolher?: (t: string) => void; digitando?: boolean }) {
  const { itens } = useColecao<Mensagem>('mensagens', [['conversaId', '==', conversa.id]])
  const lista = [...itens].sort((a, b) => a.ordem - b.ordem)
  const fim = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = fim.current; if (e) e.scrollTop = e.scrollHeight }, [lista.length, digitando])
  const meu = (m: Mensagem) => (lado === 'cliente' ? m.autor === 'cliente' : m.autor !== 'cliente')
  const ultima = lista.at(-1)
  return (
    <div className="mensagens" ref={fim} role="log" aria-label="Mensagens" tabIndex={0}>
      {lista.map((m) => m.autor === 'sistema' ? <p key={m.id} className="evento">{m.texto}</p> : (
        <div key={m.id} className={`fala ${meu(m) ? 'minha' : ''} ${m.autor}`}>
          {m.autor !== 'cliente' && <span className="autor">{autores[m.autor]}</span>}<p>{m.texto}</p><time>{new Date(m.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
          {m.opcoes.length > 0 && <div className="opcoes">{m.opcoes.map((o, i) => aoEscolher && m === ultima ? <button key={o} type="button" onClick={() => aoEscolher(o)}><b>{i + 1}</b> {o}</button> : <span key={o}>{i + 1}. {o}</span>)}</div>}
        </div>))}
      {digitando && <div className="fala digitando" aria-label="Digitando"><i /><i /><i /></div>}
    </div>
  )
}
export function Escrever({ rotulo, aoEnviar, desligado }: { rotulo: string; aoEnviar: (t: string) => Promise<unknown>; desligado?: boolean }) {
  const [t, setT] = useState('')
  return (
    <form className="escrever" onSubmit={async (e) => { e.preventDefault(); const x = t.trim(); if (!x || desligado) return; setT(''); await aoEnviar(x) }}>
      <input aria-label={rotulo} placeholder={rotulo} maxLength={1000} value={t} onChange={(e) => setT(e.target.value)} autoComplete="off" /><button type="submit" aria-label="Enviar" disabled={desligado || !t.trim()}><Icone nome="mensagem" /></button></form>
  )
}
