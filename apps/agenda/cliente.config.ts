import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'agenda', nome: 'Estúdio Avelã', slogan: 'Cabelo, barba e unhas com hora marcada',
  descricao: 'Escolha o serviço, a pessoa e o horário. A confirmação é na hora.',
  logo: 'logo.svg',
  cores: { fundo: '#ffffff', superficie: '#ffffff', texto: '#33121f', suave: '#71505c', borda: '#e3cdd2', primaria: '#8a1f45', sobrePrimaria: '#ffffff', destaque: '#ffb8a3', sobreDestaque: '#33121f' },
  fontes: { titulo: "'Bodoni Moda Variable', Georgia, serif", texto: "'Mulish Variable', system-ui, sans-serif" },
  raio: '18px',
  contatos: { telefone: '(00) 0000-0000', whatsapp: '', email: 'oi@estudioavela.example', endereco: 'Rua da Avelã, 45, Cidade Exemplo', horario: 'Terça a sábado, das 9h às 19h' },
  textos: { chamada: 'Seu horário, sem espera', servico: 'O que vamos fazer?', profissional: 'Com quem?', horario: 'Quando?', dados: 'Seus dados', confirmado: 'Horário confirmado' },
  modulos: { painel: true, clientes: true, exportacao: true, escolherProfissional: true, cadastro: true },
  fuso: 'America/Sao_Paulo',
})
