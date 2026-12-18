# 🎨 Personalização do dono e decoração da loja — desenho

Data: 18/12/2026 · Pedido do dono do jogo (2º da fila nova) · Versão prevista: 6.3

## Por quê
O jogador quer sentir que a loja e o dono são **dele**, e que isso continua quando vende uma loja e abre outra.
Os itens especiais também são uma recompensa nova pelas conquistas (como os pets especiais), com bônus pequenos.

## Decidido com o dono
- Duas partes: **👤 Dono** e **🏪 Loja**.
- **Básicos de graça e sem bônus** (só visual). **Itens especiais com bônus**, nos dois lados.
- Itens especiais saem **pelas conquistas, como os pets especiais**: o bônus só vale com o item em uso.
- **Desenhados no traço da cena** (SVG/CSS como o gato, os pets novos e o Bar), nada de emoji solto.

## Metas, não-metas, anti-metas
- Meta: cardápio fácil de usar, boneco e loja mudando ao vivo, escolha vale para todas as lojas.
- Não-meta: trocar piso, parede e toldo (são do ramo; o Bar perderia o azulejo). Itens à venda por dinheiro ou ⭐.
- Anti-meta: bônus que dispara o ritmo das lojas (todos os especiais juntos ficam perto de +25%, como as conquistas
  antigas; conferir no simulador que o ritmo continua ~13,7 lojas em 14 dias com tudo equipado no fim).
  Item que cobre o balcão, a porta, os balões ou os clientes.

## Onde fica
Botão **🎨 Personalizar** em ⚙️ Ajustes (perto de "Pet da loja"). Abre uma janela com duas abas (👤 Dono / 🏪 Loja),
uma prévia grande no topo (o boneco do dono; na aba Loja, a cena em miniatura) e os espaços em fileiras de botões.
Item especial bloqueado aparece com 🔒 e a conquista que libera ("🥈 prata em Pé no acelerador"), como os pets.

```
🎨 Personalizar         [👤 Dono] [🏪 Loja]
        (boneco grande)
Pele      ● ● ● ● ● ●
Cabelo    ● ● ● ● ● ● ●   Corte: curto franja coque longo cacheado careca
Camisa    ● ● ● ● ● ● ● ●
Chapéu    nenhum · boné · 👒 palha (+5% clientes) · 👑 coroa 🔒
Óculos    nenhum · grau · 🕶️ escuros 🔒
Roupa     avental · 👔 terno 🔒 · 🌺 camisa florida 🔒
Acessório nenhum · 📿 corrente de ouro 🔒
```

## 👤 Dono
Básicos (grátis): pele (6 tons de `PELES`), cor do cabelo (7 de `CABELOS`), corte (`PENTEADOS`), cor da camisa
(8 cores), chapéu (nenhum / boné na cor escolhida), óculos (nenhum / de grau), roupa (avental, o de hoje).
Padrão = o dono de hoje (pele 1, cabelo 1, curto, camisa verde, boné laranja, avental).

Especiais (espaço · item · como libera · bônus):
| Espaço | Item | Libera | Bônus |
|---|---|---|---|
| Chapéu | 👒 Chapéu de palha | 🥈 Freguês de carteirinha (10.000 clientes) | +5% de clientes |
| Chapéu | 👑 Coroa | 🥇 Tapete dourado (10.000 VIPs) | Clientes gastam +5% |
| Óculos | 🕶️ Óculos escuros | 🥈 Pé no acelerador (500 frenesis) | Frenesi dura +3 s |
| Roupa | 👔 Terno | 🥈 Rios de dinheiro (R$ 10 bi faturados) | +3% de vendas |
| Roupa | 🌺 Camisa florida | Secreta 🌙 Coruja da madrugada | Presente diário +25% |
| Acessório | 📿 Corrente de ouro | 🥈 Briga de rua (5 rivais) | +5% de desconto nos minigames |

## 🏪 Loja
Básicos (grátis): cor do letreiro (6), tapete (o de hoje / listrado / redondo liso), planta do balcão (vaso de hoje /
cacto), quadro (nenhum / paisagem simples), enfeite do balcão (nenhum / sino de hoje).

Especiais:
| Espaço | Item | Libera | Bônus |
|---|---|---|---|
| Letreiro | 💡 Letreiro neon (pisca) | 🥈 Mão na massa (400 toques nas peças) | +5% de clientes |
| Tapete | 🟥 Tapete vermelho | 🥈 Entrega garantida (100 encomendas) | +3% de vendas |
| Planta | 🌿 Samambaia | 🥈 Inabalável (10 crises superadas) | Problemas 3% mais leves |
| Quadro | 🖼️ Quadro de moldura dourada | Secreta 🧘 Gestão de ouro | +3% de vendas |
| Balcão | 🐱 Gato da sorte (acena) | Secreta 🥂 Noite de gala | Clientes gastam +5% |
| Balcão | 🏆 Troféu | 🥈 Caderninho em dia (50 fiados) | +1 h de vendas com o jogo fechado |

Os ramos com cena própria (Bar, Shopping etc.) mantêm piso/parede/toldo; os itens ficam nos lugares que todo ramo tem
(letreiro do toldo, tapete do chão, planta e enfeite no balcão, quadro na parede onde não houver TV/janela).
No ramo em que o espaço do quadro está ocupado (ex.: Bar com quadro de giz), o quadro escolhido não aparece, mas o
bônus vale (a escolha é do jogador, não do ramo).

## Regras
- Escolhas em `settings` (vão para o backup e a nuvem; continuam entre lojas, como o pet).
- Bônus pela mesma conta dos pets (`bonus()`): só item ganho e em uso. Save antigo sem campos = dono e loja de hoje.
- Ganhou um item novo → aviso "🎁 Item novo para personalizar: 👑 Coroa" e bolinha em ⚙️ Ajustes até abrir o cardápio.
- Clientes e funcionários continuam sorteados; só o dono muda.
- Menos animação / reduced motion: neon e gato da sorte param.

## Abordagens consideradas
1. **Desenhados no traço da cena** (escolhida): combina com a cena e permite animação; mais tempo por item.
2. Emojis por cima: rápido, mas com cara de emoji solto (o dono não gostou nos pets antigos).
3. Dono desenhado + loja com emoji: dois estilos lado a lado.

## Para o construtor decidir
Forma exata de cada desenho, posições finas na cena, cores dos básicos, ordem dos botões, textos do FAQ/notas.
Entrega: cache `sw.js` v58, `NOVIDADES` 29, nota 6.3 em `notas.js`, FAQ ("Como personalizo o dono e a loja?").
