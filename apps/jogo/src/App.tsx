import { useEffect, useRef, useState } from 'react'
import { config, jogo } from '../cliente.config'
import { exemplo } from './exemplo'
import { enderecoSeguro, lerVideo, type Imagem, type MaterialJogo } from './material'

const base = import.meta.env.BASE_URL
const arquivo = (a: string) => (/^https:/.test(a) ? a : base + a)
const completo = jogo.nome && jogo.capa && jogo.imagens.length && jogo.video && jogo.link
const Reservado = ({ o, dica }: { o: string; dica: string }) => <div className="reservado"><strong>{o}</strong><span>{dica}</span></div>

export function App() {
  const [vendoExemplo, setVendoExemplo] = useState(false)
  const m = vendoExemplo ? exemplo : jogo
  return (
    <>
      <header className="topo miolo"><a href={import.meta.env.BASE_URL.replace(/jogo\/$/, '')}>Portfólio</a>
        {config.modulos.exemplo && !completo && <button type="button" className="botao secundario" aria-pressed={vendoExemplo} onClick={() => setVendoExemplo(!vendoExemplo)}>{vendoExemplo ? 'Sair do exemplo' : 'Ver com exemplo'}</button>}</header>
      {vendoExemplo && <p className="so-exemplo" role="status">Exemplo com desenhos abstratos. Não são imagens de um jogo real.</p>}
      <main key={String(vendoExemplo)}><Pagina m={m} /></main>
      <footer className="miolo fim"><p>{vendoExemplo || !jogo.nome ? 'Vitrine pronta para receber o material do jogo.' : jogo.nome}</p></footer>
    </>
  )
}
function Pagina({ m }: { m: MaterialJogo }) {
  const [aberta, setAberta] = useState<number | null>(null)
  const link = m.link && enderecoSeguro(m.link.endereco)
  const fotos = [...(m.capa ? [m.capa] : []), ...m.imagens]; const antes = m.capa ? 1 : 0
  return (
    <>
      <section className="miolo abertura"><h1>{m.nome || 'O jogo entra aqui'}</h1><div><p>{m.resumo || 'Este espaço está reservado para um jogo próprio. As imagens, o vídeo e o link ainda serão adicionados.'}</p>{link ? <a className="botao primario" href={link} target="_blank" rel="noreferrer">{m.link!.rotulo}</a> : <p className="sem-link">O link para o jogo aparece aqui quando estiver disponível.</p>}</div></section>
      <section className="palco" aria-label="Imagem principal"><div className="miolo">{m.capa ? <Foto i={m.capa} abrir={() => setAberta(0)} /> : <Reservado o="Imagem principal" dica="Formato 16:9, a partir de 1600 × 900" />}</div></section>
      <section className="miolo bloco"><h2>Vídeo</h2><Player endereco={m.video} capa={m.capa} /></section>
      <section className="miolo bloco"><h2>Imagens</h2><div className="galeria">{m.imagens.length ? m.imagens.map((i, n) => <Foto key={i.arquivo} i={i} abrir={() => setAberta(n + antes)} />) : [1, 2, 3].map((n) => <Reservado key={n} o={`Imagem ${n}`} dica="Tela do jogo" />)}</div></section>
      {m.detalhes.length > 0 && <section className="miolo bloco"><h2>Sobre o jogo</h2><dl>{m.detalhes.map((d) => <div key={d.titulo}><dt>{d.titulo}</dt><dd>{d.texto}</dd></div>)}</dl></section>}
      {aberta !== null && <Ampliada fotos={fotos} n={aberta} ir={setAberta} />}
    </>
  )
}
const Foto = ({ i, abrir }: { i: Imagem; abrir: () => void }) => <button type="button" className="foto" onClick={abrir} aria-label={`Ampliar: ${i.descricao}`}><img src={arquivo(i.arquivo)} alt="" width="1600" height="900" /></button>
function Player({ endereco, capa }: { endereco: string; capa: Imagem | null }) {
  const [tocar, setTocar] = useState(false); const v = lerVideo(endereco)
  if (!v) return <Reservado o="Vídeo" dica="YouTube ou arquivo MP4" />
  if (v.tipo === 'arquivo') return <video className="video" src={arquivo(v.endereco)} controls playsInline preload="metadata" poster={capa ? arquivo(capa.arquivo) : undefined} aria-label="Vídeo do jogo" />
  // O YouTube só é carregado depois do toque, para não rastrear quem apenas abriu a página.
  return tocar ? <iframe className="video" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`} title="Vídeo do jogo" allow="autoplay; fullscreen; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />
    : <button type="button" className="video tocar" onClick={() => setTocar(true)} style={capa ? { backgroundImage: `url("${arquivo(capa.arquivo)}")` } : undefined}><span>Assistir ao vídeo no YouTube</span></button>
}
function Ampliada({ fotos, n, ir }: { fotos: Imagem[]; n: number; ir: (n: number | null) => void }) {
  const d = useRef<HTMLDialogElement>(null); const f = fotos[n]!
  useEffect(() => { d.current?.showModal() }, [])
  const passar = (x: number) => ir((n + x + fotos.length) % fotos.length)
  return (
    <dialog ref={d} className="ampliada" aria-label="Imagem ampliada" onClose={() => ir(null)} onClick={(e) => { if (e.target === e.currentTarget) d.current?.close() }} onKeyDown={(e) => { if (e.key === 'ArrowRight') passar(1); if (e.key === 'ArrowLeft') passar(-1) }}>
      <img src={arquivo(f.arquivo)} alt={f.descricao} /><div className="linha"><p aria-live="polite">{n + 1} de {fotos.length}</p>{fotos.length > 1 && <><button type="button" className="botao secundario" onClick={() => passar(-1)}>Anterior</button><button type="button" className="botao secundario" onClick={() => passar(1)}>Próxima</button></>}<button type="button" className="botao primario" onClick={() => d.current?.close()}>Fechar</button></div></dialog>
  )
}
