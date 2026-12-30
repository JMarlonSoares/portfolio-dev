import {
  useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'
import { useApp } from '../contexto'

const tracos = {
  painel: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z', clientes: 'M16 20v-2a4 4 0 0 0-8 0v2M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
  agenda: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', caixa: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  carro: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2', documento: 'M7 3h7l4 4v14H7zM10 12h5M10 16h5',
  ferramenta: 'M14 6a4 4 0 0 0 5 5l-9 9-4-4 9-9z', carrinho: 'M3 4h2l3 11h10l2-7H7M9 20h.01M17 20h.01',
  mensagem: 'M4 5h16v11H9l-5 4z', mapa: 'M12 21s6-6 6-11a6 6 0 0 0-12 0c0 5 6 11 6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  ajuste: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', cupom: 'M4 7h16v4a2 2 0 0 0 0 3v3H4v-3a2 2 0 0 0 0-3zM14 7v10',
  sair: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20a7 7 0 0 1 14 0',
  busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4', baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14', mais: 'M12 5v14M5 12h14',
  editar: 'M5 19l1-4L16 5l3 3L9 18z', lixo: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', caminhao: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
} as const
export type NomeIcone = keyof typeof tracos
export const Icone = ({ nome, tamanho = 20 }: { nome: NomeIcone; tamanho?: number }) => (
  <svg className="icone" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tracos[nome]} /></svg>
)

type Variante = 'primario' | 'secundario' | 'discreto' | 'perigo'
export function Botao({ variante = 'primario', icone, ocupado, children, className = '', disabled, type = 'button', ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icone?: NomeIcone; ocupado?: boolean }) {
  return (
    <button type={type} className={`botao ${variante} ${className}`} disabled={disabled || ocupado} aria-busy={ocupado} {...p}>
      {icone && <Icone nome={icone} tamanho={18} />}{children}
    </button>
  )
}

