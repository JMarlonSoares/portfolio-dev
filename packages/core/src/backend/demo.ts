import {
  acoes, ErroNegocio, esquemas, exclusaoPorAcao, falhar, mensagemZod, rodarAcao, zEmail, zTexto,
  type Acao, type Ator, type Doc, type Filtro, type Papel, type Tx,
} from '@pf/dominio'
import type { Backend, Sessao } from './tipos'

export type Banco = Record<string, Record<string, Doc>>
export interface Semente {
  /** Mude ao alterar a semente: navegadores com dados antigos recomeçam do zero. */
  versao: number
  contas: (Omit<Ator, 'emailVerificado'> & { rotulo: string })[]
  criar(agora: Date): Record<string, Doc[]>
}
interface ContaDemo extends Ator { sal?: string; resumo?: string }
interface Estado { versao: number; banco: Banco; contas: ContaDemo[]; sessao: string | null }

export const passaFiltros = (doc: Doc, filtros: Filtro[] = []) => filtros.every(([campo, op, valor]) => {
  const v = (doc as unknown as Record<string, unknown>)[campo]
  if (op === '==') return v === valor
  if (op === 'array-contains') return Array.isArray(v) && v.includes(valor)
  if (typeof v !== typeof valor) return false
  return op === '>=' ? (v as string) >= (valor as string) : (v as string) <= (valor as string)
})
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('') + Date.now().toString(36)

/** Junta as gravações e só as aplica se a ação terminar. Repete a regra do Firestore: ler antes de gravar. */
export function criarTx(banco: Banco) {
  const pendentes: (() => void)[] = []
  const conferir = () => { if (pendentes.length) throw new Error('Transação: leia antes de gravar.') }
  const tx: Tx = {
    async ler(c, id) { conferir(); return structuredClone((banco[c]?.[id] ?? null) as never) },
    async listar(c, f) { conferir(); return structuredClone(Object.values(banco[c] ?? {}).filter((d) => passaFiltros(d, f)) as never) },
    gravar(c, doc) { const d = structuredClone(doc); pendentes.push(() => { (banco[c] ??= {})[d.id] = d }) },
    apagar(c, id) { pendentes.push(() => { delete banco[c]?.[id] }) },
    novoId,
  }
  return { tx, aplicar: () => pendentes.forEach((f) => f()) }
}

