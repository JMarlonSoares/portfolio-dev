import { beforeEach, describe, expect, it } from 'vitest'
import { agoraLocal, centavos, reais, somarDias, zData, zTelefone } from '@pf/dominio'
import { criarBackendDemo, criarTx, type Semente } from './backend/demo'
import { gerarCsv } from './ui/exportar'

const semente: Semente = {
  versao: 1, contas: [{ uid: 'a', papel: 'admin', nome: 'Adm', email: 'a@x.example', rotulo: 'Admin' }, { uid: 'c', papel: 'cliente', nome: 'Cli', email: 'c@x.example', rotulo: 'Cliente' }],
  criar: () => ({ clientes: [{ id: '1', nome: 'Ana', telefone: '(00) 90000-0000', email: '', observacoes: '', criadoEm: '' } as never] }),
}
const novo = () => criarBackendDemo('teste', semente, 'America/Sao_Paulo')
const contato = { nome: 'Pessoa', email: 'P@x.example', telefone: '', assunto: 'Outro', mensagem: 'Preciso de ajuda.', consentimento: true as const }
const ler = (b: ReturnType<typeof novo>, c: string) => { let r: never[] = []; b.dados.observar(c, [], (i) => { r = i as never[] }, () => {})(); return r as unknown as Record<string, unknown>[] }

describe('utilidades', () => {
  it('converte dinheiro nos dois formatos e recusa texto', () => {
    expect(centavos('1.234,56')).toBe(123456); expect(centavos('R$ 10')).toBe(1000); expect(centavos('12.5')).toBe(1250); expect(centavos('abc')).toBeNull()
    expect(reais(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56')
  })
  it('usa o dia do fuso da empresa, não o de Londres', () => {
    expect(agoraLocal(new Date('2026-03-10T01:30:00Z'), 'America/Sao_Paulo')).toEqual({ data: '2026-03-09', minutos: 1350 })
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('recusa datas que não existem e telefones curtos', () => {
    expect(zData.safeParse('2026-02-30').success).toBe(false); expect(zTelefone.safeParse('1234').success).toBe(false)
  })
})
describe('CSV', () => {
  it('protege contra fórmulas e escapa separadores', () => {
    const csv = gerarCsv([{ a: '=1+1', b: 'x;"y"' }], [{ titulo: 'A', valor: (i) => i.a }, { titulo: 'B', valor: (i) => i.b }])
    expect(csv).toBe('\ufeffA;B\r\n\'=1+1;"x;""y"""')
  })
})
describe('transação do demo', () => {
  it('proíbe ler depois de gravar, como o Firestore', async () => {
    const { tx } = criarTx({}); tx.gravar('x', { id: '1' }); await expect(tx.ler('x', '1')).rejects.toThrow('leia antes')
  })
})
describe('modo demo', () => {
  beforeEach(() => localStorage.clear())
  it('valida, salva e mantém os dados ao reabrir', async () => {
    const b = novo()
    await expect(b.executar('site.enviarContato', { ...contato, email: 'x' })).rejects.toThrow('e-mail válido')
    await expect(b.executar('site.enviarContato', { ...contato, consentimento: false as never })).rejects.toThrow('Autorize')
    await b.executar('site.enviarContato', contato)
    expect(ler(novo(), 'contatos')[0]).toMatchObject({ email: 'p@x.example', situacao: 'novo' })
  })
  it('descarta em silêncio o envio de robôs', async () => {
    const b = novo(); await b.executar('site.enviarContato', { ...contato, site: 'http://spam' }); expect(ler(b, 'contatos')).toHaveLength(0)
  })
  it('só o administrador grava; restaurar volta ao início', async () => {
    const b = novo()
    await expect(b.dados.excluir('clientes', '1')).rejects.toThrow('administrador')
    await b.demo!.entrarComo('cliente'); await expect(b.executar('clientes.excluir', { id: '1' })).rejects.toThrow('administrador')
    await b.demo!.entrarComo('admin'); await b.dados.atualizar('clientes', '1', { nome: 'Bia' }); expect(ler(b, 'clientes')[0]!.nome).toBe('Bia')
    await expect(b.dados.atualizar('clientes', '1', { telefone: '1' })).rejects.toThrow('DDD')
    await b.executar('clientes.excluir', { id: '1' }); expect(ler(b, 'clientes')).toHaveLength(0)
    b.demo!.restaurar(); expect(ler(b, 'clientes')[0]!.nome).toBe('Ana')
  })
  it('cadastro guarda só o resumo da senha', async () => {
    const b = novo(); await b.auth.cadastrar({ nome: 'Nova', email: 'n@x.example', senha: 'segredo-longo' })
    expect(localStorage.getItem('portfolio-dev:teste')).not.toContain('segredo-longo')
    await b.auth.sair(); await expect(b.auth.entrar('n@x.example', 'errada')).rejects.toThrow('incorretos'); await b.auth.entrar('n@x.example', 'segredo-longo')
    await expect(b.auth.cadastrar({ nome: 'Nova', email: 'n@x.example', senha: 'segredo-longo' })).rejects.toThrow('Já existe')
  })
  it('recomeça se os dados salvos estiverem corrompidos', () => { localStorage.setItem('portfolio-dev:teste', '{ruim'); expect(ler(novo(), 'clientes')).toHaveLength(1) })
})
