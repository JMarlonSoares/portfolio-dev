import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'logistica', nome: 'Bem-te-vi', slogan: 'Entregas na cidade',
  descricao: 'Entregas com rota no mapa, ordem das paradas, GPS com consentimento, comprovante e rastreio público.',
  logo: 'logo.svg',
  cores: { fundo: '#ffffff', superficie: '#ffffff', texto: '#33200f', suave: '#69543f', borda: '#dccfb9', primaria: '#4a2c14', sobrePrimaria: '#ffffff', destaque: '#4a2c14', sobreDestaque: '#ffd21f' },
  fontes: { titulo: "'Lexend Variable', system-ui, sans-serif", texto: "'Lexend Variable', system-ui, sans-serif" },
  raio: '12px',
  contatos: { telefone: '(00) 0000-0000', whatsapp: '', email: 'oi@bemtevi.example', endereco: 'Galpão da Rua das Garças, Cidade Exemplo', horario: 'Segunda a sábado, das 8h às 19h' },
  textos: {
    chamada: 'Cadê a minha entrega?', explicacao: 'Digite o código que você recebeu para ver onde ela está.',
    consentimento: 'Enquanto esta página estiver aberta e a rota em andamento, sua localização será enviada para a empresa e mostrada a quem espera a próxima entrega. Só a última posição fica guardada. Você pode retirar a autorização quando quiser, e a posição é apagada na hora.',
  },
  modulos: { rastreioPublico: true, gpsReal: true, foto: true, exportacao: true },
  fuso: 'America/Sao_Paulo',
})

/**
 * Mapa. Sem endereço de blocos (tiles), aparece a cidade fictícia da demonstração.
 * Em produção, use um serviço contratado e o crédito que ele exigir. Uma chave aqui fica visível no navegador:
 * restrinja-a ao seu domínio no painel do serviço.
 */
export const mapa = { tiles: import.meta.env?.VITE_MAPA_TILES ?? '', credito: import.meta.env?.VITE_MAPA_CREDITO ?? '', base: { lat: -23, lng: -40 }, zoom: 15 }
