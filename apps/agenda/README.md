# Agenda online (Estúdio Avelã)

**O que faz:** o cliente escolhe serviço, profissional e horário livre, confirma, remarca e cancela. A equipe vê o dia por profissional, cria e bloqueia horários, muda a situação, cuida de clientes, serviços, expediente e regras, e exporta para CSV/XLSX.

**Rodar:** `npm run dev agenda` e abra http://localhost:5182/portfolio-dev/agenda/

**Personalizar:** `cliente.config.ts` (nome, cores, textos, contatos). Módulos: `painel`, `clientes`, `exportacao`, `escolherProfissional` e `cadastro`. Serviços, equipe, expediente, antecedência e prazo de cancelamento mudam pelo painel. Os dados de demonstração ficam em `src/dados.ts`.

**Conflitos:** cada profissional tem um registro de ocupação por dia. Marcar, remarcar e bloquear leem e gravam esse registro na mesma transação, então dois pedidos simultâneos não ficam com a mesma vaga (há um teste com dez). Esse registro é público e não contém dados pessoais.

**Limites:** não envia lembretes por e-mail ou WhatsApp. Cada agendamento tem um profissional e um serviço. Feriados são bloqueados à mão, por profissional.
