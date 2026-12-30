# Atendimento por WhatsApp (Petluar)

**O que faz:** simula uma conversa em três modos (bot por regras, IA e os dois juntos). O cliente agenda dentro da conversa, consulta preços e horários e pode ser transferido para uma pessoa. A equipe vê o histórico, assume, responde, devolve ao bot, altera textos e exporta.

**Rodar:** `npm run dev atendimento` e abra http://localhost:5183/portfolio-dev/atendimento/

**Personalizar:** `cliente.config.ts` (nome, cores, textos e módulos: `simulador`, `agenda`, `exportacao`, `modoRegras`, `modoIA`, `modoMisto`). Saudação, endereço, serviços e equipe mudam pelo painel.

## O que é simulado na demonstração
- Nada passa pelo WhatsApp: você faz o papel do cliente.
- Nenhuma IA é chamada. Um intérprete por palavras-chave faz o papel dela, e a tela avisa.

## Ligar de verdade
O código está em `firebase/functions/src/{whatsapp,whatsapp-funcoes,ia}.ts`. As variáveis e os comandos para guardar segredos estão em `firebase/functions/.env.example`.
1. Publique as Functions com `WHATSAPP_ATIVO=true` e os três segredos da Meta.
2. No painel da Meta, cadastre o endereço de `webhookWhatsApp` com o mesmo texto de verificação e assine o campo `messages`.
3. Teste com `WHATSAPP_ENVIO_ATIVO=false`: as respostas ficam gravadas e nada é enviado. Depois mude para `true`.
4. Para a IA, use `IA_ATIVA=true`, `IA_MODELO` e o segredo `IA_CHAVE`.

O webhook confere a assinatura da Meta e ignora mensagens repetidas. A IA só interpreta o pedido: vaga, preço e gravação passam pelas mesmas regras da agenda. Se ela falhar, o intérprete por palavras-chave assume.

## Limites
- O webhook e a IA foram testados com avisos e respostas simulados, sem conta real.
- Só texto e botões. Áudios e arquivos chegam como um aviso.
- As opções vão como texto numerado, sem os botões nativos do WhatsApp.
- Fora da janela de 24 horas, a Meta exige modelos aprovados, que não estão incluídos.
- Falhas de envio ficam marcadas no registro da mensagem, sem reenvio automático.
