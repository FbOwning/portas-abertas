# Concorrente na rua — desenho (17/12/2026)

## Por quê
Dar um "chefão" a cada loja: um rival com nome e cara que cria um momento de tensão além da meta, com um
minigame novo (minigames estão entre o que o grupo mais gosta). Tem que funcionar para quem joga pouco
(o público do jogo): nada que só se resolva com o jogo aberto por muito tempo.

## Como o jogador vê
1. **Abre o rival** — uma vez por loja, a partir da **2ª loja**, quando o faturamento da loja chega a
   **~30% da meta**. Aviso: "🥊 Abriu a *Lojinha do Zé* do outro lado da rua!". O nome é sorteado como o dado
   do nome (tipos/estilos/donos do ramo atual), sempre diferente do nome da sua loja.
2. **Enquanto ele está aberto** — você recebe **20% menos clientes**, com o jogo aberto ou fechado.
   Cartão do rival na aba 🏪 Loja (perto das pendências): nome, "−20% de clientes", botão **🥊 Disputar** e
   o tempo até ele desistir. Na cena, de vez em quando um **panfleteiro** (boneco dos clientes, colete
   laranja, panfletos) entra, para no meio e sai; alguns clientes saem com balão "Lá do lado tá mais barato!".
3. **A disputa (minigame novo, 10 s)** — uma calçada na janela: clientes passam da esquerda para a direita;
   tocar num cliente puxa ele para a **sua porta** (+1 para você); quem chega ao fim vai para o **rival**
   (+1 para ele). No fim, quem tiver mais vence (empate conta como derrota).
   - **Vitória:** o rival fecha ("🎉 A *Lojinha do Zé* fechou as portas!"), os clientes voltam e você ganha
     **30 min de vendas** na hora. Conta para a série nova de conquistas.
   - **Derrota:** "Ele levou essa…". Nova tentativa em **15 min**; enquanto isso ele continua roubando.
4. **Se você não disputar** — depois de **6 h** (contando com o jogo fechado) o rival desiste sozinho:
   "A *Lojinha do Zé* não aguentou e fechou." Sem prêmio.
5. **Progresso** — série nova de conquistas **🥊 Briga de rua** (categoria Lojas, unidade "rivais vencidos",
   metas 1 / 5 / 15, título de ouro "Terror da concorrência"). Estatística "Rivais vencidos" em Progresso.

## Regras
- Um rival por loja, no máximo; não volta na mesma loja depois de vencido ou de desistir.
- Não aparece na 1ª loja, na crise nem na falência; se a crise começar com o rival aberto, ele fica (o efeito
  de clientes já é zero na crise) e o prazo de 6 h continua correndo.
- Vender a loja ou falir encerra o rival sem prêmio (a loja nova pode ter o seu).
- O efeito entra junto dos outros multiplicadores de clientes (como o medo e o agiota), então vale com o jogo
  fechado também.
- Dificuldade: clientes por segundo e velocidade crescem um pouco com o número da loja, até um teto, para
  continuar vencível no celular. A 🤝 Lábia não ajuda (não é desconto).

## Abordagens consideradas
- **Chefão uma vez por loja (escolhida):** previsível, cria um marco em cada loja, fácil de explicar.
- Aparece de vez em quando, como os problemas: repetitivo, vira mais uma pendência.
- Guerra de preços ao longo de horas (várias rodadas por sessão): pede o jogo aberto muito tempo; não serve
  para quem joga pouco.
O usuário aprovou a primeira em 17/12.

## Fora do escopo
- Mostrar a rua ou a loja rival fora da cena (a cena continua sendo o lado de dentro).
- Rival com personalidade/fala própria por ramo além do nome.

## Para o construtor (calls do Claude, podem mudar no simulador)
- Números em `config.js` (`concorrente: { aPartirDaLoja: 2, metaPct: 0.30, roubaClientes: 0.20, desisteHoras: 6,
  tentarDeNovoMin: 15, premioMinutos: 30, disputa: { segundos: 10, ... } }`).
- Simulador: opção para o jogador disputar (vence com uma chance) ou ignorar; conferir que o ritmo de lojas
  cai pouco (alvo: no máximo −3%).
- Novidades +1, cache +1, perguntas frequentes ("O que é o concorrente?"), testes de engine (aparece na hora
  certa, uma vez por loja, efeito com o jogo fechado, vitória, derrota com espera, desistência em 6 h, venda e
  falência encerram, save antigo sem o campo).
