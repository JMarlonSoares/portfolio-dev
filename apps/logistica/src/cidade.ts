import type { Ponto } from '@pf/dominio'
import { mapa } from '../cliente.config'

/**
 * Cidade inventada, desenhada em metros. Fica no meio do Atlântico para não se confundir com nenhum lugar real.
 * As ruas formam uma grade inclinada: u cresce para leste e v para o norte.
 */
const [LARG, ALT, GIRO] = [250, 200, (12 * Math.PI) / 180]
const [cos, sen] = [Math.cos(GIRO), Math.sin(GIRO)]
const porLat = 111_195; const porLng = porLat * Math.cos((mapa.base.lat * Math.PI) / 180)
export const naGrade = (u: number, v: number): Ponto => ({ lat: mapa.base.lat + (u * sen + v * cos) / porLat, lng: mapa.base.lng + (u * cos - v * sen) / porLng })
const paraGrade = (p: Ponto) => { const x = (p.lng - mapa.base.lng) * porLng; const y = (p.lat - mapa.base.lat) * porLat; return { u: x * cos + y * sen, v: -x * sen + y * cos } }
/** Metade da largura e da altura do desenho, em metros. */
export const MEIO = { x: 2400, y: 1700 }
export const limites: [[number, number], [number, number]] = [[mapa.base.lat - MEIO.y / porLat, mapa.base.lng - MEIO.x / porLng], [mapa.base.lat + MEIO.y / porLat, mapa.base.lng + MEIO.x / porLng]]
export const dentro = (p: Ponto) => p.lat > limites[0][0] && p.lat < limites[1][0] && p.lng > limites[0][1] && p.lng < limites[1][1]

/** Caminho pelas ruas da cidade fictícia. */
export function caminho(a: Ponto, b: Ponto): Ponto[] {
  const [p, q] = [paraGrade(a), paraGrade(b)]
  const [ua, ub] = [Math.round(p.u / LARG) * LARG, Math.round(q.u / LARG) * LARG]
  const v = Math.round((p.v + q.v) / 2 / ALT) * ALT
  const pontos = [p, { u: ua, v: p.v }, ...(ua === ub ? [] : [{ u: ua, v }, { u: ub, v }]), { u: ub, v: q.v }, q]
  return pontos.map((x) => naGrade(x.u, x.v))
}

const ruas = ['Rua das Garças', 'Rua do Sabiá', 'Av. dos Ipês', 'Rua da Saíra', 'Rua do Tico-tico', 'Rua da Coruja', 'Av. do Mercado', 'Rua da Andorinha', 'Rua do Canário']
export function svgCidade(): string {
  let s = 41
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const blocos: string[] = []
  for (let i = -12; i < 12; i++) for (let j = -11; j < 11; j++) {
    const larga = (k: number) => (k % 4 === 0 ? 17 : 10)
    const x = i * LARG + larga(i); const y = -(j + 1) * ALT + larga(j + 1); const w = LARG - larga(i) - larga(i + 1); const h = ALT - larga(j) - larga(j + 1)
    if (j === 2) continue // canal
    const parque = (i >= 1 && i <= 2 && j === 0) || (i === -5 && j === -3) || (i === 5 && j === 4) || r() < 0.035
    blocos.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${parque ? '#b5dc8c' : r() < 0.2 ? '#f6e3a8' : '#fbeec4'}"/>`)
    if (parque) for (let k = 0; k < 9; k++) blocos.push(`<circle cx="${(x + 20 + r() * (w - 40)).toFixed()}" cy="${(y + 20 + r() * (h - 40)).toFixed()}" r="${(8 + r() * 8).toFixed()}" fill="#7dbb5c"/>`)
    else for (let k = 0; k < 4; k++) if (r() < 0.75) { const a = 34 + r() * 34; const b = 30 + r() * 30; blocos.push(`<rect x="${(x + 12 + (k % 2) * (w / 2)).toFixed()}" y="${(y + 12 + (k > 1 ? h / 2 : 0)).toFixed()}" width="${a.toFixed()}" height="${b.toFixed()}" rx="3" fill="#ecd48b"/>`) }
  }
  const canal = `<rect x="-3200" y="${-3 * ALT + 14}" width="6400" height="${ALT - 28}" fill="#8ed3ea"/>${Array.from({ length: 25 }, (_, i) => `<rect x="${(i - 12) * LARG - 10}" y="${-3 * ALT}" width="20" height="${ALT}" fill="#fff"/>`).join('')}`
  const nomes = ruas.map((n, i) => `<text x="${(i - 4) * LARG + 5}" y="60" transform="rotate(-90 ${(i - 4) * LARG + 5} 60)" font-size="14" fill="#69543f" font-family="'Lexend Variable'" letter-spacing="1">${n}</text>`).join('')
  return `<g transform="rotate(${-12})"><rect x="-3400" y="-2600" width="6800" height="5200" fill="#fff"/>${blocos.join('')}${canal}<text x="-560" y="${-2.5 * ALT + 7}" font-size="22" letter-spacing="8" fill="#245c70" font-family="'Lexend Variable'">CANAL DO MERGULHÃO</text>${nomes}</g>`
}
