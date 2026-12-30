# Progresso

## Feito
- [x] Base: domínio, core, modos demo e produção, regras, Functions, testes, build e publicação
- [x] 1 Site
- [x] 2 Agenda
- [x] 3 Atendimento WhatsApp
- [x] Página inicial (recebe cada sistema quando fica pronto)

## Falta
- [ ] 4 Oficina
- [ ] 5 Loja virtual
- [ ] 6 Logística
- [ ] 7 Vitrine do jogo
- [ ] Conferir links publicados e verificação final

## Decisões
- As regras de negócio ficam em `packages/dominio` e rodam por ações: `executar(nome, dados)`.
- Rotas no Pages: um `index.html` por rota conhecida e `404.html` que devolve as demais ao sistema certo.
- `playwright` fixado em 1.63.0 e `firebase-tools` em 15.40.0 (a 16 exige Java 25).
