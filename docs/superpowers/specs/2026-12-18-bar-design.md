# 🍺 Bar — desenho

Data: 18/12/2026 · Status: aguardando aprovação do dono do jogo

## Por quê
Quem passou do Shopping (12ª venda) não tem mais um negócio novo para buscar. O Bar é o 13º ramo: um objetivo novo para
os jogadores mais adiantados, com cara de **boteco brasileiro** (pedido do dono: "o design eu quero bem brasileiro").
A 13ª venda chega por volta do 30º dia de jogo no ritmo atual, então no começo pouca gente vai ver.

## Objetivos
- Ramo nº 13, libera com **13 lojas vendidas**, no mesmo molde dos outros (peça, poder, evolução própria, nomes do 🎲,
  frases dos funcionários, produtos da prateleira, cena própria).
- Movimento de bar: fraco de manhã, forte de noite, mais forte na **sexta e no sábado**.
- **⚽ Jogo do Brasil na TV**: evento que lota o bar, só à tarde/noite.
- **📒 Pendurar na conta**: no Bar, o cliente que não paga ganha uma 4ª opção, o fiado no caderninho.
- Visual bem brasileiro, reconhecível de longe como boteco.

## Não-objetivos / anti-objetivos
- Nada de marca real: sem nome nem logo de cerveja, cachaça, refrigerante, time ou CBF; a "seleção" é só camisa
  amarela com gola verde, sem escudo.
- Não mexer no ritmo de quem não chegou ao Bar (ramos 1–12 iguais).
- A conta pendurada não pode virar o jeito óbvio de sempre (não pode render mais que o minigame bem jogado na média).
- Nada de bebida exagerada: o bar é lugar de encontro, jogo e petisco; sem bêbado na cena.

## Abordagens consideradas (conta pendurada)
1. **4ª opção no caloteiro, só no Bar (escolhida pelo dono).** Reaproveita o problema "Cliente que não paga" e os
   outros 3 jeitos; o fiado devolve o dinheiro aos poucos. Barato de construir, com a cara do ramo.
2. Problema novo só do Bar, com minigame e resistência próprios. Mais rico, bem mais trabalho, e seria o 1º problema
   de um ramo só. Descartada.
3. Sem conta pendurada. Descartada: perde o tempero de boteco.

## Como funciona

### Ramo (`C.ramos.bar`)
- `nome: 'Bar'`, `icone: '🍺'`, `lojasVendidasParaLiberar: 13`, descrição "Lota de noite e no fim de semana".
- Números de partida (o construtor calibra no simulador): clientes 1,6 · gasto 1,6 · vip 1,1 · vendas 1,7 ·
  despesas 1,5 (aluguel mais barato que o Shopping, 1,8). Alvo: o Bar rende parecido com o Shopping no dia todo,
  concentrado na noite.
- **Movimento por hora** (`picoPorHora`, igual à Pizzaria): 6h–12h ×0,4 · 12h–18h ×1 · 18h–2h ×1,9 · 2h–6h ×0,5.
- **Movimento por dia da semana (novo campo `porDiaDaSemana`)**: sexta e sábado ×1,3; domingo e segunda ×0,8;
  resto ×1. Vale como o `picoPorHora`: com o jogo aberto e na conta do tempo fora (o mesmo lugar que já aplica a hora).
  O dia vira à meia-noite local; a madrugada de sábado (0h–2h) já é sábado.
- Aparece no seletor de ramos e na lista de "próximo negócio" como os outros.

### Peça: 🍺 Chopeira
- Fica **no balcão**, com o balão de toque em cima. Frase: **"Chope gelado! toque"**.
- Toque (`intervaloSeg` [60, 90], janela 12 s): os próximos 3 clientes levam 2 itens (`bonus: { restam: 3, itens: 2 }`).
- Poder **🍻 Happy hour**: 50% mais clientes por 90 s, recarga 6 min.
- Evolução própria: **"Chopeira dupla"** — a chopeira pede toque 6% mais vezes por nível (como o Telão em HD), 5 níveis.

### Evento: ⚽ Jogo do Brasil na TV
- Só no Bar (`ramo: 'bar'`), clientes ×2 por 2 min, peso parecido com o Lançamento.
- **Só sorteia das 16h às 23h** (campo novo `horas: [16, 23]` no evento; vale para qualquer evento que o tiver).
- Na cena: a TV mostra o jogo, as bandeirinhas verde-amarelas balançam, clientes chegam de camisa amarela e, de vez em
  quando, alguém grita **"GOOOL!"** num balão.

### 📒 Pendurar na conta (só no Bar)
- Na janela do "Cliente que não paga", com o jogo no Bar, aparece a 4ª opção **"📒 Pendurar na conta"**, ao lado de
  cobrar (minigame), cobrador e tirar satisfação. Sem minigame: o problema some na hora e o valor vai para o
  **caderninho**.
