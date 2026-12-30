import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { metros, porOrdem, type Entrega, type Entregador, type Ponto, type Posicao } from '@pf/dominio'
import { useApp, useColecao } from '@pf/core'
import { mapa } from '../cliente.config'
import { caminho } from './cidade'

export interface Leitura { n: number; ok: boolean; texto: string }
interface Valor { simulando: string; simular: (entregadorId: string) => void; real: boolean; ligarReal: () => void; parar: () => void; leituras: Leitura[]; descartadas: number }
const Ctx = createContext<Valor | null>(null)
export const useGps = () => { const v = useContext(Ctx); if (!v) throw new Error('GPS fora do provedor'); return v }

const PASSO = 1500
/** Anda `m` metros por uma linha e devolve o novo ponto e o que falta. */
export function avancar(linha: Ponto[], m: number): Ponto[] {
  const r = [...linha]
  while (r.length > 1) {
    const d = metros(r[0]!, r[1]!)
    if (d > m) { const f = m / d; r[0] = { lat: r[0]!.lat + (r[1]!.lat - r[0]!.lat) * f, lng: r[0]!.lng + (r[1]!.lng - r[0]!.lng) * f }; return r }
    m -= d; r.shift()
  }
  return r
}

export function Gps({ children }: { children: ReactNode }) {
  const { backend, sessao, avisar } = useApp()
  const equipe = sessao?.papel === 'admin' || sessao?.papel === 'entregador'
  const [simulando, setSimulando] = useState(''); const [real, setReal] = useState(false)
  const [leituras, setLeituras] = useState<Leitura[]>([]); const [descartadas, setDescartadas] = useState(0)
  const ligado = equipe && (simulando !== '' || real)
  const entregas = useColecao<Entrega>('entregas', sessao?.papel === 'admin' ? [['entregadorId', '==', simulando || '-']] : [['entregadorUid', '==', sessao?.uid ?? '-']], ligado)
  const posicoes = useColecao<Posicao>('posicoes', sessao?.papel === 'admin' ? [] : [['uid', '==', sessao?.uid ?? '-']], ligado)
  const dados = useRef({ entregas: entregas.itens, posicoes: posicoes.itens }); dados.current = { entregas: entregas.itens, posicoes: posicoes.itens }
  const n = useRef(0)
  const parar = useCallback(() => { setSimulando(''); setReal(false) }, [])
  const anotar = useCallback((ok: boolean, texto: string) => { setLeituras((l) => [{ n: ++n.current, ok, texto }, ...l].slice(0, 5)); if (!ok) setDescartadas((d) => d + 1) }, [])
  useEffect(() => { if (!equipe) parar() }, [equipe, parar])
  const enviar = useCallback(async (p: Ponto, precisao: number, em: string, extra: { simulado?: boolean; entregadorId?: string }) => {
    const r = await backend.executar('logistica.posicao', { lat: p.lat, lng: p.lng, precisao, em, ...extra })
    anotar(r.aceita, r.aceita ? `Posição aceita, precisão de ${Math.round(precisao)} m.` : `Descartada: ${r.motivo}.`)
  }, [backend, anotar])

  // GPS simulado: segue a rota e, de vez em quando, inventa uma leitura ruim para mostrar o descarte.
  useEffect(() => {
    if (!simulando || !equipe) return
    let destino = ''; let linha: Ponto[] = []; let passo = 0; let vivo = true; let ocupado = false; let vazios = 0
    const tique = async () => {
      if (ocupado) return
      ocupado = true
      try {
        const proxima = dados.current.entregas.filter((e) => e.situacao === 'em_rota' && e.entregadorId === simulando).sort(porOrdem)[0]
        if (!proxima) { if (++vazios > 2) { setSimulando(''); avisar('Rota sem paradas abertas. A simulação parou.') } return }
        vazios = 0
        if (destino !== proxima.id) { const p = linha[0] ?? dados.current.posicoes.find((x) => x.id === simulando && x.simulado) ?? mapa.base; destino = proxima.id; linha = caminho(p, proxima) }
        passo++
        const aqui = linha[0]!
        if (passo % 6 === 0) { const imprecisa = passo % 12 === 0; await enviar({ lat: aqui.lat + (imprecisa ? 0.0008 : 0.012), lng: aqui.lng }, imprecisa ? 180 : 12, new Date().toISOString(), { simulado: true, entregadorId: simulando }); return }
        linha = avancar(linha, 42)
        await enviar(linha[0]!, 6 + (passo % 5) * 2, new Date().toISOString(), { simulado: true, entregadorId: simulando })
      } catch (e) { if (vivo) { setSimulando(''); avisar((e as Error).message, 'erro') } } finally { ocupado = false }
    }
    const t = setInterval(() => { void tique() }, PASSO)
    return () => { vivo = false; clearInterval(t) }
  }, [simulando, equipe, enviar, avisar])

  // GPS real: só liga depois do consentimento, e para quando a página fecha.
  useEffect(() => {
    if (!real || !equipe) return
    let ultimo = 0; let ocupado = false
    const id = navigator.geolocation.watchPosition(async ({ coords, timestamp }) => {
      if (ocupado || Date.now() - ultimo < 5000) return
      ocupado = true; ultimo = Date.now()
      try { await enviar({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy, new Date(timestamp).toISOString(), {}) } catch (e) { setReal(false); avisar((e as Error).message, 'erro') } finally { ocupado = false }
    }, (e) => { if (e.code === e.PERMISSION_DENIED) { setReal(false); avisar('O navegador bloqueou a localização. Libere nas permissões do site para usar.', 'erro') } else anotar(false, 'Sem sinal de localização agora.') }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [real, equipe, enviar, avisar, anotar])

  const v = useMemo<Valor>(() => ({
    simulando, real, leituras, descartadas, parar, simular: (id) => { setReal(false); setLeituras([]); setDescartadas(0); setSimulando(id) },
    ligarReal: () => { if (!navigator.geolocation) { avisar('Este navegador não oferece localização.', 'erro'); return } setSimulando(''); setLeituras([]); setDescartadas(0); setReal(true) },
  }), [simulando, real, leituras, descartadas, parar, avisar])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
export function PainelGps({ entregador, podeReal, emRota }: { entregador: Entregador; podeReal?: ReactNode; emRota: boolean }) {
  const { backend } = useApp(); const g = useGps()
  const ligado = g.simulando === entregador.id
  return (
    <section className="gps" aria-label="Localização"><div className="linha"><h3>Localização</h3>{(ligado || (podeReal && g.real)) && <span className="ao-vivo">{ligado ? 'GPS simulado' : 'GPS real'}</span>}</div>
      {!emRota && <p className="suave">Fica disponível com a rota em andamento.</p>}
      <div className="linha">{backend.demo && <button type="button" className={`botao ${ligado ? 'secundario' : 'primario'}`} disabled={!emRota && !ligado} onClick={() => (ligado ? g.parar() : g.simular(entregador.id))}>{ligado ? 'Parar simulação' : 'Simular GPS'}</button>}{podeReal}</div>
      {(ligado || (podeReal && g.real)) && <><ul className="leituras" aria-label="Últimas leituras">{g.leituras.map((l) => <li key={l.n} className={l.ok ? '' : 'ruim'}>{l.texto}</li>)}</ul><p className="suave">{g.descartadas} {g.descartadas === 1 ? 'leitura descartada' : 'leituras descartadas'}.</p></>}</section>
  )
}
