# Portfólio de sistemas

Demonstrações funcionais para pequenos negócios, prontas para adaptar. **Marcas, pessoas e números são fictícios.** Nada aqui cobra, envia mensagens ou usa dados reais.

## Sistemas

| Sistema | Marca fictícia | Documentação |
|---|---|---|
| Site empresarial | Cumeeira | [apps/site](apps/site/README.md) |
| Agenda online | Estúdio Avelã | [apps/agenda](apps/agenda/README.md) |
| Atendimento WhatsApp | Petluar | [apps/atendimento](apps/atendimento/README.md) |
| Oficina | Torque 8 | [apps/oficina](apps/oficina/README.md) |
| Loja virtual | Serra Miúda | [apps/loja](apps/loja/README.md) |
| Logística | Bem-te-vi | [apps/logistica](apps/logistica/README.md) |
| Vitrine do jogo | à espera do material | [apps/jogo](apps/jogo/README.md) |

<!--links-->

## Rodar

Precisa de Node 24 (a 22.22 também funciona) e, para testar as regras do Firestore, Java 21 ou mais novo.

```bash
npm ci
npm run dev site        # um sistema por vez, com atualização automática
npm run build && npm run servir   # tudo, como no GitHub Pages: http://localhost:4173/portfolio-dev/
```

| Comando | Faz |
|---|---|
| `npm run teste` | regras de negócio, exportação e contraste das cores |
| `npm run teste:regras` | regras do Firestore e ações do servidor, no emulador |
| `npm run e2e` | fluxos no navegador, em celular e computador (depois do build) |
| `npm run teste:producao` | login, Functions e regras em modo produção, no navegador e no emulador |
| `npm run segredos` | procura chaves, senhas e dados pessoais nos arquivos e no histórico |
| `npm run capturas` | refaz as imagens da página inicial |

## Como é organizado

- `packages/dominio`: regras de negócio e validação. O mesmo código roda no navegador (demo) e nas Functions (produção).
- `packages/core`: login, permissões, painel, clientes, exportação, componentes, tema e os dois modos de dados.
- `apps/*`: um sistema por pasta. Cada um tem `cliente.config.ts` e README.
- `firebase/`: regras do Firestore, Functions e testes no emulador.

## Adaptar para um cliente

1. Copie a pasta do sistema em `apps/`, edite `cliente.config.ts` e troque `public/logo.svg`.
2. Para publicar só um sistema na raiz de um domínio: `APP_SOLO=agenda BASE_PATH=/ SITE_URL=https://dominio.com.br npm run build -- agenda`.

## Modo produção

1. Crie um projeto no Firebase (plano Blaze, exigido pelas Functions). Ative Authentication por e-mail e senha e o Firestore.
2. Copie `.env.example` para `.env.local`, com `VITE_MODO=producao` e os dados públicos do projeto.
3. Publique as regras e as Functions: `cd firebase && npx firebase-tools deploy --only firestore,functions --project SEU_PROJETO`.
4. Crie sua conta pelo sistema e dê a ela o papel de administrador com `scripts/definir-papel.mjs`.

Use um projeto Firebase por cliente. Segredos ficam no Secret Manager, nunca no código. No emulador, `npm run teste:producao` abre o navegador e percorre login, site, loja e logística; as ações e regras de todos os sistemas são testadas por `npm run teste:regras`. Nada foi testado ainda em um projeto Firebase real.
