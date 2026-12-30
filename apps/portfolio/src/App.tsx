import type { CSSProperties } from 'react'
import { config as c } from '../cliente.config'
import { sistemas } from '../sistemas'

const base = import.meta.env.BASE_URL
export function App() {
  return (
    <>
      <header className="capa"><div className="miolo">
        <nav aria-label="Principal"><strong>{c.nome}</strong><a href={c.textos.github}>Código no GitHub</a></nav>
        <div className="chamada"><h1>Sistemas que você pode testar agora</h1>
          <p>Abra, clique e crie registros à vontade. Tudo roda no seu navegador, sem cadastro.</p></div>
        <ul className="indice">{sistemas.map((s) => <li key={s.app}><a href={`#${s.app}`} style={{ background: s.fundo, color: s.texto }}>{s.tipo}</a></li>)}</ul>
      </div></header>
      <main>
        {sistemas.map((s) => (
          <article key={s.app} id={s.app} style={{ '--f': s.fundo, '--t': s.texto, '--b': s.botao, '--sb': s.sobreBotao } as CSSProperties}><div className="miolo">
            <div className="ficha">
              <p className="nome">{s.marca}</p><h2>{s.tipo}</h2><p className="beneficio">{s.beneficio}</p>
              <ul>{s.recursos.map((r) => <li key={r}>{r}</li>)}</ul>
              <a className="botao" href={`${base}${s.app}/`} aria-label={`Testar ${s.tipo}`}>Testar</a>
            </div>
            <div className="telas">
              <img className="grande" src={`${base}capturas/${s.app}-computador.webp`} width="1280" height="800" loading="lazy" alt={`${s.tipo} ${s.marca} no computador`} />
              <img className="pequena" src={`${base}capturas/${s.app}-celular.webp`} width="390" height="780" loading="lazy" alt={`${s.tipo} ${s.marca} no celular`} />
            </div>
          </div></article>
        ))}
      </main>
      <footer className="miolo fim">
        <section><h2>O que é demonstração</h2><p>As marcas, pessoas e números são fictícios. O que você digita fica salvo só neste navegador, e um botão restaura os dados quando você quiser. Nenhuma cobrança ou mensagem real é feita.</p></section>
        <section><h2>Como vira um projeto real</h2><p>Nome, logo, cores, textos, contatos e módulos mudam em um arquivo de configuração. A mesma interface funciona com Firebase, com login, regras de segurança e funções no servidor.</p>
          <p><a href={c.textos.github}>Ver o código e a documentação</a></p></section>
        {(c.contatos.email || c.contatos.whatsapp) && <section><h2>Vamos conversar</h2>
          {c.contatos.email && <p><a href={`mailto:${c.contatos.email}`}>{c.contatos.email}</a></p>}
          {c.contatos.whatsapp && <p><a href={`https://wa.me/${c.contatos.whatsapp}`}>Abrir no WhatsApp</a></p>}</section>}
      </footer>
    </>
  )
}
