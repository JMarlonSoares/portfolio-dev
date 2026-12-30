import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AreaTexto, Botao, Campo, Marcar, Selecao, useApp, useTarefa } from '@pf/core'
import { config, duvidas, etapas, servicos } from '../cliente.config'
import { DesenhoServico, Telhados } from './Telhados'

const t = config.textos
/** Na página única os botões levam à seção; no site completo, à página. */
export const Ir = ({ para, unica, ...p }: { para: string; unica: boolean; className?: string; children: React.ReactNode }) =>
  unica ? <a href={`#${para}`} {...p} /> : <Link to={`/${para}`} {...p} />

export function Abertura({ unica }: { unica: boolean }) {
  return (
    <section className="abertura">
      <div><h1>{t.chamada}</h1><p>{t.abertura}</p>
        <div className="linha"><Ir unica={unica} para="contato" className="botao primario">{t.botao}</Ir><Ir unica={unica} para="servicos" className="botao secundario">Ver serviços</Ir></div></div>
      <Telhados />
    </section>
  )
}
export function Servicos({ completo, titulo: H = 'h2' }: { completo?: boolean; titulo?: 'h1' | 'h2' }) {
  return (
    <section id="servicos" className="faixa"><div className="miolo">
      <H>O que fazemos</H>
      <div className="servicos">{servicos.map((s) => (
        <article key={s.id}><DesenhoServico id={s.id} /><div><h3>{s.nome}</h3><p>{s.resumo}</p>
          {completo && <ul>{s.itens.map((i) => <li key={i}>{i}</li>)}</ul>}</div></article>
      ))}</div>
    </div></section>
  )
}
export function Sobre({ titulo: H = 'h2' }: { titulo?: 'h1' | 'h2' }) {
  return (
    <section id="sobre" className="faixa clara"><div className="miolo sobre">
      <div><H>{t.sobreTitulo}</H><p>{t.sobre}</p></div>
      <ol className="etapas">{etapas.map((e) => <li key={e.nome}><h3>{e.nome}</h3><p>{e.texto}</p></li>)}</ol>
    </div></section>
  )
}
export function Duvidas({ titulo: H = 'h2' }: { titulo?: 'h1' | 'h2' }) {
  return (
    <section id="duvidas" className="faixa"><div className="miolo duvidas"><H>Dúvidas comuns</H>
      <div>{duvidas.map((d) => <details key={d.p}><summary>{d.p}</summary><p>{d.r}</p></details>)}</div></div></section>
  )
}

const vazio = { nome: '', email: '', telefone: '', assunto: '', mensagem: '', consentimento: false, site: '' }
export function Contato({ titulo: H = 'h2' }: { titulo?: 'h1' | 'h2' }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState(vazio)
  const [enviado, setEnviado] = useState(false)
  const c = config.contatos
  const mudar = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    // O esquema devolve a mensagem certa se a autorização não estiver marcada.
    const r = await rodar(() => backend.executar('site.enviarContato', { ...d, consentimento: d.consentimento as true }))
    if (r) { setEnviado(true); setD(vazio) }
  }
  return (
    <section id="contato" className="faixa azul"><div className="miolo contato">
      <div><H>{t.contatoTitulo}</H><p>{t.contato}</p>
        <dl>
          {c.telefone && <><dt>Telefone</dt><dd>{c.telefone}</dd></>}
          {c.whatsapp && <><dt>WhatsApp</dt><dd><a href={`https://wa.me/${c.whatsapp}`}>Abrir conversa</a></dd></>}
          {c.email && <><dt>E-mail</dt><dd>{c.email}</dd></>}
          {c.endereco && <><dt>Endereço</dt><dd>{c.endereco}</dd></>}
          {c.horario && <><dt>Horário</dt><dd>{c.horario}</dd></>}
        </dl></div>
      {config.modulos.formulario && (enviado
        ? <div className="cartao" role="status"><h3>Mensagem recebida</h3>
            <p>{backend.modo === 'demo' ? 'Na demonstração ela fica salva só neste navegador. Entre no painel como administrador para vê-la.' : 'Responderemos pelo contato informado.'}</p>
            <div className="linha"><Botao variante="secundario" onClick={() => setEnviado(false)}>Enviar outra</Botao>
              {backend.modo === 'demo' && <Link className="botao primario" to="/painel">Abrir o painel</Link>}</div></div>
        : <form className="cartao" onSubmit={enviar}>
            <Campo rotulo="Nome" autoComplete="name" required minLength={2} maxLength={100} value={d.nome} onChange={mudar('nome')} />
            <div className="grade" style={{ '--min': '12rem' } as React.CSSProperties}>
              <Campo rotulo="E-mail" type="email" autoComplete="email" required value={d.email} onChange={mudar('email')} />
              <Campo rotulo="Telefone (opcional)" type="tel" autoComplete="tel" value={d.telefone} onChange={mudar('telefone')} /></div>
            <Selecao rotulo="Assunto" required vazio="Escolha" opcoes={[...servicos.map((s) => [s.nome, s.nome] as const), ['Outro', 'Outro']]} value={d.assunto} onChange={mudar('assunto')} />
            <AreaTexto rotulo="Mensagem" required minLength={10} maxLength={1500} value={d.mensagem} onChange={mudar('mensagem')} />
            <div className="so-leitor" aria-hidden="true"><label>Não preencha<input tabIndex={-1} autoComplete="off" value={d.site} onChange={mudar('site')} /></label></div>
            <Marcar rotulo="Autorizo o uso destes dados para responder ao meu pedido." required checked={d.consentimento} onChange={(e) => setD({ ...d, consentimento: e.target.checked })} />
            <Botao type="submit" ocupado={ocupado}>Enviar mensagem</Botao>
          </form>)}
    </div></section>
  )
}
