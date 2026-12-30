// npm run dev agenda
import { spawn } from 'node:child_process'
import { apps, raiz } from './apps.mjs'
const app = process.argv[2]
if (!apps.includes(app)) { console.error(`Escolha um sistema: ${apps.join(', ')}`); process.exit(1) }
spawn('npx', ['vite', '--config', `apps/${app}/vite.config.ts`], { cwd: raiz, stdio: 'inherit' }).on('exit', (c) => process.exit(c ?? 0))
