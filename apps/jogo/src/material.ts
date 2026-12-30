export interface Imagem { arquivo: string; descricao: string }
export interface MaterialJogo { nome: string; resumo: string; capa: Imagem | null; imagens: Imagem[]; video: string; link: { rotulo: string; endereco: string } | null; detalhes: { titulo: string; texto: string }[] }

/** Aceita só endereços https. Qualquer outra coisa é ignorada, para o botão nunca abrir algo inesperado. */
export function enderecoSeguro(t: string): string | null {
  try { const u = new URL(t.trim()); return u.protocol === 'https:' ? u.href : null } catch { return null }
}
export type Video = { tipo: 'youtube'; id: string } | { tipo: 'arquivo'; endereco: string }
export function lerVideo(t: string): Video | null {
  const v = t.trim()
  if (/^[\w][\w/.-]*\.(mp4|webm)$/i.test(v) && !v.includes('..')) return { tipo: 'arquivo', endereco: v }
  const seguro = enderecoSeguro(v); if (!seguro) return null
  const u = new URL(seguro); const casa = u.hostname.replace(/^(www|m)\./, '')
  const id = casa === 'youtu.be' ? u.pathname.slice(1) : casa === 'youtube.com' ? (u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? '') : ''
  if (/^[\w-]{11}$/.test(id)) return { tipo: 'youtube', id }
  return /\.(mp4|webm)$/i.test(u.pathname) ? { tipo: 'arquivo', endereco: u.href } : null
}
