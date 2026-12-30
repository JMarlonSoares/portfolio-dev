import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { include: ['packages/**/*.teste.{ts,tsx}', 'apps/**/*.teste.{ts,tsx}', 'firebase/functions/**/*.teste.ts'], environment: 'happy-dom' } })
