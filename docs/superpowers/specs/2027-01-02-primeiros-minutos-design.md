# Primeiros minutos de quem nunca jogou (bloco 2 da revisão, versão 7.8) — AGUARDANDO O OK DO DONO

**Para quê:** o dono quer trazer 20 a 50 pessoas desconhecidas. Quem chega hoje passa por 10 telas, gasta tudo em segundos e
espera quase 5 minutos sem comprar nada.

## Medido (150 jogadores simulados, com clientes, frenesi e encomendas)
| | Hoje | Proposta |
|---|---|---|
| Maior espera sem comprar, nos 5 primeiros minutos | 288 s | 162 s |
| Evoluções compradas em 5 min | 4 | 8 |
| 1º problema | aos 2 min, custa R$ 403 com R$ 288 em caixa | aos 4 min, custa R$ 120 com R$ 346 |
| Meta da 1ª loja, com o jogo aberto direto | 95 min | 87 min |

Nas lojas seguintes nada muda. O simulador supõe quem compra assim que pode; é comparação, não previsão.

## 1. Tutorial de 3 passos
1. **caixa**: "Este é o **caixa** da sua loja. Ele sobe sozinho com as vendas, até com o jogo fechado." (+ aviso da contagem anônima, obrigatório)
2. **rapidoLinha**: "Este botão **evolui a loja** com 1 toque. Loja melhor vende mais."
3. **meta**: "Bata a **meta**, venda a loja, ganhe **estrelas ⭐** e abra uma maior. Boa sorte! 🍀"

"Pular" continua. "Ver o tutorial" em Ajustes mostra os mesmos 3. Ao terminar, a tela volta ao topo (B4 da revisão).
O resto é explicado quando acontece, uma vez, em uma linha acima do cartão: 1º problema ("Cada problema corta suas vendas.
Negocie para pagar menos.") e 1ª encomenda ("Aceite e atenda os clientes antes do tempo acabar.").

## 2. Primeiros passos (metas curtas)
Cartão "🌱 Primeiros passos" logo abaixo dos botões da loja, uma meta por vez, com barra. Prêmio cai sozinho, com moedas e aviso.

| # | Meta | Prêmio | Chega em |
|---|---|---|---|
| 1 | Compre sua 1ª evolução | R$ 100 | 3 s |
| 2 | Atenda 8 clientes | R$ 200 | 43 s |
| 3 | Use o Frenesi ⚡ | R$ 250 | 44 s |
| 4 | Atenda 18 clientes | R$ 250 | 1min50 |
| 5 | Resolva o 1º problema | R$ 300 | 4min20 |
| 6 | Atenda 45 clientes | R$ 350 | 5min30 |
| 7 | Tenha 9 evoluções | R$ 500 | 9min30 |

Total R$ 1.950. Entra no caixa, **não conta para a meta** da loja (como o presente do dia). No fim: "🎓 Loja no caminho certo!
Agora siga as missões em ⭐ Progresso." e o cartão some para sempre. Só para jogo novo na 1ª loja; falência não repete.
Conta o que já foi feito: quem usou o Frenesi antes recebe na hora. Quem já joga não vê nada.

## 3. Ordem das janelas
Nome da loja logo após o tutorial. Presente do dia 60 s depois; Vitrine 60 s depois do presente, nunca por cima de outra janela.
Até o primeiro toque em evoluir são 4 telas (3 passos + nome), contra 10.

## 4. Primeiro problema e primeira encomenda
Só na 1ª loja de um jogo novo: problema aos 4 min, valendo no máximo 30% do caixa na hora (mínimo R$ 40); encomenda aos 7 min.

## 5. "Começar!" nos minigames (para todos)
Fiscal, caderninho e estoque esperam o botão, como a disputa. O calote já tem uma tela de escolha; o boleto não tem tempo correndo.
Fechar antes de começar não gasta a tentativa. A entrega continua segura (`segurarEntrega` roda de novo no Começar).

## Testes
Motor: cada meta paga uma vez, ordem, feito antes, não soma em `earnedThisRun`, save antigo sem cartão, falência, limite de 30%.
Tela: 320 e 393 px, escuro, sem duas janelas juntas, minigame parado até o Começar. `node tools/simular.js` sem mudança a partir da 2ª loja.
