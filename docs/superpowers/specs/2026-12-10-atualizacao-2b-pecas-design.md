# Atualização 2b: peças da Oficina, Salão, Pizzaria e Farmácia (desenho)

Data: 10/12. Combinado com o dono do jogo. Continua a Atualização 2
(2026-12-10-atualizacao-2-pecas-e-ramos-design.md), que criou o molde de peça.

## Por que
A Atualização 2 deu peça com toque e poder à Lojinha, Padaria, Mercadinho e Loja de roupas,
e já anunciou no grupo as peças dos outros 4 ramos. Com a 2b, todos os 8 ramos têm o seu
jeito próprio de jogar.

## Objetivos
1. Uma peça para cada um destes ramos: 🔧 Oficina, 💇 Salão, 🍕 Pizzaria e 💊 Farmácia, no molde
   da Atualização 2: toque opcional que dá bônus + poder para ativar (com recarga) + melhoria
   própria que só aparece no ramo.
2. Dois efeitos novos no molde: **virar VIP** e **venda sem cliente**.

## Não objetivos
- Ramos novos, mudanças na progressão, despesa, crise ou encomendas.
- Mexer nas peças da Atualização 2.

## Anti-objetivos (os mesmos da Atualização 2)
- Quem não toca **não pode vender menos que hoje**.
- Peça que pede toque o tempo todo.
- Bônus contado só na cena: **quem conta dinheiro é o motor**.
- Peça mudando o ritmo com o jogo fechado.

## Jeitos considerados
- **Reaproveitar o molde da Atualização 2 (escolhido).** As 4 peças entram em `config.js`;
  motor, botão do poder, explicação da primeira vez e melhorias por ramo já existem.
- Descartado: código próprio por peça (duplica o que já está pronto e testado).
- Descartado: juntar com a próxima atualização (atrasa o que já foi anunciado).

## As peças (aprovadas pelo dono)

### 🔧 Oficina: Elevador de carro
- **Toque** "Carro pronto!": o próximo cliente paga +50% (`restam 1, gasto 1.5`). Poucos
  clientes e caros: toque raro e valioso.
- **Poder** "Revisão completa", 1 min: clientes gastam mais (`gasto > 1`).
- **Melhoria** "Ferramentas novas": aumenta o bônus (`bonusMaior`).

### 💇 Salão: Cadeira com espelho
- **Toque** "Escova pronta!": o próximo cliente vira **VIP** (efeito novo).
- **Poder** "Dia de noiva", 1 min 30 s: VIP aparece bem mais (efeito novo, multiplica a
  chance de VIP).
- **Melhoria** "Cadeira premium": pede toque com mais frequência (`intervaloMenor`).

### 🍕 Pizzaria: Moto de entrega 🛵
- **Toque** "Entrega pronta!": a moto sai e entra na hora o valor de uma pizza, sem cliente na
  loja (efeito novo, **venda sem cliente**).
- **Poder** "Noite da pizza", 1 min: mais clientes (`clientes > 1`).
- **Melhoria** "Moto mais rápida": entregas com mais frequência (`intervaloMenor`).

### 💊 Farmácia: Balcão de receitas
- **Toque** "Receita na mão!": os próximos 3 clientes gastam mais (`restam 3, gasto > 1`).
- **Poder** "Plantão 24h", 1 min: mais clientes (`clientes > 1`). Compensa o Frenesi fraco
  da Farmácia.
- **Melhoria** "Balcão organizado": aumenta o bônus (`bonusMaior`).

## Efeitos novos (no motor, valendo para qualquer peça)
- **Virar VIP** — bônus do toque com `vip: true`: os próximos `restam` clientes sorteados
  saem como VIP (mesma conta de valor do VIP de hoje, contam nas estatísticas de VIP e valem
  como VIP na encomenda). Poder com `vip: x`: multiplica a chance de VIP enquanto dura
  (respeitando o teto de 90% que já existe).
- **Venda sem cliente** — bônus do toque com `vendaDireta: n`: ao tocar, o motor sorteia o
  valor de `n` compras normais (o mesmo sorteio de um cliente, sem VIP) e põe no caixa na
  hora. Não tira item da prateleira. **Minha decisão:** conta como 1 venda na encomenda
  (é um pedido de pizza) e nas estatísticas de clientes atendidos. A cena mostra a moto
  saindo e o valor subindo.

## Equilíbrio (igual à Atualização 2)
- Quem não toca vende igual a hoje (ritmo a menos de 5% do main no simulador).
- Quem toca e ativa na hora certa: uns 10 a 15% a mais.
- Nenhuma loja passa de 2 dias para o jogador comum.
- Os números exatos (intervalos, bônus, recargas) saem do simulador.
- **Atenção do Salão:** um VIP vale 15 a 30 compras. Com um toque por minuto, o Salão
  renderia mais que o dobro. O toque da cadeira tem de ser raro (algo como a cada 4 a 6
  minutos) ou o VIP do toque mais fraco; a calibração decide.

## Telas e textos
- Desenho de cada peça na cena, no lugar que melhor couber (decisão de quem programa,
  conferida em fotos): elevador com carro, cadeira com espelho, moto parada na porta,
  balcão de receitas.
- Explicação na primeira vez em cada ramo (já existe), Dúvidas com uma pergunta por peça,
  novidades nº 9, cache novo, README.

## Deixado para quem programa
- Posição e arte de cada peça, as frases de pedido, os números iniciais antes da calibração.
