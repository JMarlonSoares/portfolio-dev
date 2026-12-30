// Dá um papel a uma conta já criada. Uso, com credenciais do seu projeto (gcloud auth application-default login):
//   GOOGLE_CLOUD_PROJECT=meu-projeto node scripts/definir-papel.mjs pessoa@empresa.com admin
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
const [email, papel] = process.argv.slice(2)
if (!email || !['admin', 'cliente', 'entregador'].includes(papel)) { console.error('Uso: definir-papel.mjs <e-mail> <admin|cliente|entregador>'); process.exit(1) }
initializeApp()
const u = await getAuth().getUserByEmail(email)
await getAuth().setCustomUserClaims(u.uid, { papel })
console.log(`Pronto. ${papel} vale no próximo login. uid: ${u.uid}`)
