import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'

// Fica fora de index.ts: o Firebase percorre tudo o que index.ts exporta e trava se achar a conexão do banco.
initializeApp()
export const db = getFirestore()
db.settings({ ignoreUndefinedProperties: true })
setGlobalOptions({ region: 'southamerica-east1', maxInstances: 10 })
