# Vitrine do jogo

**O que faz:** uma página para apresentar um jogo, com nome, frase, imagem principal, vídeo, galeria ampliável, detalhes e link. O jogo em si não faz parte deste repositório.

**Rodar:** `npm run dev jogo` e abra http://localhost:5187/portfolio-dev/jogo/

**Preencher:** coloque os arquivos em `public/` e edite `jogo` em `cliente.config.ts`.
- `capa` e `imagens`: arquivo e descrição do que aparece (a descrição ajuda quem usa leitor de tela). Prefira WebP, 16:9.
- `video`: endereço do YouTube ou arquivo MP4/WebM. O YouTube só carrega depois do toque.
- `link`: texto do botão e endereço `https://`.

O que ficar vazio aparece como espaço reservado. O botão "Ver com exemplo" some quando tudo estiver preenchido; para tirá-lo antes, use `modulos.exemplo: false`.

**Simulado:** o exemplo usa desenhos e um vídeo abstratos, que não representam nenhum jogo.

**Limites:** não hospeda o jogo nem tem loja, contagem de acessos ou comentários.
