import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'site',
  nome: 'Cumeeira',
  slogan: 'Reforma e manutenção predial',
  descricao: 'Reforma de telhados, fachadas e áreas comuns, com visita técnica e orçamento por escrito.',
  logo: 'logo.svg',
  cores: {
    fundo: '#ffffff', superficie: '#ffffff', texto: '#12303b', suave: '#4c636c', borda: '#c9d5d9',
    primaria: '#b83a14', sobrePrimaria: '#ffffff', destaque: '#8fd0e6', sobreDestaque: '#12303b',
  },
  fontes: { titulo: "'Familjen Grotesk Variable', system-ui, sans-serif", texto: "'Figtree Variable', system-ui, sans-serif" },
  raio: '6px',
  contatos: {
    telefone: '(00) 0000-0000', whatsapp: '', email: 'contato@cumeeira.example',
    endereco: 'Rua das Telhas, 100, Cidade Exemplo', horario: 'Segunda a sexta, das 8h às 18h',
  },
  textos: {
    chamada: 'O telhado certo começa com uma boa visita',
    abertura: 'Cuidamos de telhados, fachadas e áreas comuns de casas e condomínios. Você recebe o escopo, o prazo e o preço por escrito antes de qualquer obra.',
    botao: 'Pedir uma visita',
    sobreTitulo: 'Obra organizada, do primeiro olhar à limpeza final',
    sobre: 'A Cumeeira é uma empresa fictícia criada para este portfólio. Aqui entra a história real do seu negócio: quando começou, quem são os responsáveis e quais registros profissionais a equipe tem.',
    contatoTitulo: 'Conte o que precisa ser feito',
    contato: 'Descreva o serviço e o endereço da obra. A resposta combina um horário para a visita.',
  },
  modulos: { duvidas: true, formulario: true, painel: true, exportacao: true, paginaUnica: false },
  fuso: 'America/Sao_Paulo',
})

export const servicos = [
  { id: 'telhado', nome: 'Telhados', resumo: 'Troca de telhas, calhas e rufos, com correção de vazamentos.', itens: ['Inspeção com fotos', 'Troca de telhas e madeiramento', 'Limpeza e ajuste de calhas'] },
  { id: 'fachada', nome: 'Fachadas', resumo: 'Lavagem, reparo de trincas e pintura externa.', itens: ['Lavagem com pressão controlada', 'Tratamento de trincas', 'Pintura e textura'] },
  { id: 'comum', nome: 'Áreas comuns', resumo: 'Reforma de halls, garagens e salões, com o prédio em uso.', itens: ['Etapas combinadas com o síndico', 'Pisos, forros e iluminação', 'Sinalização da obra'] },
  { id: 'preventiva', nome: 'Manutenção preventiva', resumo: 'Visitas programadas para resolver o pequeno antes que fique caro.', itens: ['Calendário anual', 'Relatório por visita', 'Lista de prioridades'] },
]
export const etapas = [
  { nome: 'Visita', texto: 'Medimos, fotografamos e ouvimos o que incomoda.' },
  { nome: 'Proposta', texto: 'Escopo, prazo e preço em um só documento.' },
  { nome: 'Obra', texto: 'Um responsável acompanha e informa cada etapa.' },
  { nome: 'Entrega', texto: 'Vistoria com você, limpeza e garantia por escrito.' },
]
export const duvidas = [
  { p: 'A visita técnica tem custo?', r: 'Este é um texto de exemplo. Aqui sua empresa explica se cobra a visita e em quais regiões atende.' },
  { p: 'Vocês trabalham em condomínio ocupado?', r: 'Sim. A obra é dividida em etapas, e os horários de barulho são combinados com a administração.' },
  { p: 'Como recebo o orçamento?', r: 'Por escrito, com a lista de serviços, os materiais, o prazo e as condições de pagamento.' },
  { p: 'E se chover durante a troca do telhado?', r: 'A área aberta é limitada ao que pode ser coberto no mesmo dia, e as lonas ficam prontas na obra.' },
]

const m = config.modulos
export const paginas = [
  { caminho: '/', titulo: `${config.nome}: ${config.slogan.toLowerCase()}`, descricao: config.descricao },
  ...(m.paginaUnica ? [] : [
    { caminho: '/servicos', titulo: `Serviços | ${config.nome}`, descricao: 'Telhados, fachadas, áreas comuns e manutenção preventiva.' },
    { caminho: '/sobre', titulo: `Sobre | ${config.nome}`, descricao: 'Como a Cumeeira trabalha, da visita à entrega.' },
    ...(m.duvidas ? [{ caminho: '/duvidas', titulo: `Dúvidas | ${config.nome}`, descricao: 'Visita técnica, prazos, orçamento e obra em condomínio ocupado.' }] : []),
    { caminho: '/contato', titulo: `Contato | ${config.nome}`, descricao: 'Peça uma visita técnica pelo formulário.' },
  ]),
  { caminho: '/pagina-unica', titulo: `Versão de página única | ${config.nome}`, descricao: config.descricao },
]
