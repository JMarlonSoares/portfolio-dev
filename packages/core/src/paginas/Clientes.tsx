import { useState, type FormEvent } from 'react'
import { semAcento, type Cliente } from '@pf/dominio'
import { useApp, useColecao, useTarefa } from '../contexto'
import { AreaTexto, Botao, Campo, Carregando, Cartao, Confirmar, Modal, Tabela } from '../ui/basicos'
import { Exportar } from '../ui/exportar'
import { Titulo } from './Painel'

export function FormCliente({ cliente, aoFechar, aoSalvar }: { cliente?: Cliente; aoFechar: () => void; aoSalvar?: (id: string) => void }) {
  const { backend } = useApp()
  const { ocupado, rodar } = useTarefa()
  const [d, setD] = useState({ nome: cliente?.nome ?? '', telefone: cliente?.telefone ?? '', email: cliente?.email ?? '', observacoes: cliente?.observacoes ?? '' })
  const mudar = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const id = await rodar(async () => {
      if (!cliente) return backend.dados.criar('clientes', { ...d, criadoEm: new Date().toISOString() })
      await backend.dados.atualizar('clientes', cliente.id, d)
      return cliente.id
    }, 'Cliente salvo.')
    if (id) { aoSalvar?.(id); aoFechar() }
  }
  return (
    <Modal titulo={cliente ? 'Editar cliente' : 'Novo cliente'} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        <Campo rotulo="Nome" required value={d.nome} onChange={mudar('nome')} />
        <Campo rotulo="Telefone" type="tel" required placeholder="(00) 90000-0000" value={d.telefone} onChange={mudar('telefone')} />
        <Campo rotulo="E-mail (opcional)" type="email" value={d.email} onChange={mudar('email')} />
        <AreaTexto rotulo="Observações (opcional)" value={d.observacoes} onChange={mudar('observacoes')} />
        <Botao type="submit" ocupado={ocupado}>Salvar</Botao>
      </form>
    </Modal>
  )
}

export function PaginaClientes({ exportar = true }: { exportar?: boolean }) {
  const { backend } = useApp()
  const { itens, carregando, erro } = useColecao<Cliente>('clientes')
  const { ocupado, rodar } = useTarefa()
  const [busca, setBusca] = useState('')
  const [editar, setEditar] = useState<Cliente | 'novo' | null>(null)
  const [excluir, setExcluir] = useState<Cliente | null>(null)
  const b = semAcento(busca)
  const lista = itens.filter((c) => semAcento(`${c.nome} ${c.telefone} ${c.email}`).includes(b)).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'))
  return (
    <>
      <Titulo acoes={<>{exportar && <Exportar itens={lista} nome="clientes" colunas={[
        { titulo: 'Nome', valor: (c) => c.nome, largura: 30 }, { titulo: 'Telefone', valor: (c) => c.telefone },
        { titulo: 'E-mail', valor: (c) => c.email, largura: 30 }, { titulo: 'Observações', valor: (c) => c.observacoes, largura: 40 }]} />}
        <Botao icone="mais" onClick={() => setEditar('novo')}>Novo cliente</Botao></>}>Clientes</Titulo>
      <Cartao>
        <Campo rotulo="Buscar por nome, telefone ou e-mail" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {erro ? <p className="erro">{erro}</p> : carregando ? <Carregando /> : (
          <Tabela rotulo="Clientes" itens={lista} vazio={busca ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado.'}
            colunas={[{ titulo: 'Nome', celula: (c) => <strong>{c.nome}</strong> }, { titulo: 'Telefone', celula: (c) => c.telefone },
              { titulo: 'E-mail', celula: (c) => c.email || '—' }, { titulo: 'Observações', celula: (c) => c.observacoes || '—' }]}
            acoes={(c) => <><Botao variante="discreto" icone="editar" onClick={() => setEditar(c)}>Editar</Botao>
              <Botao variante="discreto" icone="lixo" onClick={() => setExcluir(c)}>Excluir</Botao></>} />
        )}
      </Cartao>
      {editar && <FormCliente cliente={editar === 'novo' ? undefined : editar} aoFechar={() => setEditar(null)} />}
      {excluir && <Confirmar titulo="Excluir cliente" acao="Excluir" ocupado={ocupado} aoFechar={() => setExcluir(null)}
        aoConfirmar={async () => { await rodar(() => backend.executar('clientes.excluir', { id: excluir.id }), 'Cliente excluído.'); setExcluir(null) }}>
        <p>Excluir <strong>{excluir.nome}</strong>? Isso não pode ser desfeito.</p></Confirmar>}
    </>
  )
}