function Rotulado({ rotulo, dica, erro, id, children }: { rotulo: string; dica?: string; erro?: string; id: string; children: ReactNode }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {dica && !erro && <small id={`${id}-d`}>{dica}</small>}
      {erro && <small id={`${id}-d`} className="erro">{erro}</small>}
    </div>
  )
}
interface Extra { rotulo: string; dica?: string; erro?: string }
export function Campo({ rotulo, dica, erro, ...p }: InputHTMLAttributes<HTMLInputElement> & Extra) {
  const id = useId()
  return <Rotulado {...{ rotulo, dica, erro, id }}><input id={id} aria-invalid={!!erro} aria-describedby={dica || erro ? `${id}-d` : undefined} {...p} /></Rotulado>
}
export function AreaTexto({ rotulo, dica, erro, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & Extra) {
  const id = useId()
  return <Rotulado {...{ rotulo, dica, erro, id }}><textarea id={id} rows={4} aria-invalid={!!erro} aria-describedby={dica || erro ? `${id}-d` : undefined} {...p} /></Rotulado>
}
export function Selecao({ rotulo, dica, erro, opcoes, vazio, ...p }:
  SelectHTMLAttributes<HTMLSelectElement> & Extra & { opcoes: readonly (readonly [valor: string, texto: string])[]; vazio?: string }) {
  const id = useId()
  return (
    <Rotulado {...{ rotulo, dica, erro, id }}>
      <select id={id} aria-invalid={!!erro} {...p}>
        {vazio !== undefined && <option value="">{vazio}</option>}
        {opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </Rotulado>
  )
}
export function Marcar({ rotulo, ...p }: InputHTMLAttributes<HTMLInputElement> & { rotulo: ReactNode }) {
  return <label className="marcar"><input type="checkbox" {...p} /><span>{rotulo}</span></label>
}

export type Tom = 'neutro' | 'bom' | 'atencao' | 'ruim' | 'info'
export const Etiqueta = ({ tom = 'neutro', children }: { tom?: Tom; children: ReactNode }) => <span className={`etiqueta ${tom}`}>{children}</span>
export const Cartao = ({ titulo, acoes, children, className = '' }: { titulo?: ReactNode; acoes?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`cartao ${className}`}>
    {(titulo || acoes) && <header className="cartao-topo">{titulo && <h2>{titulo}</h2>}{acoes && <div className="linha">{acoes}</div>}</header>}
    {children}
  </section>
)
export const Vazio = ({ titulo, children }: { titulo: string; children?: ReactNode }) => <div className="vazio"><strong>{titulo}</strong>{children && <div>{children}</div>}</div>
export const Carregando = () => <div className="carregando" role="status">Carregando…</div>
export const Indicador = ({ rotulo, valor, detalhe }: { rotulo: string; valor: ReactNode; detalhe?: string }) => (
  <div className="indicador"><span>{rotulo}</span><strong>{valor}</strong>{detalhe && <small>{detalhe}</small>}</div>
)
/** Barras horizontais: cada uma traz nome e valor, então dispensa legenda. */
export function Barras({ itens, formatar = String, rotulo }: { itens: { nome: string; valor: number }[]; formatar?: (n: number) => string; rotulo: string }) {
  const max = Math.max(1, ...itens.map((i) => i.valor))
  if (!itens.length) return <Vazio titulo="Ainda não há dados para o gráfico." />
  return (
    <ul className="barras" aria-label={rotulo}>
      {itens.map((i) => <li key={i.nome}><span>{i.nome}</span><b>{formatar(i.valor)}</b><i style={{ width: `${(i.valor / max) * 100}%` }} /></li>)}
    </ul>
  )
}

export interface Coluna<T> { titulo: string; celula: (item: T) => ReactNode; direita?: boolean }
/** No celular, cada linha vira um cartão com os títulos das colunas. */
export function Tabela<T extends { id: string }>({ itens, colunas, acoes, vazio, rotulo }:
  { itens: T[]; colunas: Coluna<T>[]; acoes?: (i: T) => ReactNode; vazio: string; rotulo: string }) {
  const [limite, setLimite] = useState(25)
  if (!itens.length) return <Vazio titulo={vazio} />
  return (<>
    <table className="tabela" aria-label={rotulo}>
      <thead><tr>{colunas.map((c) => <th key={c.titulo} className={c.direita ? 'direita' : ''}>{c.titulo}</th>)}{acoes && <th><span className="so-leitor">Ações</span></th>}</tr></thead>
      <tbody>{itens.slice(0, limite).map((i) => (
        <tr key={i.id}>
          {colunas.map((c) => <td key={c.titulo} data-titulo={c.titulo} className={c.direita ? 'direita' : ''}>{c.celula(i)}</td>)}
          {acoes && <td className="acoes"><div className="linha">{acoes(i)}</div></td>}
        </tr>
      ))}</tbody>
    </table>
    {itens.length > limite && <Botao variante="secundario" onClick={() => setLimite(limite + 50)}>Mostrar mais ({itens.length - limite})</Botao>}
  </>)
}

export function Modal({ titulo, aoFechar, children, largo }: { titulo: string; aoFechar: () => void; children: ReactNode; largo?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close() }, [])
  return (
    <dialog ref={ref} className={largo ? 'modal largo' : 'modal'} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <header><h2 id={id}>{titulo}</h2><button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar}>×</button></header>
      {children}
    </dialog>
  )
}
export function Confirmar({ titulo, children, acao, perigo = true, ocupado, aoConfirmar, aoFechar }:
  { titulo: string; children: ReactNode; acao: string; perigo?: boolean; ocupado?: boolean; aoConfirmar: () => void; aoFechar: () => void }) {
  return (
    <Modal titulo={titulo} aoFechar={aoFechar}>
      <div>{children}</div>
      <footer className="linha fim"><Botao variante="secundario" onClick={aoFechar}>Voltar</Botao>
        <Botao variante={perigo ? 'perigo' : 'primario'} ocupado={ocupado} onClick={aoConfirmar}>{acao}</Botao></footer>
    </Modal>
  )
}

export function Marca({ className = '' }: { className?: string }) {
  const { config } = useApp()
  return <span className={`marca ${className}`}><img src={import.meta.env.BASE_URL + config.logo} alt="" width="40" height="40" /><span>{config.nome}</span></span>
}
