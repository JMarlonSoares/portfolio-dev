# Progresso

## Feito
- [x] Base: domínio, core, modos demo e produção, regras, Functions, testes, build e publicação
- [x] 1 Site
- [x] 2 Agenda
- [x] 3 Atendimento WhatsApp
- [x] 4 Oficina
- [x] 5 Loja virtual
- [x] 6 Logística
- [x] 7 Vitrine do jogo
- [x] Página inicial
- [x] Teste do modo produção no navegador, com os emuladores
- [x] Verificação final completa

## Falta
- [ ] Ativar o Pages (dono), abrir cada link publicado e colocar os links no README

## Decisões
- As regras de negócio ficam em `packages/dominio` e rodam por ações: `executar(nome, dados)`.
- Rotas no Pages: um `index.html` por rota conhecida e `404.html` que devolve as demais ao sistema certo.
- `playwright` fixado em 1.63.0 e `firebase-tools` em 15.40.0 (a 16 exige Java 25).
- `firebase/functions/src/index.ts` só pode exportar Functions e não pode ter `await` no topo: nos dois casos o Firebase não carrega nada.
