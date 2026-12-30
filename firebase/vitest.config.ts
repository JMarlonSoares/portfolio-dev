import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { root: import.meta.dirname, include: ['testes/*.teste.ts'], environment: 'node', fileParallelism: false, testTimeout: 20_000 } })
