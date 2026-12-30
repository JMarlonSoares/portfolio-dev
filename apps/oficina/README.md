# Oficina (Torque 8)

**O que faz:** cadastra clientes, veículos e peças; monta orçamentos com PDF; gera um link para o cliente aprovar ou recusar; abre a ordem de serviço na aprovação; acompanha cada etapa e baixa as peças do estoque. O cliente também vê seus orçamentos e serviços na área dele.

**Rodar:** `npm run dev oficina` e abra http://localhost:5184/portfolio-dev/oficina/

**Personalizar:** `cliente.config.ts` (nome, cores, textos, texto do rodapé do PDF). Módulos: `areaCliente`, `estoque`, `clientes`, `exportacao` e `pdf`.

**Regras principais**
- O total é recalculado pelo sistema ao salvar.
- Editar um orçamento enviado desativa o link antigo.
- As peças saem do estoque quando o serviço começa e voltam se a ordem for cancelada. Se faltar peça, a ordem não começa.
- Um orçamento só pode ser respondido uma vez, mesmo com dois pedidos ao mesmo tempo.

**Limites**
- O link é copiado à mão: o sistema não envia mensagens nem e-mails.
- Quem tiver o link pode ver e responder o orçamento. Não é uma assinatura digital com valor legal garantido.
- Quantidades são inteiras. Não emite nota fiscal nem controla pagamentos.
- A área do cliente mostra o que foi criado com o mesmo e-mail da conta. Se o e-mail mudar no cadastro, registros antigos mantêm o anterior.
