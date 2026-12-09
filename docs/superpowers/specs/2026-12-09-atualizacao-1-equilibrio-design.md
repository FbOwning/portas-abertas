# Atualização 1 — Equilíbrio (desenho)

Status: aguardando aprovação do dono do jogo · 09/12/2026 · revisado (leitura de construtor)

## Por quê

Feedback do teste com amigos e do formulário (IDEIAS.md, seção 0): quem joga muito "empaca" (o
ioxi, na 5ª loja, levaria ~56 h de loja rendendo para bater a meta), enquanto quem jogou pouco acha
o começo no ponto. Causa: a meta cresce ×1,7 por loja e a renda quase não cresce; o ioxi vende na
5ª loja (R$ 63/min) o mesmo que um jogador na 2ª, porque gastou as estrelas em talentos de começo e
de frenesi. Ao mesmo tempo, o jogo ficou "seguro demais" depois do começo: despesa vira troco (de
13% das vendas na 1ª loja para 3% na 8ª), a crise dá lucro e nunca leva à falência, e a encomenda
quase nunca é perdida (94–100%), menos quando chove.

## Objetivos

1. **Nenhuma loja leva mais de 2 dias** para ser vendida (pedido do dono do jogo).
   - "Dia" = jogador comum do simulador (`tools/simular.js`): abre o jogo ~6 vezes por dia, poucos
     minutos, e a loja rende com o jogo fechado até o limite de horas fora.
   - Curva: 1ª loja continua em ~meio dia a 1 dia (como hoje); o tempo sobe devagar até ~2 dias por
     volta da 5ª loja e **para aí** (6ª, 10ª, 20ª… todas ≤ 2 dias).
2. **Cada loja nova é maior** (ponto melhor): o jogador sente que ficou mais rico a cada venda.
3. **As lojas vendidas continuam do jogador** (rede de lojas), rendendo um pouco.
4. Despesa, crise e encomenda voltam a ser decisões com risco, sem estragar o começo.
5. Contador e Loja online passam a valer a compra.
6. Missões que se renovam ao longo do dia (pedido do Victor).

## Não-objetivos

- Ramos novos (vêm na Atualização 2).
- Visitar as lojas antigas da rede (fica para o Portas Abertas 2, "a rua inteira").
- Mexer na árvore de talentos (o ramo "Equipe" vem depois).
- Missões semanais (Atualização 3).

## Anti-objetivos (seria um fracasso mesmo funcionando)

- O começo (1ª e 2ª loja) ficar mais difícil ou mais lento: 3 de 4 testadores acham no ponto.
- A rede virar o centro do jogo (a renda das filiais valer mais que a loja atual), matando frenesi,
  encomendas e crise.
- Comprar talentos de vendas aumentar a meta (talento perder o sentido).
- Falência frequente: deve ser possível para quem gasta tudo sem cuidado, nunca rotina.
- Save antigo quebrar ou perder progresso.

## Abordagens consideradas

- **A) A loja maior puxa o crescimento; a rede é bônus — ESCOLHIDA pelo dono do jogo.** Cada loja
  nova tem mais clientes e gastos maiores, crescendo quase no ritmo da meta (×1,7). A rede paga uma
  rendinha (~10–20% da renda). Segura os 2 dias com segurança e mantém a loja atual como centro do
  jogo; escolha ruim de talentos só deixa um pouco mais lento.
- B) A rede puxa o crescimento (filiais pagam bem; lojas novas crescem pouco). Fiel ao "depende de
  quantas lojas tu tem", mas a renda de fora do jogo se acumula e, lá pela 10ª loja, vale mais que a
  loja atual; difícil segurar os 2 dias. Descartada.
- Descartada também: meta calculada a partir de quanto a loja vende (garante o tempo, mas talento de
  vendas aumentaria a própria meta).

## Como funciona (decidido)

### 1. Ponto melhor (tamanho da loja)
- Cada loja tem um **tamanho** que depende de quantas lojas já foram vendidas (`wins`). O tamanho
  multiplica as vendas e o gasto de cada cliente (inclusive as vendas com o jogo fechado e o valor
  das ações da crise, que já são em "minutos de vendas"). O número de clientes **não** muda, para
  não lotar a cena e a prateleira nem mudar a conta da encomenda.
- A meta continua `25.000 × 1,7^wins`. O crescimento do tamanho é calibrado para o tempo por loja
  subir até ~2 dias por volta da 5ª loja e ficar estável depois (no longo prazo, renda e meta
  crescem no mesmo ritmo).
