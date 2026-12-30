// Junta as regras de negócio (@pf/dominio) às Functions em um só arquivo.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
await build({
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)), entryPoints: ['src/index.ts'], outfile: 'lib/index.js', bundle: true,
  platform: 'node', target: 'node22', format: 'esm', external: ['firebase-admin', 'firebase-functions', '@anthropic-ai/sdk'], sourcemap: true,
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})
