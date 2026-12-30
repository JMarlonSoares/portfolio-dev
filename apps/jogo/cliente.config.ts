import { definirCliente } from '../../packages/core/src/config'
import type { MaterialJogo } from './src/material'

export const config = definirCliente({
  id: 'jogo', nome: 'Vitrine do jogo', slogan: 'Imagens, vídeo e link',
  descricao: 'Página de apresentação de um jogo, com espaço para imagens, vídeo e link.',
  logo: 'logo.svg',
  cores: { fundo: '#9be8c0', superficie: '#ffffff', texto: '#1b1033', suave: '#33463c', borda: '#3f8f6a', primaria: '#1b1033', sobrePrimaria: '#ffffff', destaque: '#ff6a3d', sobreDestaque: '#1b1033' },
  fontes: { titulo: "'Bricolage Grotesque Variable', system-ui, sans-serif", texto: "'Bricolage Grotesque Variable', system-ui, sans-serif" },
  raio: '18px',
  contatos: { telefone: '', whatsapp: '', email: '', endereco: '', horario: '' },
  textos: {}, modulos: { exemplo: true }, fuso: 'America/Sao_Paulo',
})

/**
 * Preencha com o material do jogo. O que ficar vazio aparece como espaço reservado.
 * Arquivos vão em public/ e entram só pelo nome, como 'imagens/tela-1.webp'.
 */
export const jogo: MaterialJogo = {
  nome: '',
  resumo: '',
  capa: null, // { arquivo: 'imagens/capa.webp', descricao: 'O que aparece na imagem' }
  imagens: [], // mesma forma da capa; use quantas quiser
  video: '', // endereço do YouTube ou um arquivo, como 'video/trailer.mp4'
  link: null, // { rotulo: 'Jogar agora', endereco: 'https://...' }
  detalhes: [], // { titulo: 'Plataformas', texto: '...' }
}
