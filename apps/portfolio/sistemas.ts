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
]
