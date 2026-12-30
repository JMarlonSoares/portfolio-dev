import type { Cliente, Profissional, Servico } from '@pf/dominio'
import { expediente, semearAgenda, type Semente } from '@pf/core'

const servicos: Servico[] = [
  { id: 'corte', nome: 'Corte de cabelo', descricao: 'Lavagem, corte e finalização.', duracao: 60, preco: 8000, ativo: true },
  { id: 'barba', nome: 'Barba', descricao: 'Toalha quente, desenho e hidratação.', duracao: 30, preco: 4500, ativo: true },
  { id: 'corte-barba', nome: 'Corte e barba', descricao: 'Os dois no mesmo horário.', duracao: 90, preco: 11500, ativo: true },
  { id: 'coloracao', nome: 'Coloração', descricao: 'Raiz ou comprimento, com teste de mecha.', duracao: 150, preco: 22000, ativo: true },
  { id: 'escova', nome: 'Escova', descricao: 'Lavagem e escova modelada.', duracao: 45, preco: 6500, ativo: true },
  { id: 'unhas', nome: 'Mãos e pés', descricao: 'Cutilagem e esmaltação.', duracao: 90, preco: 7500, ativo: true },
]
const profissionais: Profissional[] = [
  { id: 'nina', nome: 'Nina', funcao: 'Cabelo e cor', servicos: ['corte', 'coloracao', 'escova'], jornada: expediente([2, 3, 4, 5, 6]), ativo: true },
  { id: 'otto', nome: 'Otto', funcao: 'Corte e barba', servicos: ['corte', 'barba', 'corte-barba'], jornada: expediente([2, 3, 4, 5, 6], [[600, 780], [840, 1140]]), ativo: true },
  { id: 'jade', nome: 'Jade', funcao: 'Unhas e escova', servicos: ['unhas', 'escova'], jornada: expediente([2, 4, 5, 6]), ativo: true },
]
export const semente: Semente = {
  versao: 1,
  contas: [
    { uid: 'demo-cliente', papel: 'cliente', nome: 'Cliente Exemplo', email: 'cliente@exemplo.example', rotulo: 'Entrar como cliente' },
    { uid: 'demo-admin', papel: 'admin', nome: 'Recepção', email: 'recepcao@estudioavela.example', rotulo: 'Entrar como administrador' },
  ],
  criar: (agora) => {
    const eu = { uid: 'demo-cliente', nome: 'Cliente Exemplo', telefone: '(00) 90000-0000' }
    const criadoEm = agora.toISOString()
    const clientes: Cliente[] = [
      { id: eu.uid, nome: eu.nome, telefone: eu.telefone, email: 'cliente@exemplo.example', observacoes: 'Prefere o período da tarde.', criadoEm },
      { id: 'c2', nome: 'Alice Exemplo', telefone: '(00) 90000-0008', email: '', observacoes: '', criadoEm },
      { id: 'c3', nome: 'Bruno Exemplo', telefone: '(00) 90000-0009', email: 'bruno@exemplo.example', observacoes: 'Alergia a um tipo de tinta (exemplo).', criadoEm },
    ]
    return { ...semearAgenda(agora, 'America/Sao_Paulo', servicos, profissionais, eu), clientes }
  },
}
