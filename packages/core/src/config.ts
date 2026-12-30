export interface Cores {
  fundo: string; superficie: string; texto: string; suave: string; borda: string
  primaria: string; sobrePrimaria: string; destaque: string; sobreDestaque: string
}
/** Tudo o que muda de um cliente para outro. Cada sistema tem o seu em cliente.config.ts. */
export interface ConfigCliente<Modulo extends string = string, Texto extends string = string> {
  /** Identificador curto; também separa os dados salvos no navegador. */
  id: string
  nome: string
  slogan: string
  descricao: string
  /** Nome do arquivo de logo na pasta public (SVG ou PNG). Também é o ícone da aba. */
  logo: string
  cores: Cores
  fontes: { titulo: string; texto: string }
  raio: string
  /** Deixe vazio o que não existir: o site esconde o item. */
  contatos: { telefone: string; whatsapp: string; email: string; endereco: string; horario: string }
  textos: Record<Texto, string>
  modulos: Record<Modulo, boolean>
  fuso: string
}
export const definirCliente = <M extends string, T extends string>(c: ConfigCliente<M, T>) => c

export function aplicarTema(c: ConfigCliente) {
  const s = document.documentElement.style
  for (const [k, v] of Object.entries(c.cores)) s.setProperty(`--${k}`, v)
  s.setProperty('--fonte-titulo', c.fontes.titulo)
  s.setProperty('--fonte-texto', c.fontes.texto)
  s.setProperty('--raio', c.raio)
}

function luminancia(hex: string) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
}
export function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m) as [number, number]
  return (x + 0.05) / (y + 0.05)
}
