import type { MaterialJogo } from './material'

/** Material abstrato, só para mostrar a página preenchida. Não representa nenhum jogo. */
export const exemplo: MaterialJogo = {
  nome: 'Nome do jogo', resumo: 'Aqui entra uma frase curta que conta o que a pessoa faz no jogo.',
  capa: { arquivo: 'exemplo/1.svg', descricao: 'Ilustração abstrata de exemplo: colinas e um sol' },
  imagens: [{ arquivo: 'exemplo/2.svg', descricao: 'Ilustração abstrata de exemplo: círculos' }, { arquivo: 'exemplo/3.svg', descricao: 'Ilustração abstrata de exemplo: blocos' }, { arquivo: 'exemplo/4.svg', descricao: 'Ilustração abstrata de exemplo: ondas' }],
  video: 'exemplo/video.webm', link: null,
  detalhes: [{ titulo: 'Plataformas', texto: 'Onde o jogo roda.' }, { titulo: 'Jogadores', texto: 'Quantas pessoas jogam.' }, { titulo: 'Situação', texto: 'Em desenvolvimento, em teste ou lançado.' }],
}
