import { useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useApp } from '../contexto'
import { Icone, Marca, type NomeIcone } from '../ui/basicos'

export interface ItemPainel { para: string; rotulo: string; icone: NomeIcone; ligado?: boolean }
export function Painel({ itens }: { itens: ItemPainel[] }) {
  const { sessao, backend } = useApp()
  const ir = useNavigate()
  const nav = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  useEffect(() => { nav.current?.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [pathname])
  return (
    <div className="painel">
      <aside>
        <Link to="/"><Marca /></Link>
        <nav aria-label="Painel" ref={nav}>
          {itens.filter((i) => i.ligado !== false).map((i) => <NavLink key={i.para} to={i.para} end={i.para === '/painel'}><Icone nome={i.icone} />{i.rotulo}</NavLink>)}
        </nav>
        <div className="painel-conta"><span>{sessao?.nome}</span>
          <button type="button" onClick={() => { void backend.auth.sair(); void ir('/') }}><Icone nome="sair" />Sair</button></div>
      </aside>
      <main><Outlet /></main>
    </div>
  )
}
export const Titulo = ({ children, texto, acoes }: { children: ReactNode; texto?: string; acoes?: ReactNode }) => (
  <header className="titulo"><div><h1>{children}</h1>{texto && <p>{texto}</p>}</div>{acoes && <div className="linha">{acoes}</div>}</header>
)
