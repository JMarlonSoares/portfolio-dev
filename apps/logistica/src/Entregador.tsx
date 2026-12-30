import { useEffect, useRef, useState } from 'react'
import { VERSAO_CONSENTIMENTO, porOrdem, type Consentimento, type Entrega, type Entregador, type Posicao } from '@pf/dominio'
import { AreaTexto, Botao, Campo, Carregando, Modal, Selecao, Vazio, useApp, useColecao, useTarefa } from '@pf/core'
import { config } from '../cliente.config'
import { dentro } from './cidade'
import { PainelGps, useGps } from './gps'
import { Mapa, ficticio } from './Mapa'
import { EtiquetaEntrega, Paradas } from './Paradas'
import { Topo } from './Publico'

export function PaginaEntregador() {
  const { sessao } = useApp()
  const uid = sessao?.uid ?? '-'
  const eu = useColecao<Entregador>('entregadores', [['uid', '==', uid]])
  if (eu.carregando) return <Carregando />
  const e = eu.itens[0]
  return <><Topo /><main className="miolo entregador">{eu.erro ? <p className="erro">{eu.erro}</p> : e?.ativo ? <Rota eu={e} /> : <Vazio titulo="Sua conta ainda não está ligada a um entregador."><p>Peça para a central informar este código no seu cadastro: <strong className="uid">{uid}</strong></p></Vazio>}</main></>
}
function Rota({ eu }: { eu: Entregador }) {
  const { backend } = useApp()
  const { itens, carregando, erro } = useColecao<Entrega>('entregas', [['entregadorUid', '==', eu.uid]])
  const posicoes = useColecao<Posicao>('posicoes', [['uid', '==', eu.uid]])
  const { ocupado, rodar } = useTarefa()
  const [concluir, setConcluir] = useState<Entrega | null>(null); const [problema, setProblema] = useState<Entrega | null>(null)
  if (erro) return <p className="erro">{erro}</p>
  if (carregando) return <Carregando />
  const rota = itens.filter((e) => e.situacao === 'pendente' || e.situacao === 'em_rota').sort(porOrdem)
  const emRota = rota.filter((e) => e.situacao === 'em_rota'); const proxima = emRota[0]; const pendentes = rota.length - emRota.length
  const pos = posicoes.itens[0]; const fora = pos && ficticio && !dentro(pos)
  const feitas = itens.filter((e) => e.situacao === 'entregue' || e.situacao === 'ocorrencia').sort((a, b) => b.historico.at(-1)!.em.localeCompare(a.historico.at(-1)!.em)).slice(0, 10)
  return (
    <><header><h1>Olá, {eu.nome.split(' ')[0]}</h1><p>{rota.length ? `${rota.length} ${rota.length === 1 ? 'parada' : 'paradas'} pela frente` : 'Nenhuma parada aberta'}</p></header>
      <div className="coluna">
        {pendentes > 0 && <Botao className="grande" ocupado={ocupado} onClick={() => rodar(() => backend.executar('logistica.iniciarRota', {}), 'Rota iniciada. Boa viagem!')}>{emRota.length ? `Incluir ${pendentes} na rota` : 'Iniciar rota'}</Botao>}
        {proxima && <section className="proxima"><span>Próxima parada</span><h2>{proxima.cliente}</h2><p>{proxima.endereco}</p>{proxima.observacao && <p className="obs">{proxima.observacao}</p>}
          <div className="linha">{proxima.telefone && <a className="botao secundario" href={`tel:${proxima.telefone.replace(/\D/g, '')}`}>Ligar</a>}{!ficticio && <a className="botao secundario" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${proxima.lat},${proxima.lng}`}>Abrir navegação</a>}</div>
          <div className="linha acoes"><Botao onClick={() => setConcluir(proxima)}>Entregar</Botao><Botao variante="secundario" onClick={() => setProblema(proxima)}>Não consegui entregar</Botao></div></section>}
        {rota.length > 0 && <PainelGps entregador={eu} emRota={emRota.length > 0} podeReal={config.modulos.gpsReal && <GpsReal emRota={emRota.length > 0} />} />}{fora && <p className="nota">Sua posição real está fora da cidade fictícia, então não aparece neste mapa.</p>}</div>
      <div className="coluna">{rota.length > 0 && <Mapa rotulo="Mapa da rota" base enquadrar={rota.map((e) => e.id).sort().join()} pinos={rota.map((e, i) => ({ id: e.id, ponto: { lat: e.lat, lng: e.lng }, texto: String(i + 1), cor: i ? '#69543f' : '#a83a0e', dica: e.cliente }))} rotas={[{ cor: '#a83a0e', pontos: [pos && !fora ? pos : { lat: rota[0]!.lat, lng: rota[0]!.lng }, ...rota].map(({ lat, lng }) => ({ lat, lng })) }]} veiculos={pos && !fora ? [{ id: eu.id, ponto: { lat: pos.lat, lng: pos.lng }, nome: 'Você', cor: '#a83a0e' }] : []} />}
        {rota.length > 0 && <section className="pilha"><h2>Paradas</h2><Paradas entregadorId={eu.id} rota={rota} inicio={pos && !fora ? pos : undefined} /></section>}
        {feitas.length > 0 && <section className="pilha"><h2>Encerradas</h2><ul className="encerradas">{feitas.map((e) => <li key={e.id}><span>{e.cliente}</span><EtiquetaEntrega s={e.situacao} /></li>)}</ul></section>}</div>
      {concluir && <Comprovar e={concluir} aoFechar={() => setConcluir(null)} />}{problema && <Problema e={problema} aoFechar={() => setProblema(null)} />}</>
  )
}
function GpsReal({ emRota }: { emRota: boolean }) {
  const { backend, sessao } = useApp(); const g = useGps(); const { ocupado, rodar } = useTarefa()
  const [pedir, setPedir] = useState(false); const { itens } = useColecao<Consentimento>('consentimentos', [['uid', '==', sessao?.uid ?? '-']]); const aceito = itens.some((c) => c.aceito && c.versao === VERSAO_CONSENTIMENTO)
  const consentir = async (sim: boolean) => { if (!sim) g.parar(); if (await rodar(() => backend.executar('logistica.consentir', { aceito: sim }), sim ? 'Localização autorizada.' : 'Autorização retirada. A posição foi apagada.')) { setPedir(false); if (sim) g.ligarReal() } }
  return (
    <>{g.real ? <Botao variante="secundario" onClick={g.parar}>Pausar localização real</Botao> : <Botao variante="secundario" disabled={!emRota} onClick={() => (aceito ? g.ligarReal() : setPedir(true))}>Usar minha localização real</Botao>}{aceito && <Botao variante="discreto" ocupado={ocupado} onClick={() => consentir(false)}>Retirar autorização</Botao>}
      {pedir && <Modal titulo="Usar sua localização?" aoFechar={() => setPedir(false)}><p>{config.textos.consentimento}</p>{backend.demo && <p className="nota">Nesta demonstração, a posição não sai do seu navegador.</p>}<footer className="linha fim"><Botao variante="secundario" onClick={() => setPedir(false)}>Agora não</Botao><Botao ocupado={ocupado} onClick={() => consentir(true)}>Autorizar</Botao></footer></Modal>}</>
  )
}
async function comprimir(arquivo: File): Promise<string> {
  const img = await createImageBitmap(arquivo).catch(() => { throw new Error('Não foi possível abrir esta imagem. Tente outra foto.') })
  for (const [lado, q] of [[1100, 0.7], [900, 0.6], [640, 0.5]] as const) {
    const f = Math.min(1, lado / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * f)); c.height = Math.max(1, Math.round(img.height * f))
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height)
    const url = c.toDataURL('image/jpeg', q); if (url.length < 440_000) return url
  }
  throw new Error('A foto é grande demais. Tente outra.')
}
function Comprovar({ e, aoFechar }: { e: Entrega; aoFechar: () => void }) {
  const { backend, avisar } = useApp(); const { ocupado, rodar } = useTarefa()
  const [nome, setNome] = useState(''); const [foto, setFoto] = useState(''); const [assinou, setAssinou] = useState(false)
  const tela = useRef<HTMLCanvasElement>(null); const traco = useRef(false)
  const limpar = () => { const c = tela.current!; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); setAssinou(false) }
  useEffect(limpar, [])
  const ponto = (ev: React.PointerEvent) => { const c = tela.current!; const r = c.getBoundingClientRect(); return [((ev.clientX - r.left) * c.width) / r.width, ((ev.clientY - r.top) * c.height) / r.height] as const }
  const digitado = () => { if (nome.trim().length < 3) { avisar('Preencha o nome de quem recebeu.', 'erro'); return } limpar(); const c = tela.current!; const x = c.getContext('2d')!; x.fillStyle = '#33200f'; x.font = 'italic 44px serif'; x.textAlign = 'center'; x.fillText(nome.trim(), c.width / 2, c.height / 2 + 14, c.width - 40); setAssinou(true) }
  const enviar = async () => { if (!assinou) { avisar('Falta a assinatura.', 'erro'); return } if (await rodar(() => backend.executar('logistica.concluir', { id: e.id, nome, assinatura: tela.current!.toDataURL('image/png'), foto }), 'Entrega concluída.')) aoFechar() }
  return (
    <Modal titulo="Comprovante de entrega" aoFechar={aoFechar}><form onSubmit={(x) => { x.preventDefault(); void enviar() }}><p>{e.cliente}, {e.endereco}</p><Campo rotulo="Quem recebeu" required minLength={3} maxLength={80} value={nome} onChange={(x) => setNome(x.target.value)} />
      <div className="assinatura"><span>Assinatura</span><canvas ref={tela} width={600} height={220} role="img" aria-label={assinou ? 'Assinatura preenchida' : 'Área para assinar'} onPointerDown={(x) => { x.currentTarget.setPointerCapture(x.pointerId); traco.current = true; const c = tela.current!.getContext('2d')!; c.beginPath(); c.moveTo(...ponto(x)); c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#33200f' }} onPointerMove={(x) => { if (!traco.current) return; const c = tela.current!.getContext('2d')!; c.lineTo(...ponto(x)); c.stroke(); setAssinou(true) }} onPointerUp={() => { traco.current = false }} onPointerCancel={() => { traco.current = false }} />
        <div className="linha"><Botao variante="discreto" onClick={limpar}>Limpar</Botao><Botao variante="discreto" onClick={digitado}>Usar o nome digitado</Botao></div></div>
      {config.modulos.foto && <Campo rotulo="Foto (opcional)" type="file" accept="image/*" capture="environment" onChange={async (x) => { const a = x.target.files?.[0]; if (!a) { setFoto(''); return } try { setFoto(await comprimir(a)) } catch (er) { setFoto(''); avisar((er as Error).message, 'erro') } }} />}{foto && <img className="previa" src={foto} alt="Foto da entrega" />}
      <Botao type="submit" ocupado={ocupado}>Confirmar entrega</Botao></form></Modal>
  )
}
const motivos = ['Ninguém para receber', 'Endereço não encontrado', 'Recusada por quem recebeu', 'Outro motivo']
function Problema({ e, aoFechar }: { e: Entrega; aoFechar: () => void }) {
  const { backend } = useApp(); const { ocupado, rodar } = useTarefa(); const [m, setM] = useState(motivos[0]!); const [outro, setOutro] = useState('')
  return <Modal titulo="Não consegui entregar" aoFechar={aoFechar}><form onSubmit={async (x) => { x.preventDefault(); if (await rodar(() => backend.executar('logistica.ocorrencia', { id: e.id, motivo: m === motivos[3] ? outro : m }), 'Ocorrência registrada.')) aoFechar() }}><p>{e.cliente}, {e.endereco}</p><Selecao rotulo="Motivo" opcoes={motivos.map((x) => [x, x] as const)} value={m} onChange={(x) => setM(x.target.value)} />{m === motivos[3] && <AreaTexto rotulo="Conte o que houve" required minLength={3} maxLength={200} rows={2} value={outro} onChange={(x) => setOutro(x.target.value)} />}<Botao type="submit" ocupado={ocupado}>Registrar</Botao></form></Modal>
}
