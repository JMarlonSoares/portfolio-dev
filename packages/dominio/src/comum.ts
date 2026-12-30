import { z } from 'zod'
import { acao, exigir, falhar, zEmail, zEmailOpcional, zId, zOpcional, zTelefone, zTelefoneOpcional, zTexto, type Doc } from './base'

export const esquemaCliente = z.object({
  nome: zTexto('Nome', 100, 2),
  telefone: zTelefone,
  email: zEmailOpcional,
  observacoes: zOpcional('Observações', 500),
  criadoEm: z.string().max(40),
})
export type Cliente = z.output<typeof esquemaCliente> & Doc

export const situacoesContato = ['novo', 'em_andamento', 'concluido'] as const
export interface Contato extends Doc {
  nome: string; email: string; telefone: string; assunto: string; mensagem: string
  situacao: (typeof situacoesContato)[number]; criadoEm: string
}
export const esquemaContato = z.object({
  nome: zTexto('Nome', 100, 2),
  email: zEmail,
  telefone: zTelefoneOpcional,
  assunto: zTexto('Assunto', 80),
  mensagem: zTexto('Mensagem', 1500, 10),
  consentimento: z.literal(true, { error: 'Autorize o contato para enviar a mensagem.' }),
  /** Armadilha para robôs: pessoas não veem este campo. */
  site: z.string().max(200).default(''),
})

export const acoesComuns = {
  'site.enviarContato': acao('publico', esquemaContato, async ({ tx, agora }, d) => {
    if (d.site) return { ok: true }
    const { consentimento: _c, site: _s, ...dados } = d
    tx.gravar<Contato>('contatos', { id: tx.novoId(), ...dados, situacao: 'novo', criadoEm: agora.toISOString() })
    return { ok: true }
  }),
  'site.mudarSituacao': acao('admin', z.object({ id: zId, situacao: z.enum(situacoesContato) }), async ({ tx }, { id, situacao }) => {
    tx.gravar('contatos', { ...(await exigir<Contato>(tx, 'contatos', id, 'Mensagem')), situacao })
    return { ok: true }
  }),
  'site.excluirContato': acao('admin', z.object({ id: zId }), async ({ tx }, { id }) => { tx.apagar('contatos', id); return { ok: true } }),
  'clientes.excluir': acao('admin', z.object({ id: zId }), async ({ tx }, { id }) => {
    const usos = [
      ...(await tx.listar('veiculos', [['clienteId', '==', id]])),
      ...(await tx.listar('orcamentos', [['clienteId', '==', id]])),
      ...(await tx.listar('ordens', [['clienteId', '==', id]])),
    ]
    if (usos.length) falhar('regra', 'Este cliente tem veículos, orçamentos ou ordens. Exclua ou transfira esses registros antes.')
    tx.apagar('clientes', id)
    return { ok: true }
  }),
}
