import 'leaflet/dist/leaflet.css'
import * as L from 'leaflet'
import { useEffect, useRef } from 'react'
import type { Ponto } from '@pf/dominio'
import { mapa as cfg } from '../cliente.config'
import { MEIO, caminho, dentro, limites, svgCidade } from './cidade'

export const ficticio = !cfg.tiles
export const trajeto = (pontos: Ponto[]) => (ficticio ? pontos.slice(1).flatMap((p, i) => caminho(pontos[i]!, p)) : pontos)
export interface Pino { id: string; ponto: Ponto; texto: string; cor: string; dica?: string }
export interface Veiculo { id: string; ponto: Ponto; nome: string; cor: string }
interface Props { rotulo: string; pinos?: Pino[]; rotas?: { cor: string; pontos: Ponto[] }[]; veiculos?: Veiculo[]; base?: boolean; aoClicar?: (p: Ponto) => void; enquadrar?: string; className?: string }
const seguro = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const passaro = '<svg viewBox="0 0 40 40" width="26" height="26"><path d="M7 15q3-10 14-10 13 0 13 15 0 15-15 16-9 0-14 3 3-6 3-12z" fill="#ffd21f"/><path d="M7 15L1 13l6-4q12-7 23 2-6 5-13 5-6 0-10-1zM34 18q3 13-14 17 2-12 14-17z" fill="#4a2c14"/></svg>'

export function Mapa({ rotulo, pinos = [], rotas = [], veiculos = [], base, aoClicar, enquadrar = '', className = '' }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  const m = useRef<{ mapa: L.Map; camada: L.LayerGroup; veiculos: Map<string, L.Marker> } | null>(null)
  const clicar = useRef(aoClicar); clicar.current = aoClicar
  useEffect(() => {
    const mapa = L.map(caixa.current!, { center: cfg.base, zoom: cfg.zoom, minZoom: ficticio ? 13 : 3, maxZoom: 18, zoomSnap: 0.5, scrollWheelZoom: false, attributionControl: !ficticio, ...(ficticio && { maxBounds: limites, maxBoundsViscosity: 1 }) })
    if (ficticio) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', `${-MEIO.x} ${-MEIO.y} ${MEIO.x * 2} ${MEIO.y * 2}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = svgCidade()
      L.svgOverlay(svg, limites).addTo(mapa)
    } else L.tileLayer(cfg.tiles, { attribution: cfg.credito, maxZoom: 19 }).addTo(mapa)
    mapa.on('click', (e) => clicar.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }))
    for (const [a, t] of [['.leaflet-control-zoom-in', 'Aproximar'], ['.leaflet-control-zoom-out', 'Afastar']] as const) { const b = caixa.current!.querySelector(a); b?.setAttribute('aria-label', t); b?.setAttribute('title', t) }
    m.current = { mapa, camada: L.layerGroup().addTo(mapa), veiculos: new Map() }
    const o = new ResizeObserver(() => mapa.invalidateSize()); o.observe(caixa.current!)
    return () => { o.disconnect(); mapa.remove(); m.current = null }
  }, [])
  const chave = JSON.stringify([pinos, rotas, base])
  useEffect(() => {
    const c = m.current?.camada; if (!c) return
    c.clearLayers()
    for (const r of rotas) { const l = trajeto(r.pontos).map((p) => [p.lat, p.lng] as [number, number]); if (l.length > 1) { L.polyline(l, { color: '#fff', weight: 9, interactive: false }).addTo(c); L.polyline(l, { color: r.cor, weight: 5, interactive: false }).addTo(c) } }
    if (base) L.marker(cfg.base, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'pino-base', html: 'Base', iconSize: [52, 26] }) }).addTo(c)
    for (const p of pinos) { const k = L.marker(p.ponto, { keyboard: false, icon: L.divIcon({ className: 'pino', html: `<b style="background:${p.cor}">${seguro(p.texto)}</b>`, iconSize: [32, 40], iconAnchor: [16, 40] }) }).addTo(c); if (p.dica) k.bindTooltip(seguro(p.dica), { offset: [0, -36], direction: 'top' }) }
  }, [chave]) // eslint-disable-line react-hooks/exhaustive-deps
  const chaveV = JSON.stringify(veiculos)
  useEffect(() => {
    const e = m.current; if (!e) return
    for (const [id, k] of e.veiculos) if (!veiculos.some((v) => v.id === id)) { k.remove(); e.veiculos.delete(id) }
    for (const v of veiculos) {
      const k = e.veiculos.get(v.id)
      if (k) k.setLatLng(v.ponto)
      else e.veiculos.set(v.id, L.marker(v.ponto, { keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'veiculo', html: `<span style="border-color:${v.cor}">${passaro}</span>`, iconSize: [42, 42] }) }).bindTooltip(seguro(v.nome), { offset: [0, -20], direction: 'top' }).addTo(e.mapa))
    }
  }, [chaveV]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const e = m.current; if (!e) return
    const l = [...pinos.map((p) => p.ponto), ...veiculos.map((v) => v.ponto), ...(base ? [cfg.base] : [])].filter((p) => !ficticio || dentro(p))
    if (l.length > 1) e.mapa.fitBounds(L.latLngBounds(l.map((p) => [p.lat, p.lng])), { padding: [44, 44], maxZoom: 16.5, animate: false }); else if (l[0]) e.mapa.setView(l[0], 16, { animate: false })
  }, [enquadrar]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={`mapa ${className}`} role="region" aria-label={rotulo} ref={caixa} />
}
