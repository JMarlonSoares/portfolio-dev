// Procura chaves, senhas e arquivos .env nos arquivos atuais e em todo o histórico.
import { execFileSync } from 'node:child_process'
import { raiz } from './apps.mjs'
const git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 30 })
const padroes = [
  /AIza[\w-]{35}/, /sk-ant-[\w-]{20,}/, /\bsk-[A-Za-z0-9]{32,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_\w{30,}/, /\bEAA[A-Za-z0-9]{40,}/,
  /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /"private_key"\s*:/, /xox[abp]-[\w-]{20,}/, /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
  /[\w.+-]+@(gmail|hotmail|outlook|yahoo|icloud|live|uol|bol)\.com/i,
]
const achados = []
const verificar = (texto, origem) => texto.split('\n').forEach((l) => { for (const p of padroes) if (p.test(l) && !l.includes('scripts/segredos')) achados.push(`${origem}: ${p}`) })
const proibido = (n) => /(^|\/)\.env(\.|$)/.test(n) && !n.endsWith('.env.example') || /service-?account.*\.json$/i.test(n)
const nomes = new Set([...git('ls-files', '--cached', '--others', '--exclude-standard').split('\n'), ...git('log', '--all', '--name-only', '--format=').split('\n')])
for (const n of nomes) if (n && proibido(n)) achados.push(`arquivo proibido: ${n}`)
const linhas = (d) => d.split('\n').filter((l) => /^\+[^+]/.test(l)).join('\n')
const fora = ['--', '.', ':!package-lock.json', ':!scripts/segredos.mjs']
verificar(linhas(git('log', '--all', '-p', '--no-color', '--format=', ...fora)), 'histórico')
git('add', '-A', '--intent-to-add')
verificar(linhas(git('diff', 'HEAD', '--no-color', ...fora)), 'alterações atuais')
if (achados.length) { console.error([...new Set(achados)].join('\n')); process.exit(1) }
console.log('Nenhuma chave, senha, .env ou dado pessoal encontrado (arquivos e histórico).')
