import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'atendimento', nome: 'Petluar', slogan: 'Banho, tosa e veterinária',
  descricao: 'Simulador de atendimento por mensagens: o bot agenda, responde dúvidas e chama uma pessoa quando precisa.',
  logo: 'logo.svg',
  cores: { fundo: '#f3f1ff', superficie: '#ffffff', texto: '#1f1a4d', suave: '#595580', borda: '#d3cdf0', primaria: '#4a3aa8', sobrePrimaria: '#ffffff', destaque: '#ffd84d', sobreDestaque: '#1f1a4d' },
  fontes: { titulo: "'Baloo 2 Variable', system-ui, sans-serif", texto: "'Nunito Sans Variable', system-ui, sans-serif" },
  raio: '16px',
  contatos: { telefone: '(00) 0000-0000', whatsapp: '', email: 'oi@petluar.example', endereco: 'Rua da Lua, 12, Cidade Exemplo', horario: 'Segunda a sábado, das 8h às 18h' },
  textos: {
    chamada: 'Converse com o Petluar', explicacao: 'Você faz o papel do cliente. Escolha como o atendimento responde e acompanhe nos bastidores o que o sistema entendeu.',
    saudacao: 'Olá! Aqui é o atendimento do Petluar. Como posso ajudar?', transferencia: 'Certo! Vou chamar alguém da equipe. Pode continuar escrevendo por aqui.',
  },
  modulos: { simulador: true, agenda: true, exportacao: true, modoRegras: true, modoIA: true, modoMisto: true },
  fuso: 'America/Sao_Paulo',
})
