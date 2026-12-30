# Loja virtual (Serra Miúda)

**O que faz:** catálogo com busca, filtro e ordem; produtos com variações; carrinho salvo no navegador; cupom; frete simulado; checkout de teste; acompanhamento de pedidos. O painel cuida de pedidos, produtos, estoque e cupons, e exporta para planilha.

**Rodar:** `npm run dev loja` e abra http://localhost:5185/portfolio-dev/loja/

**Personalizar:** `cliente.config.ts` (nome, cores, textos e módulos: `cupons`, `painel`, `exportacao`, `pix`, `cartao`). Produtos usam ilustração ou o endereço de uma foto. O valor do frete grátis e a tabela ficam em `packages/dominio/src/loja.ts` (`FRETE_GRATIS_ACIMA`, `calcularFrete`).

**Regras principais**
- Preço, desconto, frete e estoque são recalculados pelo sistema na compra. Se o total mudou, a pessoa confirma de novo.
- Repetir o envio não duplica o pedido. Cancelar devolve estoque e cupom.

**Simulado**
- O pagamento: não há cobrança nem pedido de dados de cartão. Em produção, a compra é recusada enquanto um meio de pagamento não for ligado (`PAGAMENTO_TESTE=true` serve só para testes).
- O frete: é uma tabela fictícia por região e peso.

**Limites**
- Pedidos com Pix pendente seguram o estoque até serem pagos ou cancelados.
- Não emite nota fiscal, não devolve pagamentos e não envia e-mails.
- Fotos são indicadas por endereço; não há envio de arquivos.
