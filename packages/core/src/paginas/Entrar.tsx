import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import type { Papel } from '@pf/dominio'
import { useApp, useTarefa } from '../contexto'
import { Botao, Campo, Carregando, Marca, Vazio } from '../ui/basicos'

type Modo = 'entrar' | 'cadastrar' | 'recuperar'
const inicioDe = (papel: Papel) => (papel === 'admin' ? '/painel' : papel === 'entregador' ? '/entregador' : '/conta')

export function PaginaEntrar({ inicio = inicioDe, permitirCadastro = true }: { inicio?: (p: Papel) => string; permitirCadastro?: boolean }) {
  const { backend, sessao } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [modo, setModo] = useState<Modo>('entrar')
  const [d, setD] = useState({ nome: '', email: '', senha: '' })
  const de = (useLocation().state as { de?: string } | null)?.de
  if (sessao === undefined) return <Carregando />
  if (sessao) return <Navigate to={de ?? inicio(sessao.papel)} replace />
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    void rodar(async () => {
      if (modo === 'entrar') await backend.auth.entrar(d.email, d.senha)
      else if (modo === 'cadastrar') await backend.auth.cadastrar(d)
      else { await backend.auth.recuperarSenha(d.email); setModo('entrar') }
    }, modo === 'recuperar' ? 'Se o e-mail tiver conta, o link chegará em instantes.' : undefined)
  }
  const mudar = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  return (
    <main className="entrar">
      <Link to="/" className="entrar-marca"><Marca /></Link>
      <div className="cartao">
        <h1>{modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Recuperar senha'}</h1>
        {backend.demo && modo === 'entrar' && (
          <div className="rapido">
            <p>Acesso rápido da demonstração, sem senha:</p>
            {backend.demo.contas.map((c) => (
              <Botao key={c.papel} variante="secundario" icone="pessoa" onClick={() => rodar(() => backend.demo!.entrarComo(c.papel))}>{c.rotulo}</Botao>
            ))}
            <p className="ou">ou use uma conta criada por você</p>
          </div>
        )}
        <form onSubmit={enviar}>
          {modo === 'cadastrar' && <Campo rotulo="Nome" autoComplete="name" required value={d.nome} onChange={mudar('nome')} />}
          <Campo rotulo="E-mail" type="email" autoComplete="email" required value={d.email} onChange={mudar('email')} />
          {modo !== 'recuperar' && <Campo rotulo="Senha" type="password" required minLength={modo === 'cadastrar' ? 8 : undefined}
            autoComplete={modo === 'cadastrar' ? 'new-password' : 'current-password'} value={d.senha} onChange={mudar('senha')}
            dica={modo === 'cadastrar' ? (backend.demo ? 'Mínimo de 8 caracteres. Fica só neste navegador: não use uma senha sua de verdade.' : 'Mínimo de 8 caracteres.') : undefined} />}
          <Botao type="submit" ocupado={ocupado}>{modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link'}</Botao>
        </form>
        <div className="linha">
          {modo !== 'entrar' && <Botao variante="discreto" onClick={() => setModo('entrar')}>Já tenho conta</Botao>}
          {modo === 'entrar' && permitirCadastro && <Botao variante="discreto" onClick={() => setModo('cadastrar')}>Criar conta</Botao>}
          {modo === 'entrar' && !backend.demo && <Botao variante="discreto" onClick={() => setModo('recuperar')}>Esqueci a senha</Botao>}
        </div>
      </div>
      <Link to="/">Voltar ao início</Link>
    </main>
  )
}

/** Protege a tela. A proteção dos dados é das regras do Firestore e das Functions. */
export function Exigir({ papel, children }: { papel?: Papel; children: ReactNode }) {
  const { sessao } = useApp()
  const local = useLocation()
  if (sessao === undefined) return <Carregando />
  if (!sessao) return <Navigate to="/entrar" state={{ de: local.pathname + local.search }} replace />
  if (papel && sessao.papel !== papel && sessao.papel !== 'admin') {
    return <main className="miolo"><Vazio titulo="Sua conta não tem acesso a esta área."><Link to="/">Voltar ao início</Link></Vazio></main>
  }
  return <>{children}</>
}