- 1ª loja (wins = 0) tem tamanho 1: nada muda no começo.
- Mostrar o tamanho para o jogador: na escolha do ramo ao vender e no topo ("Ponto nº 5 · loja
  ×N maior" ou similar — texto final é do construtor), para ele sentir que cresceu.

### 2. Rede de lojas
- Ao vender, a loja vira **filial**: guarda nome, ramo e uma rendinha por minuto = uma fração
  pequena (ex.: 5%) do quanto ela vendia por minuto no momento da venda. A rendinha entra nas
  vendas por minuto (aberto e fechado), conta para a meta da loja atual e não sofre desconto de
  problemas pendentes, parcelas ou crise (é dinheiro de outra loja).
  - *(Decisão do Claude)* Na crise e na falência a rede **para** junto com a loja, como o resto do
    negócio: assim a crise continua exigindo uma escolha e a rede não tira o jogador dela sozinha.
- Total da rede calibrado para ser ~10–20% da renda total; nunca maior que a loja atual.
- Tela: no topo, perto das vendas, "🏪 Rede: N lojas · +R$ X/min"; no menu ⚙︎, lista das filiais
  (nome, ramo, quanto rende). Filiais de saves antigos: quem já vendeu lojas antes da atualização
  ganha filiais genéricas ("Loja nº 1", ramo desconhecido → Lojinha) com rendinha calculada pelo
  tamanho daquele ponto, para não sair perdendo.

### 3. Despesa que acompanha a loja
- Aluguel cresce com o tamanho do ponto; entram **impostos e taxas** como parte do que vende.
- Meta: despesa em ~20–30% das vendas **da 3ª loja em diante**; 1ª e 2ª lojas como hoje.
- *(Decisão do Claude)* O imposto incide só sobre as vendas da loja atual, não sobre a rede.
- Contador e talento Pão-duro continuam reduzindo a despesa total (passam a valer mais).

### 4. Crise com limites
1. **Empréstimo vira dívida:** recebe o valor e deve ×1,3; uma parte das vendas (e só delas, não da
   rede) paga a dívida até quitar — *(decisão do Claude)* 20% das vendas, como as parcelas de hoje. Saldo devedor visível. Substitui as "parcelas" de 20% por 60 min.
2. **Banco nega** novo empréstimo enquanto houver dívida (opção aparece desabilitada com o motivo).
3. **Família** só 1 vez por dia (de calendário); **Cortar custos** com corte maior a cada uso seguido
   (*decisão do Claude:* 20% → 30% → 40%, voltando a 20% junto com a regra do item 4).
4. **Crises seguidas** na mesma loja rendem ~20% menos cada (volta ao normal ao vender a loja ou
   *(decisão do Claude)* depois de 2 h de jogo sem crise).
5. Falência possível para quem gasta tudo sem cuidado. Simulador: perfil gastador com crise rara e
   alguma falência possível; perfil comum sem falência.

### 5. Encomenda e Chuva
- Pedido = **100%** dos clientes esperados no prazo (era 90%). Recompensa recalibrada se precisar.
- Chuva (ou qualquer evento que reduz clientes) durante uma encomenda aceita **reduz o pedido** na
  proporção dos clientes perdidos.
- Conferir de novo com a simulação de encomendas (chegada da cena ×0,7–1,3 e ~6 s até pagar):
  sem Frenesi ~50–70%, com Frenesi bem usado perto de 100%, Chuva não vira perda certa.

### 6. Contador e Loja online
- **Contador:** mantém −8% de despesa por nível e ganha "boletos e multas 10% mais baratos" (por
  nível ou total — construtor calibra para valer a compra).
- **Loja online:** mantém +1 h fora por nível, ganha **+5% de vendas por nível** e, na tela de volta,
  a linha "📦 A Loja online vendeu R$ X enquanto você estava fora" (parte do rendimento de fora que
  veio das horas extras dela, ou o ganho dos +5% — o construtor escolhe a conta mais honesta).

### 7. Missões que se renovam
- As 3 missões se renovam **a cada 8 horas** (até 3 rodadas por dia), em vez de 1 vez por dia.
- A rodada nova chega quando o jogador abre o jogo depois de 8 h da anterior, mesmo sem terminar.
- Recompensas por missão ajustadas para o total do dia não explodir (ex.: cada missão rende menos
  que hoje, mas o dia todo rende um pouco mais para quem volta 3 vezes).

## Restrições

- Vanilla JS, sem dependências; regras no motor (`engine.js`) com testes antes do código
  (`tests/engine.test.js`, `npm test`); números em `config.js`.
- Calibração com `tools/simular.js` (perfis comum e gastador, vários ramos) e com o simulador de
  encomendas; registrar os números finais no plano/README.
- Save: migração sem perda (campos novos com padrão; filiais para quem já vendeu lojas).
- Novidades nº 6 explicando a atualização; service worker v18; README.
- Publicar no main só com OK do dono do jogo; code-review antes.

## Fica para o construtor (com o critério)

- Fórmula do tamanho do ponto, da rendinha da rede, do aluguel e do imposto: escolher os números que
  cumprem os objetivos 1 e 3 e os anti-objetivos no simulador.
- *(Decisão do Claude)* Custos de melhorias e contratações crescem com o tamanho do ponto, para as
  escolhas de compra continuarem existindo nas lojas grandes em vez de tudo virar troco. Problemas
  e ações da crise já são calculados sobre as vendas.
- *(Decisão do Claude)* Quem já está no meio de uma loja quando a atualização chega ganha na hora o
  tamanho do ponto correspondente às lojas que já vendeu (é isso que destrava o ioxi); a meta atual
  não muda.
- Textos de tela, desde que curtos e no tom do jogo.
- Ordem de implementação: sugestão ponto melhor → rede → despesa → crise → encomenda → Contador/Loja
  online → missões, calibrando depois de cada parte que mexe em dinheiro.
