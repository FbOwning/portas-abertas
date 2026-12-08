# Ramos novos: Pizzaria e Farmácia (desenho aprovado em 08/12/2026)

## Por quê
Da 5ª loja em diante o jogo repete os 4 ramos. O dono do jogo quer variação
(meta: ~2 ramos por atualização) e pediu os dois já na versão em teste.

## Objetivos / não-objetivos
- Dois ramos que jogam diferente, não só números.
- Não virar atalho: rendem um pouco mais que o Salão, nunca muito mais.
- Não punir quem está fora: a regra de hora da Pizzaria só vale com o jogo aberto.
- Fora: Mercadinho (depende da prateleira dos "funcionários em ação").

## Abordagens
- **Escolhida:** reaproveitar o sistema de ramos (multiplicadores, tema, produtos,
  itens de encomenda) + um campo de regra especial lido pelo motor.
- Descartada: ramos como sistemas separados (muito trabalho para pouco ganho).
- Descartada: hora da Pizzaria também offline (conta difícil de testar/equilibrar).

## Desenho
| | Pizzaria | Farmácia |
|---|---|---|
| Libera com | 4 lojas vendidas | 5 lojas vendidas |
| Regra | Hora local, só com jogo aberto: 0–6h ×0,4; 6–11h ×0,6; 11–18h ×1; 18–24h ×1,8 nos clientes | Problemas 40% mais raros; frenesi rende menos (×0,7 no ganho extra) |
| Números | gasto um pouco maior | gasto médio, VIP mais raro |
| Visual | toldo vermelho/verde/branco; 🍕🧀🍅 | toldo branco/verde com cruz; 💊🧴🩹 |
| Encomendas | "pizzas" | "receitas" |

- Pizzaria à noite mostra "🌙 Horário de pico!".
- Novidades nº 3 para quem já joga (os dois ramos e quando liberam). sw v13.
- Calibrar no simulador (números finais são decisão do construtor, dentro da regra acima).
- Testes antes do código; code-review antes de publicar; publicar só com ok do dono.
