# Portfólio: 6 sistemas demonstrativos + vitrine do jogo

Objetivo: mostrar a clientes e reaproveitar o código em trabalhos reais.

## Tecnologia
- Monorepo com React, TypeScript estrito e Vite.
- Pacote compartilhado: login, permissões (admin e cliente), painel, clientes, agenda, pagamento de teste, exportação CSV/XLSX, componentes e tema.
- Cada cliente muda por um arquivo de configuração: nome, logo, cores, textos, contatos e módulos ligados.
- Dois modos com a mesma interface de dados:
  1. Demo: sem chaves, dados fictícios no navegador e botão "Restaurar dados".
  2. Produção: Firebase Auth, Firestore com regras de segurança e Functions.

## Sistemas, nesta ordem
1. Site empresarial: até 5 páginas, formulário, SEO básico e versão de página única.
2. Agenda: serviços, profissionais, horários livres, bloqueio de conflito, remarcação, cancelamento, painel e exportação para planilha.
3. Atendimento WhatsApp: simulador com 3 modos (bot por regras, IA, bot + IA), agendamento, histórico e transferência para humano. Webhook da API oficial da Meta e adaptador de IA no servidor. Sem chave: respostas simuladas, com aviso na tela.
4. Oficina: clientes, veículos, orçamento em PDF, aprovação, ordem de serviço, status e estoque.
5. Loja virtual: catálogo, busca, variações, carrinho, cupom, frete simulado, checkout de teste, pedidos, estoque e painel.
6. Logística: entregas, entregadores, mapa, ordem das paradas, status e comprovante. GPS simulado no demo. Descartar leituras imprecisas e pedir consentimento para localização real.
7. Vitrine do jogo: página com espaço para imagens, vídeo e link. Não criar nem alterar o jogo.

## Portfólio
- Página inicial com cartão, benefício, imagem e botão "Testar" para cada sistema.
- Cada sistema com visual próprio, marca fictícia original e uso confortável no celular.
- Informar que são demonstrações com dados fictícios. Não inventar clientes, avaliações ou resultados.
- Publicar no GitHub Pages, com as rotas funcionando.

## Segurança
- Nenhuma chave no código. Usar .env.example; segredos só no servidor.
- Validar os dados e testar as regras do Firestore.
- Não copiar código, dados ou chaves de outros projetos do dono.
- Sem cobranças, mensagens ou publicações reais sem autorização. Exceção autorizada: este repositório e o GitHub Pages dele.

## Como trabalhar
- Começar pela base e terminar um sistema antes de iniciar o próximo.
- Em cada sistema: testar fluxo principal, celular e computador, erros e build; corrigir, fazer commit e seguir.
- Sem botões sem função nem telas pela metade. O que depender do dono fica em modo demo, anotado em PENDENCIAS.md.
- README por sistema: o que faz, como rodar, como personalizar e limites.
- Manter PROGRESSO.md atualizado. Ao retomar: ler os três arquivos, conferir o último commit e rodar os testes.
- No fim: rodar tudo de novo e listar o que funciona, o que é simulado e o que falta configurar.

## GitHub
- Só o repositório público JMarlonSoares/portfolio-dev. Nenhum outro, incluindo o coner-life, pode ser alterado.
- Trabalhar na main. Com testes e build passando, fazer commit e push direto ao terminar cada sistema.
- Antes de cada push, procurar chaves, senhas, .env ou dados reais, inclusive no histórico. Se achar algo, parar e avisar.
- Sem force push e sem apagar histórico.
- GitHub Actions: testar, gerar o build e publicar no Pages a cada push.
- Depois de publicar, abrir o link de cada sistema, confirmar que funciona e pôr os links no README principal.
- Se faltar acesso, dizer exatamente onde clicar e continuar o que não depender disso.
