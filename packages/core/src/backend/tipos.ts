import type { Ator, Doc, EntradaAcao, Filtro, NomeAcao, Papel, SaidaAcao } from '@pf/dominio'

export type Sessao = Ator
export interface Dados {
  observar<T extends Doc>(colecao: string, filtros: Filtro[], aoMudar: (itens: T[]) => void, aoFalhar: (e: Error) => void): () => void
  criar(colecao: string, dados: object): Promise<string>
  atualizar(colecao: string, id: string, dados: object): Promise<void>
  excluir(colecao: string, id: string): Promise<void>
}
export interface Autenticacao {
  observar(aoMudar: (s: Sessao | null) => void): () => void
  entrar(email: string, senha: string): Promise<void>
  cadastrar(d: { nome: string; email: string; senha: string }): Promise<void>
  recuperarSenha(email: string): Promise<void>
  sair(): Promise<void>
}
/** A mesma interface nos dois modos: as telas não sabem de onde vêm os dados. */
export interface Backend {
  modo: 'demo' | 'producao'
  dados: Dados
  auth: Autenticacao
  executar<N extends NomeAcao>(nome: N, dados: EntradaAcao<N>): Promise<SaidaAcao<N>>
  demo?: { contas: { papel: Papel; nome: string; rotulo: string }[]; entrarComo(papel: Papel): Promise<void>; restaurar(): void }
}
