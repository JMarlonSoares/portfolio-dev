import type { Contato } from '@pf/dominio'
import type { Semente } from '@pf/core'

const antes = (agora: Date, horas: number) => new Date(agora.getTime() - horas * 3600_000).toISOString()
export const semente: Semente = {
  versao: 1,
  contas: [{ uid: 'demo-admin', papel: 'admin', nome: 'Administração', email: 'admin@cumeeira.example', rotulo: 'Entrar como administrador' }],
  criar: (agora) => {
    const contatos: Contato[] = [
      { id: 'c1', nome: 'Pessoa Exemplo A', email: 'a@exemplo.example', telefone: '(00) 90000-0001', assunto: 'Telhados', mensagem: 'Texto de exemplo: apareceu uma goteira no quarto depois da última chuva.', situacao: 'novo', criadoEm: antes(agora, 5) },
      { id: 'c2', nome: 'Pessoa Exemplo B', email: 'b@exemplo.example', telefone: '', assunto: 'Áreas comuns', mensagem: 'Texto de exemplo: o hall do prédio precisa de piso novo e pintura.', situacao: 'em_andamento', criadoEm: antes(agora, 50) },
    ]
    return { contatos }
  },
}
