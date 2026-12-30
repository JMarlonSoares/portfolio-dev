#!/bin/sh
# Uso: sh scripts/novo-app.sh nome : cria o esqueleto de um sistema.
set -e
n=$1
mkdir -p "apps/$n/src" "apps/$n/public"
echo "{ \"name\": \"@pf/$n\", \"private\": true, \"version\": \"1.0.0\", \"type\": \"module\", \"dependencies\": { \"@pf/core\": \"*\", \"@pf/dominio\": \"*\" } }" > "apps/$n/package.json"
cat > "apps/$n/index.html" <<'H'
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!--cabecalho-->
    <link rel="icon" href="/logo.svg" type="image/svg+xml">
  </head>
  <body>
    <div id="app"></div>
    <noscript>Este sistema precisa de JavaScript para funcionar.</noscript>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
H
# Sem isto o npm ci falha no GitHub: o arquivo de travas precisa conhecer o sistema novo.
npm install --no-audit --no-fund
