import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { reais, semAcento, type Produto } from '@pf/dominio'
import { Botao, Campo, Carregando, Icone, Marca, Selecao, Vazio, useApp, useColecao } from '@pf/core'
import { config } from '../cliente.config'
import { Arte } from './Arte'
import { useCarrinho } from './carrinho'

export function Loja({ children }: { children: ReactNode }) {
  const { sessao, backend } = useApp()
  const { quantidade } = useCarrinho()
  return (
    <><header className="topo"><Link to="/" className="topo-marca"><Marca /></Link><nav aria-label="Principal">{sessao?.papel === 'admin' ? <Link to="/painel">Painel</Link> : <Link to="/conta">Meus pedidos</Link>}
      {sessao ? <button type="button" onClick={() => backend.auth.sair()}>Sair</button> : <Link to="/entrar">Entrar</Link>}<Link to="/carrinho" className="sacola" aria-label={`Carrinho, ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`}><Icone nome="carrinho" /><b>{quantidade}</b></Link></nav></header>
      {children}<footer className="rodape"><Marca /><p>{config.contatos.endereco}<br />{config.contatos.email}</p><p>{config.textos.trocas}</p></footer></>
  )
}
const menor = (p: Produto) => Math.min(...p.variacoes.map((v) => v.preco))
const temEstoque = (p: Produto) => p.variacoes.some((v) => v.estoque > 0)
export function Catalogo() {
  const { itens, carregando, erro } = useColecao<Produto>('produtos', [['ativo', '==', true]])
  const [q, setQ] = useSearchParams()
  // O texto fica no estado para a digitação não depender da navegação; a URL só acompanha.
  const lerUrl = () => ({ busca: q.get('busca') ?? '', categoria: q.get('categoria') ?? '', ordem: q.get('ordem') ?? '' })
  const [f, setF] = useState(lerUrl)
  const escrito = useRef(q.toString())
  const aplicar = (n: typeof f) => { const u = new URLSearchParams(Object.entries(n).filter(([, v]) => v)); escrito.current = u.toString(); setF(n); setQ(u, { replace: true }) }
  const url = q.toString()
  // Só reage a mudanças vindas de fora, como o clique na marca.
  useEffect(() => { if (url !== escrito.current && url === location.search.slice(1)) { escrito.current = url; setF(lerUrl()) } }, [url]) // eslint-disable-line react-hooks/exhaustive-deps
  const { busca, categoria, ordem } = f
  const mudar = (k: keyof typeof f, v: string) => aplicar({ ...f, [k]: v })
  const termos = semAcento(busca).split(/\s+/).filter(Boolean)
  const lista = itens.filter((p) => (!categoria || p.categoria === categoria) && termos.every((t) => semAcento(`${p.nome} ${p.notas} ${p.descricao} ${p.categoria}`).includes(t)))
    .sort((a, b) => (ordem === 'menor' ? menor(a) - menor(b) : ordem === 'maior' ? menor(b) - menor(a) : a.categoria.localeCompare(b.categoria, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR')))
  const categorias = [...new Set(itens.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const capa = ['quintal', 'neblina', 'brasa'].map((id) => itens.find((p) => p.id === id)).filter((p) => p !== undefined)
  return (
    <Loja><main>
      <section className="capa"><div><h1>{config.textos.chamada}</h1><p>{config.textos.explicacao}</p><a className="botao" href="#produtos">Ver produtos</a></div><div className="capa-arte" aria-hidden="true">{(capa.length === 3 ? capa : itens.slice(0, 3)).map((p) => <Arte key={p.id} p={{ ...p, id: `capa-${p.id}` }} />)}</div></section>
      <section id="produtos" className="miolo" aria-label="Produtos">
        <div className="filtros"><Campo rotulo="Buscar produto" type="search" placeholder="Ex.: torra média" value={busca} onChange={(e) => mudar('busca', e.target.value)} /><Selecao rotulo="Ordenar" opcoes={[['', 'Categoria'], ['menor', 'Menor preço'], ['maior', 'Maior preço']]} value={ordem} onChange={(e) => mudar('ordem', e.target.value)} />
          <div className="linha" role="group" aria-label="Categoria">{['', ...categorias].map((c) => <button key={c} type="button" className="filtro" aria-pressed={categoria === c} onClick={() => mudar('categoria', c)}>{c || 'Tudo'}</button>)}</div></div>
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : !lista.length ? <Vazio titulo="Nenhum produto encontrado."><Botao variante="secundario" onClick={() => aplicar({ busca: '', categoria: '', ordem: '' })}>Limpar busca</Botao></Vazio> : (
          <ul className="produtos">{lista.map((p) => <li key={p.id}><Link to={`/produto?id=${p.id}`} style={{ '--cor': p.arte.cor } as never}><span className="palco"><Arte p={p} /></span><span className="ficha"><b>{p.nome}</b><span>{p.notas}</span><strong>{temEstoque(p) ? `${p.variacoes.length > 1 ? 'a partir de ' : ''}${reais(menor(p))}` : 'Esgotado'}</strong></span></Link></li>)}</ul>)}
      </section></main></Loja>
  )
}
export function PaginaProduto() {
  const id = new URLSearchParams(useLocation().search).get('id') ?? ''
  const { itens, carregando, erro } = useColecao<Produto>('produtos', [['ativo', '==', true]])
  const p = itens.find((x) => x.id === id)
  return <Loja><main className="miolo">{erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : p ? <Detalhe key={p.id} p={p} /> : <Vazio titulo="Este produto não está mais à venda."><Link to="/">Ver a loja</Link></Vazio>}</main></Loja>
}
function Detalhe({ p }: { p: Produto }) {
  const { por, estado } = useCarrinho()
  const { avisar } = useApp()
  const [vid, setVid] = useState(() => (p.variacoes.find((v) => v.estoque > 0) ?? p.variacoes[0]!).id)
  const [q, setQ] = useState(1)
  const v = p.variacoes.find((x) => x.id === vid) ?? p.variacoes[0]!
  const no = estado.linhas.find((l) => l.produtoId === p.id && l.variacaoId === v.id)?.quantidade ?? 0
  const max = Math.min(50, v.estoque) - no
  return (
    <article className="produto" style={{ '--cor': p.arte.cor } as never}><div className="palco"><Arte p={p} grande /></div>
      <div className="pilha"><Link to="/">← Todos os produtos</Link><h1>{p.nome}</h1><p className="notas">{p.notas}</p><p>{p.descricao}</p><p className="preco">{reais(v.preco)}</p>
        <fieldset className="variacoes"><legend>Opção</legend>{p.variacoes.map((x) => <label key={x.id} className={x.estoque ? '' : 'sem'}><input type="radio" name="variacao" checked={x.id === v.id} disabled={!x.estoque} onChange={() => { setVid(x.id); setQ(1) }} /><span>{x.nome}{!x.estoque && ' (esgotado)'}</span></label>)}</fieldset>
        {v.estoque > 0 && v.estoque <= 5 && <p className="poucas">Restam {v.estoque} em estoque.</p>}
        <div className="linha comprar"><Quantidade valor={Math.min(q, Math.max(1, max))} max={max} nome={p.nome} aoMudar={setQ} /><Botao disabled={max < 1} onClick={() => { por({ produtoId: p.id, variacaoId: v.id }, Math.min(q, max), true); setQ(1); avisar(`${p.nome} no carrinho.`) }}>{!v.estoque ? 'Esgotado' : max < 1 ? 'Limite do estoque' : 'Adicionar ao carrinho'}</Botao></div>
        {no > 0 && <Link to="/carrinho" className="botao secundario">Ir para o carrinho ({no})</Link>}</div></article>
  )
}
export const Quantidade = ({ valor, max, nome, aoMudar }: { valor: number; max: number; nome: string; aoMudar: (n: number) => void }) => (
  <div className="quantidade" role="group" aria-label={`Quantidade de ${nome}`}><button type="button" aria-label="Diminuir" disabled={valor <= 1} onClick={() => aoMudar(valor - 1)}>−</button><output>{valor}</output><button type="button" aria-label="Aumentar" disabled={valor >= max} onClick={() => aoMudar(valor + 1)}>+</button></div>
)
