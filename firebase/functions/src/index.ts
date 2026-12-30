import { ErroNegocio, type Ator, type CodigoErro, type Papel } from '@pf/dominio'
import { logger } from 'firebase-functions'
import { defineBoolean, defineString } from 'firebase-functions/params'
import { HttpsError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { db } from './banco'
import { executarNoFirestore } from './executar'


const fuso = defineString('FUSO', { default: 'America/Sao_Paulo' })
/** Deixe false: o pagamento de teste nunca deve aprovar pedidos reais. */
const pagamentoTeste = defineBoolean('PAGAMENTO_TESTE', { default: false })

const codigos: Record<CodigoErro, FunctionsErrorCode> = {
  entrada: 'invalid-argument', login: 'unauthenticated', permissao: 'permission-denied', nao_encontrado: 'not-found',
  conflito: 'already-exists', regra: 'failed-precondition', limite: 'resource-exhausted',
}
export const executar = onCall(async (req) => {
  const { nome, dados } = (req.data ?? {}) as { nome?: unknown; dados?: unknown }
  const t = req.auth?.token
  const ator: Ator | null = t ? {
    uid: req.auth!.uid, papel: (['admin', 'entregador'].includes(String(t.papel)) ? t.papel : 'cliente') as Papel,
    nome: String(t.name ?? t.email ?? 'Usuário'), email: t.email ?? '', emailVerificado: t.email_verified === true,
  } : null
  try {
    return await executarNoFirestore(db, { nome: String(nome), dados, ator, ip: req.rawRequest.ip, pagamentoTeste: pagamentoTeste.value(), fuso: fuso.value() })
  } catch (e) {
    if (e instanceof ErroNegocio) throw new HttpsError(codigos[e.codigo], e.message, { codigo: e.codigo })
    logger.error('Falha na ação', { nome: String(nome).slice(0, 60), erro: e instanceof Error ? e.message : String(e) })
    throw new HttpsError('internal', 'Não foi possível concluir. Tente de novo.')
  }
})

// Só entram na publicação quando ligadas, para os outros sistemas não exigirem segredos da Meta.
// Com require, e não await import: o Firebase não carrega Functions com await no topo do arquivo.
const whatsapp = process.env.WHATSAPP_ATIVO === 'true' ? (require('./whatsapp-funcoes') as typeof import('./whatsapp-funcoes')) : null
export const webhookWhatsApp = whatsapp?.webhookWhatsApp
export const processarMensagem = whatsapp?.processarMensagem
export const enviarMensagem = whatsapp?.enviarMensagem
