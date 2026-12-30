import { expect, it } from 'vitest'
import { enderecoSeguro, lerVideo } from './material'

it('link: só https', () => { expect(enderecoSeguro(' https://jogo.example/a ')).toBe('https://jogo.example/a'); for (const x of ['', 'jogo.example', 'http://jogo.example', 'javascript:alert(1)', 'data:text/html,x']) expect(enderecoSeguro(x)).toBeNull() })
it('vídeo: YouTube e arquivos', () => {
  const id = 'abcdefghi_1'; for (const x of [`https://www.youtube.com/watch?v=${id}&t=3`, `https://youtu.be/${id}?si=x`, `https://youtube.com/shorts/${id}`, `https://m.youtube.com/watch?v=${id}`]) expect(lerVideo(x)).toEqual({ tipo: 'youtube', id })
  expect(lerVideo('video/trailer.mp4')).toEqual({ tipo: 'arquivo', endereco: 'video/trailer.mp4' }); expect(lerVideo('https://cdn.example/t.webm')).toMatchObject({ tipo: 'arquivo' })
  for (const x of ['', '../segredo.mp4', 'https://youtube.com/watch?v=curto', 'https://falso.example/watch?v=abcdefghi_1', 'javascript:x.mp4']) expect(lerVideo(x)).toBeNull()
})
