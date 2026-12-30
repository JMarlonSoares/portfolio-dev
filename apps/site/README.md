# Site empresarial (Cumeeira)

**O que faz:** site de cinco páginas (início, serviços, sobre, dúvidas e contato), versão de página única, formulário com validação e painel de mensagens com situação e exportação CSV/XLSX.

**Rodar:** `npm run dev site` e abra http://localhost:5181/portfolio-dev/site/

**Personalizar:** edite `cliente.config.ts` (nome, cores, textos, contatos, módulos, serviços, etapas e dúvidas) e troque `public/logo.svg`.
- `modulos.paginaUnica: true` transforma o site inteiro em uma página.
- `duvidas`, `formulario`, `painel` e `exportacao` ligam e desligam cada parte.
- Contatos vazios somem do site.

**SEO:** cada rota gera um HTML com título, descrição, endereço canônico e Open Graph. Como a empresa é fictícia, as páginas pedem para não ser indexadas. Em um cliente real, mude `INDEXAR` para `true` em `vite.config.ts`: isso libera a indexação e gera `sitemap.xml` e dados estruturados.

**Limites:** no demo, a mensagem fica só no navegador de quem enviou. Em produção ela vai para o Firestore; o sistema não envia e-mail de aviso. O conteúdo das páginas é montado por JavaScript. Um `robots.txt` só vale na raiz de um domínio próprio.
