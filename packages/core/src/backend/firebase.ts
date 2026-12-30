import { ErroNegocio, esquemas, mensagemZod, type CodigoErro, type Doc, type Papel } from '@pf/dominio'
import { FirebaseError, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword, getAuth, connectAuthEmulator, onIdTokenChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile,
} from 'firebase/auth'
import {
  addDoc, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, onSnapshot, query, setDoc, where,
} from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import type { Backend } from './tipos'

const mensagens: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail.',
  'auth/weak-password': 'A senha precisa de pelo menos 8 caracteres.',
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
  'permission-denied': 'Você não tem permissão para fazer isso.',
  unavailable: 'Sem conexão com o servidor. Tente de novo.',
}
const traduzir = (e: unknown): Error => {
  if (e instanceof ErroNegocio) return e
  if (e instanceof FirebaseError) {
    const d = (e as FirebaseError & { details?: { codigo?: CodigoErro } }).details
    if (d?.codigo) return new ErroNegocio(d.codigo, e.message)
    return new Error(mensagens[e.code] ?? 'Não foi possível concluir. Tente de novo.')
  }
  return new Error('Não foi possível concluir. Tente de novo.')
}
const tentar = async <T>(f: () => Promise<T>) => { try { return await f() } catch (e) { throw traduzir(e) } }

const validar = (colecao: string, dados: object) => {
  const esquema = esquemas[colecao]
  if (!esquema) throw new ErroNegocio('permissao', 'Este registro só muda por uma ação do sistema.')
  const r = esquema.safeParse(dados)
  if (!r.success) throw new ErroNegocio('entrada', mensagemZod(r.error))
  return r.data as object
}

export function criarBackendFirebase(): Backend {
  const env = import.meta.env
  // Estes valores identificam o projeto e são públicos por natureza; quem protege os dados são as regras.
  if (!env.VITE_FIREBASE_PROJECT_ID) throw new Error('Modo produção sem Firebase configurado. Veja .env.example.')
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID,
  })
  const auth = getAuth(app)
  const db = getFirestore(app)
  const functions = getFunctions(app, env.VITE_FIREBASE_REGIAO || 'southamerica-east1')
  if (env.VITE_FIREBASE_EMULADOR === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  }
  return {
    modo: 'producao',
    dados: {
      observar<T extends Doc>(colecao: string, filtros: [string, '==' | '>=' | '<=' | 'array-contains', unknown][], aoMudar: (i: T[]) => void, aoFalhar: (e: Error) => void) {
        return onSnapshot(
          query(collection(db, colecao), ...filtros.map(([c, o, v]) => where(c, o, v))),
          (s) => aoMudar(s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)),
          (e) => aoFalhar(traduzir(e)),
        )
      },
      criar: (c, dados) => tentar(async () => (await addDoc(collection(db, c), validar(c, dados))).id),
      atualizar: (c, id, dados) => tentar(async () => {
        const ref = doc(db, c, id)
        const atual = await getDoc(ref)
        if (!atual.exists()) throw new ErroNegocio('nao_encontrado', 'Registro não encontrado.')
        await setDoc(ref, validar(c, { ...atual.data(), ...dados }))
      }),
      excluir: (c, id) => tentar(() => deleteDoc(doc(db, c, id))),
    },
    auth: {
      observar: (f) => onIdTokenChanged(auth, async (u) => {
        if (!u) return f(null)
        try {
          const t = await u.getIdTokenResult()
          const papel = (['admin', 'entregador'].includes(String(t.claims.papel)) ? t.claims.papel : 'cliente') as Papel
          f({ uid: u.uid, papel, nome: u.displayName || u.email || 'Usuário', email: u.email ?? '', emailVerificado: u.emailVerified })
        } catch { f(null) }
      }),
      entrar: (e, s) => tentar(async () => { await signInWithEmailAndPassword(auth, e.trim(), s) }),
      cadastrar: ({ nome, email, senha }) => tentar(async () => {
        if (senha.length < 8) throw new ErroNegocio('entrada', 'A senha precisa de pelo menos 8 caracteres.')
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), senha)
        await updateProfile(user, { displayName: nome.trim().slice(0, 100) })
        await user.getIdToken(true)
        await sendEmailVerification(user)
      }),
      recuperarSenha: (e) => tentar(() => sendPasswordResetEmail(auth, e.trim())),
      sair: () => tentar(() => signOut(auth)),
    },
    executar: (nome, dados) => tentar(async () => (await httpsCallable(functions, 'executar')({ nome, dados })).data as never),
  }
}
