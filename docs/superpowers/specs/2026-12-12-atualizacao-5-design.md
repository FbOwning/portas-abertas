# Atualização 5: Dinheiro e dívidas (desenho)

**Data:** 12/12/2026 · Duas entregas: **5a "o nome na praça"** (score, banco, boleto, caloteiro) e **5b "o lado escuro"**
(agiota + 2 ramos novos).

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

## 5b — Dois ramos novos (escolhidos pelo Claude)
Mesmo molde dos outros: toque opcional, poder com recarga, melhoria própria, nomes do 🎲, itens de encomenda.
- **🏬 Shopping** — ramo final, libera com **10 lojas vendidas**. Muitos clientes e gasto alto, mas despesas maiores
  (aluguel de shopping). Peça **Escada rolante**: "Lotou a escada!" → entram 3 clientes. Poder *Liquidação do
  shopping*. Evento próprio *Feirão de fim de semana*.
- **🏋️ Academia** — libera com **8 lojas vendidas**. Renda de **mensalidades**: parte das vendas não depende de
  cliente na loja (rende igual com o jogo fechado); poucos clientes avulsos; picos 6h–9h e 18h–21h. Peça **Esteira**:
  "Treino pesado!" → os próximos 3 clientes compram suplemento (gastam mais). Poder *Aula aberta*.
- Calibração: Academia ≈ Loja de games; Shopping o maior lucro, mas o mais difícil; nenhuma loja passa de 2 dias.

## Para quem constrói
- Saves antigos abrem sem perder nada: score 700, dívida atual vira empréstimo parcelado, boletos pendentes começam a
  contar os juros novos a partir da atualização (sem protesto retroativo).
- Tudo que corre com o jogo fechado (juros do boleto, prazo do à vista, cobrador, juros do agiota) é calculado no
  `advance`, com teste de jogo fechado por 12 h.
- Falência continua possível só para quem gasta sem cuidado (simulador: perfil gastador).
- Novidades nº 16 (5a) e nº 17 (5b), FAQ e cache em cada entrega.