- O caderninho devolve o valor **aos poucos ao longo de 4 h** (também com o jogo fechado). Em cada fiado há **25% de
  chance** de o cliente "sumir" no meio do caminho: o que faltava receber se perde (sorteado na hora de pendurar,
  com o momento do sumiço sorteado na 1ª metade, 0–2 h, para a média ficar perto de 80%).
- Média esperada ~80% recuperado, mais devagar que o cobrador (15 min, ~70%) e sem tocar em nada: é a escolha de quem
  vai fechar o jogo. Conta como problema resolvido; **não** conta punição nem resistência de calote.
- Vários fiados podem correr juntos (lista em `s.caderninho`, só da loja atual). Ao vender a loja, o que faltava
  receber entra na hora, com o desconto do risco (o construtor decide a regra exata; sugestão: recebe 80% do que falta).
- Na tela: linha **"📒 Caderninho: R$ X a receber"** no painel de cima (como a linha da dívida), só quando há fiado.
  Aviso quando um cliente some: "📒 O Fulano sumiu e deixou a conta pendurada!".
- Placa na parede da cena: **"FIADO SÓ AMANHÃ"** (piada clássica de boteco).

### Cena bem brasileira (CSS/SVG no estilo das outras)
- **Toldo** listrado vermelho e branco; letreiro em letra de pintor de placa.
- **Parede**: azulejo branco até meia altura com uma faixa de azulejo azul (estilo português), parede amarelo-mostarda
  em cima. **Chão**: ladrilho hidráulico preto e branco.
- **Balcão** de madeira com a chopeira e uma **estufa de salgados** (coxinha, pastel, ovo colorido).
- **Parede**: TV num suporte alto mostrando futebol (campo verde, placar), **quadro de giz** com preços ("Pastel R$ 8",
  "Porção", "Chope", "Caldo"), placas "FIADO SÓ AMANHÃ" e "Hoje tem jogo", **cordão de bandeirinhas verde-amarelas**,
  ventilador de teto girando, prateleira com garrafas sem rótulo e cachaças de barril pequeno.
- **Chão**: mesinha e cadeiras de plástico amarelas, engradado de garrafas no canto.
- **Funcionários**: garçom de avental com pano de prato no ombro; frases de boteco: "Desce mais uma?", "Vai uma
  porção?", "Chegou gelada!", "Pendura aí, Zé?", "Mesa pra quantos?", "Tá saindo o pastel!".
- **Produtos da prateleira**: 🍺 🥟 🍗 🧀 🥤 🍢 (emojis, como os outros ramos).
- **Nomes do 🎲**: tipos "Bar", "Boteco", "Botequim", "Choperia", "Bar e Lanches"; estilos "do Zé", "do Português",
  "da Esquina", "do Seu Jorge", "Ponto Certo", "Copo Sujo", "Pé-Sujo", "Gelada", "Sinuca"…; especiais "Bar do Alemão",
  "Cantinho do Chopp", "Boteco da Vila", "Esquina do Samba".

## Entrega
- Novidades (`NOVIDADES` 28), nota de atualização **6.2 "🍺 Bar"**, cache `sw.js` sobe, FAQ ganha o Bar (lista de ramos
  e a pergunta "O que é pendurar na conta?"), simulador aceita `RAMO=bar`.
- Testes: hora e dia da semana no movimento (aberto e fora), evento só no horário, peça/poder/evolução, caderninho
  (devolve aos poucos, sumiço, venda da loja, tempo fora), 4ª opção só no Bar.
- Navegador: cena do Bar de dia e de noite, com e sem o Jogo na TV, modo escuro, 320 px.

## Deixado para o construtor
- Números finais (ramo, peça, caderninho) calibrados no simulador; alvo acima.
- Regra exata do caderninho na venda da loja e na falência (sugestão: venda recebe 80% do que falta; falência perde).
- Desenho exato da cena, desde que tenha os elementos listados e nenhuma marca real.

## Mudança depois da 1ª versão (18/12, pedido do dono)
O "Pendurar na conta" (4ª opção do caloteiro, com caderninho que devolvia aos poucos) saiu. No lugar entrou um problema
só do Bar, **📒 Conta pendurada** (`problemas.tipos.fiado`, peso 3, 25 min de vendas, `ramo: 'bar'`), com resistência
**Freguês honesto** e minigame **Achar no caderninho** (`minigames.caderninho`: 3 rodadas de 6, 5 e 4 s, 6 nomes; 25% por
nome achado, teto 85% com bônus) e série **📒 Caderninho em dia** (5/50/250). A TV sorteia programas fora do dia de jogo.
