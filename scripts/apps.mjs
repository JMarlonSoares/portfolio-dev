import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export const raiz = fileURLToPath(new URL('../', import.meta.url))
export const apps = readdirSync(`${raiz}apps`).filter((a) => existsSync(`${raiz}apps/${a}/vite.config.ts`))
