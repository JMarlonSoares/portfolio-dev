import { definirCliente } from '../../packages/core/src/config'

export const config = definirCliente({
  id: 'loja', nome: 'Serra Miúda', slogan: 'Cafés e utensílios',
  descricao: 'Loja virtual com busca, variações, cupom, frete simulado, checkout de teste, pedidos e estoque.',
  logo: 'logo.svg',
  cores: { fundo: '#eef5ec', superficie: '#ffffff', texto: '#10301f', suave: '#4a6355', borda: '#c3d5c5', primaria: '#14513a', sobrePrimaria: '#ffffff', destaque: '#ff8162', sobreDestaque: '#10301f' },
  fontes: { titulo: "'Bricolage Grotesque Variable', system-ui, sans-serif", texto: "'Figtree Variable', system-ui, sans-serif" },
  raio: '18px',
  contatos: { telefone: '(00) 0000-0000', whatsapp: '', email: 'loja@serramiuda.example', endereco: 'Estrada do Cafezal, km 4, Cidade Exemplo', horario: 'Segunda a sexta, das 9h às 17h' },
  textos: { chamada: 'Café bom, do grão à xícara', explicacao: 'Escolha a torra, a moagem e o tamanho. Compras acima de R$ 199 têm frete econômico grátis.', trocas: 'Trocas em até 7 dias depois da entrega. (Texto de exemplo.)' },
  modulos: { cupons: true, painel: true, exportacao: true, pix: true, cartao: true },
  fuso: 'America/Sao_Paulo',
})
