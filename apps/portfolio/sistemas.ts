export interface Sistema {
  app: string; tipo: string; marca: string; beneficio: string; recursos: string[]
  fundo: string; texto: string; botao: string; sobreBotao: string
  /** Telas usadas nas capturas: [rota, papel do acesso rápido]. */
  capturas: { computador: [string, string?]; celular: [string, string?] }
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
]
