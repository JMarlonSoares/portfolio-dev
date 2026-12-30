import { distanciaTotal, otimizarRota, type Entrega, type Ponto } from '@pf/dominio'
import { Botao, Etiqueta, useApp, useTarefa, type Tom } from '@pf/core'
import { nomesEntrega, type SituacaoEntrega } from '@pf/dominio'
import { mapa } from '../cliente.config'
import { quilometros } from './dados'

export const tom: Record<SituacaoEntrega, Tom> = { pendente: 'neutro', em_rota: 'info', entregue: 'bom', ocorrencia: 'ruim', cancelada: 'neutro' }
export const EtiquetaEntrega = ({ s }: { s: SituacaoEntrega }) => <Etiqueta tom={tom[s]}>{nomesEntrega[s]}</Etiqueta>
export const cores = ['#a83a0e', '#1f4fc4', '#7a2fb5', '#0f6b5c', '#9a1750', '#3f5a08']
export const quando = (iso: string) => { const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000)); return min < 1 ? 'agora' : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h` }

export function Paradas({ entregadorId, rota, inicio }: { entregadorId: string; rota: Entrega[]; inicio?: Ponto }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const partida = inicio ?? mapa.base
  const gravar = (l: Entrega[], msg?: string) => rodar(() => backend.executar('logistica.ordenar', { entregadorId, ids: l.map((e) => e.id) }), msg)
  const trocar = (i: number, d: 1 | -1) => { const l = [...rota]; [l[i], l[i + d]] = [l[i + d]!, l[i]!]; void gravar(l) }
  const antes = distanciaTotal(partida, rota)
  const melhor = () => { const l = otimizarRota(partida, rota); const ganho = antes - distanciaTotal(partida, l); void (ganho < 10 ? rodar(async () => {}, 'A ordem atual já é a mais curta que encontramos.') : gravar(l, `Rota ${quilometros(ganho)} mais curta em linha reta.`)) }
  return (
    <div className="pilha"><ol className="paradas">{rota.map((e, i) => <li key={e.id}><b className="num">{i + 1}</b><div><strong>{e.cliente}</strong><span>{e.endereco}</span></div>
      <div className="setas"><button type="button" aria-label={`Subir ${e.cliente}`} disabled={!i || ocupado} onClick={() => trocar(i, -1)}>↑</button><button type="button" aria-label={`Descer ${e.cliente}`} disabled={i === rota.length - 1 || ocupado} onClick={() => trocar(i, 1)}>↓</button></div></li>)}</ol>
      {rota.length > 1 && <div className="linha"><Botao variante="secundario" ocupado={ocupado} onClick={melhor}>Otimizar ordem</Botao><span className="suave">{quilometros(antes)} em linha reta</span></div>}</div>
  )
}
