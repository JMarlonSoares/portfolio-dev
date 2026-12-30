import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Cotacao, OpcaoFrete } from '@pf/dominio'
import { useApp } from '@pf/core'

export interface Linha { produtoId: string; variacaoId: string; quantidade: number }
interface Estado { linhas: Linha[]; cep: string; cupom: string; frete: OpcaoFrete['id'] }
const vazio: Estado = { linhas: [], cep: '', cupom: '', frete: 'economico' }
const chave = 'loja:carrinho'
const ler = (): Estado => {
  try {
    const e = JSON.parse(localStorage.getItem(chave) ?? 'null') as Partial<Estado> | null
    const linhas = Array.isArray(e?.linhas) ? e.linhas.filter((l) => typeof l?.produtoId === 'string' && typeof l.variacaoId === 'string' && Number.isInteger(l.quantidade) && l.quantidade > 0) : []
    return { linhas, cep: typeof e?.cep === 'string' ? e.cep : '', cupom: typeof e?.cupom === 'string' ? e.cupom : '', frete: e?.frete === 'expresso' ? 'expresso' : 'economico' }
  } catch { return vazio }
}
const Ctx = createContext<{ estado: Estado; mudar: (e: Partial<Estado>) => void; quantidade: number; por: (l: Omit<Linha, 'quantidade'>, q: number, somar?: boolean) => void; limpar: () => void } | null>(null)
export function Carrinho({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState(ler)
  useEffect(() => { try { localStorage.setItem(chave, JSON.stringify(estado)) } catch { /* sem armazenamento: vale até fechar a aba */ } }, [estado])
  const mudar = useCallback((x: Partial<Estado>) => setEstado((e) => ({ ...e, ...x })), [])
  const por = useCallback((l: Omit<Linha, 'quantidade'>, q: number, somar = false) => setEstado((e) => {
    const igual = (x: Linha) => x.produtoId === l.produtoId && x.variacaoId === l.variacaoId
    const nova = Math.min(50, q + (somar ? e.linhas.find(igual)?.quantidade ?? 0 : 0))
    return { ...e, linhas: nova <= 0 ? e.linhas.filter((x) => !igual(x)) : e.linhas.some(igual) ? e.linhas.map((x) => (igual(x) ? { ...x, quantidade: nova } : x)) : [...e.linhas, { ...l, quantidade: nova }] }
  }), [])
  const limpar = useCallback(() => setEstado((e) => ({ ...vazio, cep: e.cep })), [])
  const v = useMemo(() => ({ estado, mudar, por, limpar, quantidade: estado.linhas.reduce((s, l) => s + l.quantidade, 0) }), [estado, mudar, por, limpar])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
export const useCarrinho = () => { const v = useContext(Ctx); if (!v) throw new Error('Carrinho fora do provedor'); return v }

/** Pede ao sistema o preço atual sempre que o carrinho muda. */
export function useCotacao(cep: string, versao = 0) {
  const { backend } = useApp()
  const { estado } = useCarrinho()
  const limpo = cep.replace(/\D/g, '')
  const pedido = JSON.stringify({ itens: estado.linhas, cep: limpo.length === 8 ? limpo : '', cupom: estado.cupom, frete: estado.frete })
  const [r, setR] = useState<{ pedido: string; c: Cotacao | null; erro: string }>({ pedido: '', c: null, erro: '' })
  const vez = useRef(0)
  useEffect(() => {
    const n = ++vez.current
    const d = JSON.parse(pedido) as Estado & { itens: Linha[] }
    if (!d.itens.length) { setR({ pedido, c: null, erro: '' }); return }
    backend.executar('loja.cotar', d).then((c) => { if (n === vez.current) setR({ pedido, c, erro: '' }) }, (e: Error) => { if (n === vez.current) setR({ pedido, c: null, erro: e.message }) })
  }, [backend, pedido, versao])
  return { cotacao: r.c, erro: r.erro, atualizando: r.pedido !== pedido }
}
