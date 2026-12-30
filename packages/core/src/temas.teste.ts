import { expect, it } from 'vitest'
import { contraste, type ConfigCliente } from './config'

const configs = import.meta.glob<{ config: ConfigCliente }>('../../../apps/*/cliente.config.ts', { eager: true })
it.each(Object.values(configs).map((m) => [m.config.id, m.config] as const))('%s: cores com contraste de leitura (4,5:1)', (_id, { cores: c }) => {
  const pares: [string, string][] = [[c.texto, c.fundo], [c.texto, c.superficie], [c.suave, c.fundo], [c.suave, c.superficie], [c.primaria, c.superficie], [c.primaria, c.fundo], [c.sobrePrimaria, c.primaria], [c.sobreDestaque, c.destaque]]
  for (const [a, b] of pares) expect(contraste(a, b), `${a} sobre ${b}`).toBeGreaterThanOrEqual(4.5)
})
