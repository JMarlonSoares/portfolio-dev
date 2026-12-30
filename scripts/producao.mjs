// Compila em modo produção para dist-producao e testa no navegador contra os emuladores do Firebase. Nada sai da máquina.
import { spawnSync } from 'node:child_process'
import { raiz } from './apps.mjs'
const env = {
  ...process.env, PASTA_SAIDA: 'dist-producao', PORT: '4174', VITE_MODO: 'producao', VITE_FIREBASE_EMULADOR: 'true', VITE_FIREBASE_REGIAO: 'southamerica-east1',
  VITE_FIREBASE_API_KEY: 'emulador', VITE_FIREBASE_AUTH_DOMAIN: 'localhost', VITE_FIREBASE_PROJECT_ID: 'demo-portfolio', VITE_FIREBASE_APP_ID: 'emulador',
}
const rodar = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: raiz, env, stdio: 'inherit' }); if (r.status) process.exit(r.status) }
rodar('npm', ['run', 'build', '-w', '@pf/functions'])
rodar('node', ['scripts/build.mjs'])
rodar('npx', ['-y', 'firebase-tools@15.40.0', 'emulators:exec', '--config', 'firebase/firebase.json', '--only', 'auth,firestore,functions', '--project', 'demo-portfolio', 'npx playwright test --config firebase/producao.config.ts --trace off'])
