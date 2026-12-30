import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'oficina', nome: 'Torque 8', slogan: 'Oficina mecânica',
  descricao: 'Orçamento em PDF, aprovação pelo celular, ordem de serviço e estoque de uma oficina.',
  logo: 'logo.svg',
  cores: { fundo: '#eceded', superficie: '#ffffff', texto: '#131416', suave: '#54575c', borda: '#c9cbce', primaria: '#c81e2c', sobrePrimaria: '#ffffff', destaque: '#c81e2c', sobreDestaque: '#ffffff' },
  fontes: { titulo: "'Barlow Condensed', system-ui, sans-serif", texto: "'Barlow', system-ui, sans-serif" },
  raio: '4px',
  contatos: { telefone: '(00) 0000-0000', whatsapp: '', email: 'oficina@torque8.example', endereco: 'Avenida dos Motores, 88, Cidade Exemplo', horario: 'Segunda a sexta, das 8h às 18h' },
  textos: {
    chamada: 'O serviço só começa depois do seu sim', explicacao: 'Receba o orçamento no celular, aprove com um toque e acompanhe cada etapa até a entrega.',
    rodapePdf: 'Peças e serviços fora deste orçamento só são feitos com nova aprovação.',
  },
  modulos: { areaCliente: true, estoque: true, clientes: true, exportacao: true, pdf: true },
  fuso: 'America/Sao_Paulo',
})
