import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'portfolio', nome: 'Portfólio de sistemas', slogan: 'Sistemas web para pequenos negócios',
  descricao: 'Demonstrações funcionais de site, agenda, atendimento, oficina, loja e logística. Teste no navegador, sem cadastro.',
  logo: 'logo.svg',
  cores: { fundo: '#ffffff', superficie: '#ffffff', texto: '#14110f', suave: '#55524f', borda: '#d5d4d8', primaria: '#1d2bd8', sobrePrimaria: '#ffffff', destaque: '#c9cdfb', sobreDestaque: '#14110f' },
  fontes: { titulo: "'Archivo Variable', system-ui, sans-serif", texto: "'Archivo Variable', system-ui, sans-serif" },
  raio: '8px',
  // Preencha para mostrar o convite de contato no fim da página.
  contatos: { telefone: '', whatsapp: '', email: '', endereco: '', horario: '' },
  textos: { github: 'https://github.com/JMarlonSoares/portfolio-dev' },
  modulos: {}, fuso: 'America/Sao_Paulo',
})
