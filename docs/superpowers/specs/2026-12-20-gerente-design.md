# Gerente: resolve problemas com o jogo fechado (ideia do jogador Dã)

## Por quê
O Dã ficou uns dias fora e, quando voltou, tinha 2 a 3 boletos protestados (multa de 30% e −150 de score cada), 3 pendências
(−30% de vendas) e quase faliu. Os protestos vieram de boletos que **já estavam pendentes quando ele fechou o jogo**
(boleto que nasce com o jogo fechado só conta na volta). O jogo é feito para quem não fica com ele aberto, então falta alguém
que segure a loja na ausência, sem tirar a emoção de saber se a empresa foi bem administrada.

## Decisões do dono (20/12)
- Quando o gerente falha, ele **paga o valor cheio**, e nunca deixa boleto ser protestado.
- Formato: **funcionário da aba Equipe + treino pago**. Tem salário, é contratado em cada loja como os outros. A chance de negociar
  começa em 20%; "Treinar gerente" sobe +5% por nível até 50%, e o treino **fica para sempre** (passa pelas vendas de loja).

## Abordagens consideradas
1. Equipe + treino pago (escolhida): custo diário (salário) + progressão comprada; mais um destino para o dinheiro parado.
2. Equipe + experiência: chance sobe +1% por caso resolvido; sem gasto extra.
3. Talento com estrelas: 20/35/50% na árvore, sem salário; disputa estrelas, fica fora da Equipe.

## Como funciona (chamadas do Claude, marcadas com ✱)
- ✱ Libera da 2ª loja em diante (a 1ª é o tutorial). Contratação R$ 2.000 e salário R$ 4/min, escalando com a loja como os outros.
- Só age com o **jogo fechado** (no tempo simulado fora). Com o jogo aberto, quem resolve é o jogador.
- ✱ Cada problema pendente é atendido depois de **30 min** com o jogo fechado (os que já estavam abertos ao sair: 30 min depois de
  sair; os que nascem fora: 30 min depois de nascer). Como o protesto leva 6 h, o boleto nunca chega a protestar.
- Sorteio com a chance do gerente: **negociou** → resolve com ✱ **50% de desconto** (abaixo dos minigames: 75–90%); **não
  negociou** → paga cheio. Conta como problema resolvido (punição, resistência e conquistas como hoje).
- ✱ Só paga se o caixa cobrir o valor; senão o problema espera (e o gerente tenta de novo a cada 30 min). Nunca causa crise.
- Cobrador já chamado no caloteiro: o gerente não mexe.
- Volta ao jogo: o resumo do tempo fora ganha a linha "🧑‍💼 O gerente resolveu 3 problemas: 2 negociados, 1 pago cheio (R$ X)".
- ✱ Treino: 6 níveis (20→50%), preço em minutos de vendas da loja: 30, 60, 120, 240, 480, 960 min. Botão no cartão do gerente
  na Equipe; dá para treinar mesmo sem ele contratado.
- Save: `gerenteTreino` (nível 0–6) passa pela venda e pela falência; `staff.gerente` zera na venda como os outros.
- Simulador: opção `GERENTE=1`; o ritmo das lojas não pode acelerar mais que ~0,3 loja em 40 dias.

## Não é
- Não joga minigame, não decide crise, não pega empréstimo, não age com o jogo aberto.
- Não dá desconto maior que os minigames.

## Para o construtor
- Textos da tela e do FAQ, ícone/roupa do boneco na cena, nota de atualização (6.9; a Personalização passa a 6.10/7.0 — confirmar
  com o dono na hora de liberar).

## Simulador (20/12)
40 dias, 20 jogadores: sem gerente 14,0 lojas, 0,4 protesto por jogador, faturamento R$ 837 mi. Com `GERENTE=1` (contrata na 2ª
loja e treina com sobra): 14,0 lojas (ritmo igual), 0 protestos, score 1000, faturamento R$ 1,07 bi (+28%, porque as pendências
não ficam cortando 10% das vendas cada durante a ausência). ~250 negociados e ~314 pagos cheio por jogador. Sem ajuste nos valores.

## Revisão (20/12) e correções
- Pagamento que zerava o caixa no meio do tempo fora podia travar o jogo (laço sem fim): o gerente agora só paga se sobrar
  caixa depois (`cash > custo`), e uma crise no meio do trecho encerra o tempo fora.
- Boleto perto do protesto numa saída curta (ex.: 5h50 de idade, volta em 20 min) ainda protestava: o gerente agora corre
  antes do prazo do cartório e faz uma última passada antes do protesto.
- Com o gerente limpando as pendências, a noite criava ~4× mais problemas (o limite de 3 fora do jogo nunca enchia): o limite
  agora conta os que o gerente já resolveu naquela saída.
- O gerente paga com o relógio da hora do pagamento (juros e bônus de boleto rápido), não da hora da saída.
- Simulador depois das correções: 14,0 lojas com e sem gerente; protestos 0,4 → 0,1 (sobram os de caixa curto); faturamento +33%.

## Mudança do dono (20/12, junto da 6.10)
"Cada loja é uma loja": o treino do gerente deixou de ficar para sempre. `gerenteTreino` saiu de `PERSISTENTE` e zera na venda
e na falência, como as evoluções; o save da loja atual guarda o treino até a venda.
