import { modosAtendimento, type Conversa, type Mensagem, type ModoAtendimento } from '@pf/dominio'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { defineBoolean, defineSecret, defineString } from 'firebase-functions/params'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { onRequest } from 'firebase-functions/v2/https'
import { adaptadorAnthropic } from './ia'
import { assinaturaValida, enviarTexto, extrairMensagens, processarEntrada, textoComOpcoes, type Entrada } from './whatsapp'

const token = defineSecret('WHATSAPP_TOKEN')
const segredoApp = defineSecret('WHATSAPP_APP_SECRET')
const verificacao = defineSecret('WHATSAPP_VERIFY_TOKEN')
const numeroId = defineString('WHATSAPP_NUMERO_ID', { default: '' })
const versao = defineString('META_GRAPH_VERSAO', { default: 'v24.0' })
const envioAtivo = defineBoolean('WHATSAPP_ENVIO_ATIVO', { default: false })
const modoPadrao = defineString('ATENDIMENTO_MODO', { default: 'regras' })
const fuso = defineString('FUSO', { default: 'America/Sao_Paulo' })
const comIA = process.env.IA_ATIVA === 'true'
const chaveIA = comIA ? defineSecret('IA_CHAVE') : null
const modeloIA = defineString('IA_MODELO', { default: '' })

/** Só confere, guarda e responde. O processamento fica em outra função, para a Meta não repetir o aviso por demora. */
export const webhookWhatsApp = onRequest({ secrets: [segredoApp, verificacao] }, async (req, res) => {
  if (req.method === 'GET') {
    const ok = req.query['hub.mode'] === 'subscribe' && verificacao.value() !== '' && req.query['hub.verify_token'] === verificacao.value()
    res.status(ok ? 200 : 403).type('text/plain').send(ok ? String(req.query['hub.challenge'] ?? '') : 'Recusado')
    return
  }
  if (req.method !== 'POST') { res.sendStatus(405); return }
  if (!assinaturaValida(req.rawBody, req.get('x-hub-signature-256'), segredoApp.value())) { res.sendStatus(401); return }
  const db = getFirestore()
  try {
    await Promise.all(extrairMensagens(req.body).map(async (m) => {
      try { await db.collection('entradas').doc(m.id).create({ ...m, processada: false }) } catch (e) { if ((e as { code?: number }).code !== 6) throw e /* 6: já recebida */ }
    }))
    res.sendStatus(200)
  } catch (e) { logger.error('Falha ao guardar mensagem', { erro: String(e) }); res.sendStatus(500) }
})

export const processarMensagem = onDocumentCreated({ document: 'entradas/{id}', secrets: chaveIA ? [chaveIA] : [], retry: true }, async (ev) => {
  const e = ev.data?.data() as (Entrada & { processada?: boolean }) | undefined
  if (!e || e.processada) return
  const modo = (modosAtendimento as readonly string[]).includes(modoPadrao.value()) ? (modoPadrao.value() as ModoAtendimento) : 'regras'
  await processarEntrada(getFirestore(), { ...e, id: ev.params.id }, {
    modoPadrao: modo, fuso: fuso.value(), ia: chaveIA && modeloIA.value() ? adaptadorAnthropic(chaveIA.value(), modeloIA.value()) : undefined,
    aoFalharIA: (erro) => logger.warn('IA indisponível; usando palavras-chave', { erro: erro instanceof Error ? erro.message : String(erro) }),
  })
})

/** Envia o que o bot, a IA ou a equipe escreveram. Desligado até WHATSAPP_ENVIO_ATIVO=true. */
export const enviarMensagem = onDocumentCreated({ document: 'mensagens/{id}', secrets: [token] }, async (ev) => {
  const m = ev.data?.data() as Mensagem | undefined
  if (!m || !['bot', 'ia', 'humano'].includes(m.autor) || !m.conversaId.startsWith('wa_')) return
  if (!envioAtivo.value()) { await ev.data!.ref.update({ envio: 'desligado' }); return }
  const c = (await getFirestore().collection('conversas').doc(m.conversaId).get()).data() as Conversa | undefined
  if (c?.canal !== 'whatsapp') return
  try {
    await enviarTexto({ versao: versao.value(), numeroId: numeroId.value(), token: token.value(), para: m.conversaId.slice(3), texto: textoComOpcoes(m) })
    await ev.data!.ref.update({ envio: 'enviado' })
  } catch (e) { logger.error('Falha no envio', { erro: e instanceof Error ? e.message : String(e) }); await ev.data!.ref.update({ envio: 'falhou' }) }
})
