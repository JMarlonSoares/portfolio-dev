# Logística (Bem-te-vi)

**O que faz:** a central cadastra entregas e entregadores, distribui as paradas e acompanha tudo no mapa. O entregador vê a rota no celular, muda ou otimiza a ordem, e conclui com nome, assinatura e foto. Quem espera acompanha por código, sem login.

**Rodar:** `npm run dev logistica` e abra http://localhost:5186/portfolio-dev/logistica/

**Personalizar:** `cliente.config.ts` (nome, cores, textos, base das rotas e módulos: `rastreioPublico`, `gpsReal`, `foto`, `exportacao`). Para um mapa real, preencha `VITE_MAPA_TILES` e `VITE_MAPA_CREDITO` e ajuste a posição da base.

**Localização**
- A localização real só liga depois de um consentimento claro, com rota em andamento e a página aberta. Retirar a autorização apaga a posição na hora.
- Só a última posição é guardada, sem histórico de trajeto.
- São descartadas leituras com precisão pior que 50 m, com horário antigo ou com salto impossível para o tempo.
- O rastreio público mostra só o primeiro nome do entregador e o veículo. A posição só aparece quando a entrega é a próxima parada.

**Simulado**
- O GPS da demonstração percorre a rota e gera leituras ruins de propósito, para mostrar o descarte. No servidor, posições simuladas são recusadas.
- A cidade do mapa é inventada.

**Limites**
- A ordem é otimizada por distância em linha reta. Não considera trânsito, mão das ruas nem horários.
- Com mapa real, a linha entre paradas é reta; o trajeto por ruas exige um serviço de rotas.
- O navegador para de enviar a posição com a tela apagada ou a página fechada. Rastreio em segundo plano exige um aplicativo.
- O endereço não vira ponto no mapa sozinho: marque o local ou informe a latitude e a longitude.
- A foto e a assinatura ficam no próprio banco, comprimidas.
