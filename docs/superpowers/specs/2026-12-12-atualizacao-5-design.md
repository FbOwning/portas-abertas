# Atualização 5: Dinheiro e dívidas (desenho)

**Data:** 12/12/2026 · Duas entregas: **5a "o nome na praça"** (score, banco, boleto, caloteiro) e **5b "o lado escuro"**
(agiota + 5 ramos novos, um por venda da 8ª à 12ª).

## Por quê
Ideias 1, 2, 3 e 8 do dono, juntas: o dinheiro passa a ter consequência. Hoje o empréstimo só existe na crise, o boleto
tem juros fixos (deixar parado só custa os 10% de vendas da pendência) e o minigame do caloteiro é fácil demais
(24 toques em 4 s dão 80%; com Lábia e conquistas chega a 98–100%), então nenhum outro jeito de cobrar faria sentido.

**Sucesso:** o banco vira estratégia (investir antes de ter o dinheiro), o agiota vira tentação arriscada, o boleto
dá medo de verdade e cada jeito de cobrar o caloteiro tem um motivo para ser escolhido.
**Anti-objetivos:** falência fácil (continua só para quem gasta sem cuidado); violência explícita (o "tirar
satisfação" é desenho animado, nuvem de poeira); tirar algo que o jogador já ganhou.
**Fora do escopo:** rebalancear os outros minigames e a Lábia em geral (vai para o rebalanceamento geral, logo depois).

## Abordagens consideradas
- **Entrega:** A) tudo junto; **B) 5a + 5b (escolhida em 12/12)**: a 5a resolve o caloteiro fácil antes; o agiota
  depende do score, que já existe quando ele chegar; cada parte é calibrada e revisada sozinha.
- **Mensagem do grupo:** uma só, depois da 5b (pedido do dono na Atualização 4).

## 5a — Caloteiro: três jeitos de cobrar (decidido em 12/12)
| Jeito | Quanto recupera | Custo / risco |
|---|---|---|
| 🙋 Você mesmo (minigame) | até ~65% (com Lábia e bônus, teto de 75% neste minigame) | nenhum; exige habilidade |
| 🧑‍💼 Cobrador | recupera 85–100% e fica com 25% (líquido ~65–75%) | demora alguns minutos; funciona com o jogo fechado |
| 😤 Tirar satisfação | 100% + 20% de "juros" com ~65% de chance | se der ruim: perde tudo, multa e clientes com medo por alguns minutos |
- Minigame mais difícil: ~32 toques em 4 s; desconto máximo 65%; Lábia/bônus somados nunca passam de 75% *neste* minigame.
- Números finais pelo simulador. Nenhum método domina sempre.

## 5a — Score de crédito
- Medidor 0–1000 na aba ⭐ Progresso. Faixas: 🟢 **Nome limpo** (700+), 🟡 **Atenção** (400–699), 🔴 **Nome sujo** (<400).
- Começa em 700 (saves antigos também). Continua depois de vender a loja (é o nome do dono).
- **Sobe:** pagar boleto (mais se for logo), quitar empréstimo, cada hora jogada sem nada atrasado (devagar).
- **Desce:** boleto protestado, prazo do empréstimo à vista estourado, parcela/dívida antiga, pegar com o agiota (5b).

## 5a — Banco a qualquer hora
- Botão no painel (aba Loja ou Crescer). Escolhe o valor; limite proporcional ao faturamento; score melhor →
  limite maior e juros menores. **Nome sujo → o banco nega.**
- **Parcelado:** vira dívida paga com parte das vendas por minuto (como hoje), juros ~30%.
- **À vista:** juros ~15%, mas com prazo (ex.: 24 h) para pagar tudo de uma vez. Estourou: score cai muito e vira
  parcelado com multa.
- **Quitar agora** com desconto nos juros restantes.
- O empréstimo da crise continua (é o mesmo banco: vira dívida parcelada); com nome sujo ele também é negado.

