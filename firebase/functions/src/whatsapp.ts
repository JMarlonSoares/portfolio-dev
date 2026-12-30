import { createHmac, timingSafeEqual } from 'node:crypto'
import { agoraLocal, novaConversa, receberMensagem, type Conversa, type Empresa, type Interpretacao, type Mensagem, type ModoAtendimento, type Servico } from '@pf/dominio'
import type { Firestore } from 'firebase-admin/firestore'
import { txFirestore } from './executar'
import type { AdaptadorIA } from './ia'

/** A Meta assina o corpo bruto com o segredo do aplicativo. */
export function assinaturaValida(corpo: Buffer | undefined, cabecalho: string | undefined, segredo: string) {
  if (!corpo || !cabecalho?.startsWith('sha256=') || !segredo) return false
  const esperado = createHmac('sha256', segredo).update(corpo).digest()
  const recebido = Buffer.from(cabecalho.slice(7), 'hex')
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado)
}
export interface Entrada { id: string; de: string; nome: string; texto: string }
interface Notificacao { entry?: { changes?: { value?: { contacts?: { wa_id?: string; profile?: { name?: string } }[]; messages?: { id?: string; from?: string; type?: string; text?: { body?: string }; button?: { text?: string } }[] } }[] }[] }
export function extrairMensagens(corpo: unknown): Entrada[] {
  const saida: Entrada[] = []
  for (const e of (corpo as Notificacao)?.entry ?? []) for (const c of e.changes ?? []) for (const m of c.value?.messages ?? []) {
    if (!m.id || !m.from || !/^\d{6,20}$/.test(m.from)) continue
    const texto = m.type === 'text' ? m.text?.body : m.type === 'button' ? m.button?.text : '[O cliente enviou um arquivo ou áudio]'
    if (!texto?.trim()) continue
    saida.push({ id: m.id.replace(/[^\w-]/g, '_').slice(0, 200), de: m.from, nome: (c.value?.contacts?.find((x) => x.wa_id === m.from)?.profile?.name ?? 'Cliente').slice(0, 60), texto: texto.slice(0, 1000) })
  }
  return saida
}

export async function processarEntrada(db: Firestore, e: Entrada, o: { ia?: AdaptadorIA; modoPadrao: ModoAtendimento; fuso: string; agora?: Date; aoFalharIA?: (erro: unknown) => void }) {
  const agora = o.agora ?? new Date()
  const idConversa = `wa_${e.de}`
  const ref = db.collection('entradas').doc(e.id)
  const atual = (await db.collection('conversas').doc(idConversa).get()).data() as Conversa | undefined
  let interpretacao: Interpretacao | undefined
  if (o.ia && (atual?.modo ?? o.modoPadrao) !== 'regras' && (atual?.atendimento ?? 'bot') === 'bot') {
    const [servicos, empresa, historico] = await Promise.all([
      db.collection('servicos').where('ativo', '==', true).get(), db.collection('empresa').doc('atendimento').get(),
      db.collection('mensagens').where('conversaId', '==', idConversa).orderBy('ordem', 'desc').limit(10).get(),
    ])
    try {
      interpretacao = await o.ia.interpretar({
        texto: e.texto, hoje: agoraLocal(agora, o.fuso).data, servicos: servicos.docs.map((d) => ({ ...d.data(), id: d.id }) as Servico),
        empresa: empresa.exists ? ({ ...empresa.data(), id: 'atendimento' } as Empresa) : null, historico: historico.docs.map((d) => d.data() as Mensagem).reverse(),
      })
    } catch (erro) { o.aoFalharIA?.(erro) /* segue com o intérprete por palavras-chave */ }
  }
  await db.runTransaction(async (t) => {
    // A Meta reenvia avisos: cada mensagem é processada uma vez.
    if ((await t.get(ref)).data()?.processada) return
    const tx = txFirestore(db, t)
    const conversa = (await tx.ler<Conversa>('conversas', idConversa)) ?? novaConversa(idConversa, { nome: e.nome, telefone: `+${e.de}`, canal: 'whatsapp', modo: o.modoPadrao }, agora)
    await receberMensagem({ tx, ator: null, agora, fuso: o.fuso, pagamentoTeste: false, simulador: false }, { conversa, texto: e.texto, ia: interpretacao })
    // Guarda só a marca, sem o conteúdo.
    t.set(ref, { processada: true, expiraEm: new Date(agora.getTime() + 7 * 86400_000) })
  })
}

export const textoComOpcoes = (m: Pick<Mensagem, 'texto' | 'opcoes'>) => [m.texto, ...m.opcoes.map((o, i) => `${i + 1}. ${o}`)].join('\n')
export async function enviarTexto(o: { versao: string; numeroId: string; token: string; para: string; texto: string }, buscar: typeof fetch = fetch) {
  const r = await buscar(`https://graph.facebook.com/${o.versao}/${o.numeroId}/messages`, {
    method: 'POST', headers: { authorization: `Bearer ${o.token}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ messaging_product: 'whatsapp', to: o.para, type: 'text', text: { body: o.texto.slice(0, 4096) } }),
  })
  if (!r.ok) throw new Error(`Meta respondeu ${r.status}`)
}
