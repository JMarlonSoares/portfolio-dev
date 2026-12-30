import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Doc, Filtro } from '@pf/dominio'
import type { Backend, Sessao } from './backend/tipos'
import type { ConfigCliente } from './config'

interface Valor {
  config: ConfigCliente; backend: Backend; sessao: Sessao | null | undefined
  avisar: (texto: string, tipo?: 'ok' | 'erro') => void
}
const Ctx = createContext<Valor | null>(null)
export const useApp = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp fora do Provedor')
  return v
}

export function Provedor({ config, backend, children }: { config: ConfigCliente; backend: Backend; children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>()
  const [aviso, setAviso] = useState<{ texto: string; tipo: 'ok' | 'erro'; n: number } | null>(null)
  const n = useRef(0)
  useEffect(() => backend.auth.observar(setSessao), [backend])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), aviso.tipo === 'erro' ? 7000 : 4000)
    return () => clearTimeout(t)
  }, [aviso])
  const avisar = useCallback((texto: string, tipo: 'ok' | 'erro' = 'ok') => setAviso({ texto, tipo, n: ++n.current }), [])
  const valor = useMemo(() => ({ config, backend, sessao, avisar }), [config, backend, sessao, avisar])
  return (
    <Ctx.Provider value={valor}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {aviso && <div key={aviso.n} className={`aviso aviso-${aviso.tipo}`}>{aviso.texto}
          <button type="button" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button></div>}
      </div>
    </Ctx.Provider>
  )
}

export function useColecao<T extends Doc>(colecao: string, filtros: Filtro[] = [], ligado = true) {
  const { backend, sessao } = useApp()
  const chave = JSON.stringify([colecao, filtros, ligado, sessao?.uid])
  const [r, setR] = useState<{ chave: string; itens: T[]; erro: string | null }>({ chave: '', itens: [], erro: null })
  useEffect(() => {
    if (!ligado) return
    return backend.dados.observar<T>(colecao, filtros,
      (itens) => setR({ chave, itens, erro: null }),
      (e) => setR({ chave, itens: [], erro: e.message }))
    // A chave resume coleção, filtros e sessão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, chave])
  return { itens: r.itens, erro: r.erro, carregando: ligado && r.chave !== chave }
}

/** Executa algo assíncrono, controla o estado "ocupado" e mostra o erro ao usuário. */
export function useTarefa() {
  const { avisar } = useApp()
  const [ocupado, setOcupado] = useState(false)
  const trava = useRef(false)
  const rodar = useCallback(async <T,>(f: () => Promise<T>, sucesso?: string): Promise<T | undefined> => {
    if (trava.current) return undefined
    trava.current = true
    setOcupado(true)
    try {
      const r = await f()
      if (sucesso) avisar(sucesso)
      return r
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Algo deu errado.', 'erro')
      return undefined
    } finally { trava.current = false; setOcupado(false) }
  }, [avisar])
  return { ocupado, rodar }
}