## 5a — Boleto mais punido
- Juros crescem a cada hora parado (também com o jogo fechado).
- Depois de ~6 h vira **protesto**: score cai, multa, banco nega empréstimo até pagar.
- O minigame do boleto não muda nesta atualização.

## 5b — Agiota
- Empresta sempre (nome sujo e na crise também), dinheiro na hora; juros começam em ~50% e crescem a cada hora.
- Pegar com ele baixa o score.
- Algumas horas sem pagar → **visita do agiota**: personagem de óculos escuros na loja, leva uma evolução e assusta os
  clientes por alguns minutos. Na crise é mais uma saída (a mais rápida e a mais perigosa).

## 5b — Cinco ramos novos, um por venda (revisto em 14/12)
**Por quê:** depois da Loja de games (7 vendas) nada de novo aparece; quem joga há mais tempo precisa de uma meta a cada
loja vendida. Pedido do dono: 5 ramos que liberam **um de cada vez**, só depois do último. Academia e Shopping (já
desenhados) entram nos 5; o Shopping continua sendo o grande final.

| Vendas | Ramo | Jeito de vender | Peça (toque) | Poder |
|---|---|---|---|---|
| 8 | 🏋️ **Academia** | **mensalidades**: parte das vendas não depende de cliente (rende igual fechado); poucos avulsos; picos 6h–9h e 18h–21h | **Esteira** "Treino pesado!" → próximos 3 clientes compram suplemento (gastam mais) | *Aula aberta* (mais clientes) |
| 9 | 🌸 **Floricultura** | movimento médio; **datas das flores** (evento só do ramo, como a Loja de roupas): Dia das Mães, Namorados, Finados, Dia da Mulher; mais forte nas datas reais | **Buquê pronto** "Buquê pronto! toque" → venda direta (entrega, como a moto) | *Semana das flores* |
| 10 | 🍣 **Restaurante japonês** | gasto alto, VIP um pouco acima; **dois picos**: almoço 11h–14h e jantar 19h–23h, vazio de madrugada | **Esteira de sushi** "Rodízio! toque" → próximos 2 clientes gastam bem mais | *Festival de temaki* |
| 11 | 🏨 **Pousada** | poucos hóspedes, diárias caras; **rende mais com o jogo fechado**: +2 h no limite de horas fora | **Recepção** "Check-in! toque" → entra 1 hóspede VIP | *Alta temporada* |
| 12 | 🏬 **Shopping** | ramo final: muitos clientes e gasto alto, despesas maiores (aluguel); evento próprio *Feirão de fim de semana* | **Escada rolante** "Lotou a escada!" → entram 3 clientes | *Liquidação do shopping* |

- Mesmo molde dos outros: toque opcional, poder com recarga, melhoria própria, nomes do 🎲, itens de encomenda, cena
  própria (decoração, peça e cor do toldo).
- A tela de escolher o ramo já mostra os trancados com 🔒 e "Venda mais N loja(s)"; continua assim, na ordem da fila.
- Calibração: cada ramo novo rende um pouco mais que o anterior (Academia ≈ Loja de games; Shopping o maior lucro, mas o
  mais difícil); nenhuma loja passa de 2 dias.
- Conquista "Faz de tudo" (ramos diferentes): metas 3/6/10 continuam; avaliar uma 4ª meta em 17 na série.
- **Não é:** um ramo que libera por outra coisa que não vendas; ramos que se substituem (todos continuam escolhíveis).

## Para quem constrói
- Saves antigos abrem sem perder nada: score 700, dívida atual vira empréstimo parcelado, boletos pendentes começam a
  contar os juros novos a partir da atualização (sem protesto retroativo).
- Tudo que corre com o jogo fechado (juros do boleto, prazo do à vista, cobrador, juros do agiota) é calculado no
  `advance`, com teste de jogo fechado por 12 h.
- Falência continua possível só para quem gasta sem cuidado (simulador: perfil gastador).
- Novidades nº 16 (5a) e nº 17 (5b), FAQ e cache em cada entrega.
