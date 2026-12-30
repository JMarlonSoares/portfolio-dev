export interface Sistema {
  app: string; tipo: string; marca: string; beneficio: string; recursos: string[]
  fundo: string; texto: string; botao: string; sobreBotao: string
  /** Telas usadas nas capturas: [rota, papel do acesso rápido, botões a tocar]. */
  capturas: { computador: [string, string?, string[]?]; celular: [string, string?, string[]?] }
}
/** Entram aqui os sistemas concluídos, na ordem em que aparecem. */
export const sistemas: Sistema[] = [
  {
    app: 'site', tipo: 'Site empresarial', marca: 'Cumeeira',
    beneficio: 'Apresenta a empresa e transforma visitas em pedidos organizados.',
    recursos: ['Cinco páginas ou página única', 'Formulário com painel de mensagens', 'Título e descrição próprios em cada rota'],
    fundo: '#8fd0e6', texto: '#12303b', botao: '#12303b', sobreBotao: '#ffffff',
    capturas: { computador: ['site/'], celular: ['site/contato'] },
  },
  {
    app: 'agenda', tipo: 'Agenda online', marca: 'Estúdio Avelã',
    beneficio: 'O cliente marca sozinho, e dois clientes nunca caem no mesmo horário.',
    recursos: ['Horários livres por serviço e profissional', 'Remarcação e cancelamento com prazo', 'Painel do dia e exportação para planilha'],
    fundo: '#ffb8a3', texto: '#33121f', botao: '#8a1f45', sobreBotao: '#ffffff',
    capturas: { computador: ['agenda/painel', 'Entrar como administrador'], celular: ['agenda/'] },
  },
  {
    app: 'atendimento', tipo: 'Atendimento WhatsApp', marca: 'Petluar',
    beneficio: 'O bot agenda e tira dúvidas. Quando o assunto pede, uma pessoa assume.',
    recursos: ['Três modos: regras, IA e os dois juntos', 'Agendamento dentro da conversa', 'Histórico e transferência para a equipe'],
    fundo: '#cfc6ff', texto: '#1f1a4d', botao: '#4a3aa8', sobreBotao: '#ffffff',
    capturas: { computador: ['atendimento/', '', ['Consulta na sexta de manhã']], celular: ['atendimento/', '', ['Consulta na sexta de manhã']] },
  },
  {
    app: 'oficina', tipo: 'Oficina', marca: 'Torque 8',
    beneficio: 'Orçamento aprovado pelo celular vira ordem de serviço, com o estoque em dia.',
    recursos: ['Orçamento em PDF e link de aprovação', 'Ordens por etapa, do início à entrega', 'Peças que saem do estoque sozinhas'],
    fundo: '#c81e2c', texto: '#ffffff', botao: '#131416', sobreBotao: '#ffffff',
    capturas: { computador: ['oficina/painel', 'Entrar como administrador'], celular: ['oficina/orcamento#demo-orcamento-1006'] },
  },
  {
    app: 'loja', tipo: 'Loja virtual', marca: 'Serra Miúda',
    beneficio: 'Do catálogo ao pedido, com preço, cupom e estoque conferidos pelo sistema.',
    recursos: ['Busca, variações e carrinho', 'Cupom, frete simulado e checkout de teste', 'Painel de pedidos, produtos e estoque'],
    fundo: '#14513a', texto: '#ffffff', botao: '#ff8162', sobreBotao: '#10301f',
    capturas: { computador: ['loja/'], celular: ['loja/produto?id=quintal'] },
  },
  {
    app: 'logistica', tipo: 'Logística', marca: 'Bem-te-vi',
    beneficio: 'Cada entrega no mapa, da saída da base à assinatura de quem recebeu.',
    recursos: ['Rota no mapa e ordem das paradas', 'GPS com consentimento e filtro de leituras ruins', 'Comprovante com assinatura e rastreio público'],
    fundo: '#ffd21f', texto: '#33200f', botao: '#4a2c14', sobreBotao: '#ffffff',
    capturas: { computador: ['logistica/painel', 'Entrar como administrador'], celular: ['logistica/rastreio?codigo=DEMO222222'] },
  },
  {
    app: 'jogo', tipo: 'Página de jogo', marca: 'Vitrine do jogo',
    beneficio: 'Uma página pronta para apresentar um jogo próprio, à espera das imagens, do vídeo e do link.',
    recursos: ['Imagem principal e galeria ampliável', 'Vídeo do YouTube ou arquivo', 'Exemplo preenchido com desenhos abstratos'],
    fundo: '#9be8c0', texto: '#1b1033', botao: '#1b1033', sobreBotao: '#ffffff',
    capturas: { computador: ['jogo/', undefined, ['Ver com exemplo']], celular: ['jogo/'] },
  },
]