async function resumir(senha: string, sal: string) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 100_000, salt: new TextEncoder().encode(sal) }, chave, 256)
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function criarBackendDemo(idApp: string, semente: Semente, fuso: string): Backend {
  const chave = `portfolio-dev:${idApp}`
  const ouvintes = new Set<() => void>()
  let memoria: Estado | null = null

  const inicial = (): Estado => ({
    versao: semente.versao,
    banco: Object.fromEntries(Object.entries(semente.criar(new Date())).map(([c, docs]) => [c, Object.fromEntries(docs.map((d) => [d.id, d]))])),
    contas: semente.contas.map(({ rotulo: _r, ...c }) => ({ ...c, emailVerificado: true })),
    sessao: null,
  })
  const carregar = (): Estado => {
    if (memoria) return memoria
    try {
      const e = JSON.parse(localStorage.getItem(chave) ?? 'null') as Estado | null
      if (e?.versao === semente.versao && e.banco && Array.isArray(e.contas)) return (memoria = e)
    } catch { /* dados corrompidos ou navegador sem armazenamento: recomeça */ }
    memoria = inicial()
    salvar()
    return memoria
  }
  const salvar = () => {
    try { localStorage.setItem(chave, JSON.stringify(memoria)) } catch { /* sem espaço ou bloqueado: segue só na memória */ }
    ouvintes.forEach((f) => f())
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== chave && e.key !== null) return
    memoria = null
    carregar()
    ouvintes.forEach((f) => f())
  })

  const sessao = (): Sessao | null => {
    const e = carregar()
    const c = e.contas.find((x) => x.uid === e.sessao)
    return c ? { uid: c.uid, papel: c.papel, nome: c.nome, email: c.email, emailVerificado: true } : null
  }
  const ouvir = (f: () => void) => { ouvintes.add(f); f(); return () => { ouvintes.delete(f) } }
  const soAdmin = () => { if (sessao()?.papel !== 'admin') falhar('permissao', 'Só o administrador pode fazer isso.') }
  const validar = (colecao: string, dados: object) => {
    const esquema = esquemas[colecao] ?? falhar('permissao', 'Este registro só muda por uma ação do sistema.')
    const r = esquema.safeParse(dados)
    if (!r.success) throw new ErroNegocio('entrada', mensagemZod(r.error))
    return r.data as object
  }

  let fila: Promise<unknown> = Promise.resolve()
  return {
    modo: 'demo',
    dados: {
      observar(colecao, filtros, aoMudar) {
        let antes = ''
        return ouvir(() => {
          const itens = Object.values(carregar().banco[colecao] ?? {}).filter((d) => passaFiltros(d, filtros))
          const agora = JSON.stringify(itens)
          if (agora !== antes) { antes = agora; aoMudar(JSON.parse(agora)) }
        })
      },
      async criar(colecao, dados) {
        soAdmin()
        const id = novoId()
        ;(carregar().banco[colecao] ??= {})[id] = { ...validar(colecao, dados), id }
        salvar()
        return id
      },
      async atualizar(colecao, id, dados) {
        soAdmin()
        const c = carregar().banco[colecao]
        const atual = c?.[id]
        if (!c || !atual) throw new ErroNegocio('nao_encontrado', 'Registro não encontrado.')
        const { id: _id, ...resto } = atual
        c[id] = { ...validar(colecao, { ...resto, ...dados }), id }
        salvar()
      },
      async excluir(colecao, id) {
        soAdmin()
        if (!esquemas[colecao] || exclusaoPorAcao.includes(colecao)) falhar('permissao', 'Este registro só muda por uma ação do sistema.')
        delete carregar().banco[colecao]?.[id]
        salvar()
      },
    },
    auth: {
      observar: (f) => { let antes = '-'; return ouvir(() => { const s = sessao(); const k = JSON.stringify(s); if (k !== antes) { antes = k; f(s) } }) },
      async entrar(email, senha) {
        const c = carregar().contas.find((x) => x.email === email.trim().toLowerCase())
        if (c && !c.sal) falhar('login', 'Esta é uma conta de demonstração: use os botões de acesso rápido.')
        if (!c?.sal || (await resumir(senha, c.sal)) !== c.resumo) throw new ErroNegocio('login', 'E-mail ou senha incorretos.')
        carregar().sessao = c.uid
        salvar()
      },
      async cadastrar({ nome, email, senha }) {
        const n = zTexto('Nome', 100, 2).safeParse(nome)
        if (!n.success) throw new ErroNegocio('entrada', mensagemZod(n.error))
        const m = zEmail.safeParse(email)
        if (!m.success) throw new ErroNegocio('entrada', mensagemZod(m.error))
        if (senha.length < 8) falhar('entrada', 'A senha precisa de pelo menos 8 caracteres.')
        if (carregar().contas.some((c) => c.email === m.data)) falhar('conflito', 'Já existe uma conta com este e-mail.')
        const sal = novoId()
        const uid = novoId()
        const resumo = await resumir(senha, sal)
        carregar().contas.push({ uid, papel: 'cliente', nome: n.data, email: m.data, emailVerificado: true, sal, resumo })
        carregar().sessao = uid
        salvar()
      },
      async recuperarSenha() { falhar('regra', 'Na demonstração nenhum e-mail é enviado. Use o acesso rápido ou crie outra conta.') },
      async sair() { carregar().sessao = null; salvar() },
    },
    executar(nome, dados) {
      // Uma ação por vez, como uma transação.
      const rodar = async () => {
        const banco = carregar().banco
        const { tx, aplicar } = criarTx(banco)
        const r = await rodarAcao(acoes[nome] as unknown as Acao, { tx, ator: sessao(), agora: new Date(), fuso, pagamentoTeste: true, simulador: true }, dados)
        aplicar()
        salvar()
        return r as never
      }
      const r = fila.then(rodar)
      fila = r.catch(() => {})
      return r
    },
    demo: {
      contas: semente.contas.map(({ papel, nome, rotulo }) => ({ papel, nome, rotulo })),
      async entrarComo(papel: Papel) {
        carregar().sessao = semente.contas.find((c) => c.papel === papel)?.uid ?? null
        salvar()
      },
      restaurar() { memoria = inicial(); salvar() },
    },
  }
}
