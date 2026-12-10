# Atualização 2: peças dos ramos + Mercadinho e Loja de roupas (desenho)

Data: 10/12. Desenho combinado com o dono do jogo, pergunta por pergunta.
Substitui a "Entrega 2" do desenho da Loja viva (2026-12-08-loja-viva-design.md): lá a
peça era uma estação obrigatória com operador e perda de clientes. Agora a peça é opcional
e só dá bônus.

## Por que
Hoje os 6 ramos usam a mesma cena (porta, prateleira, balcão) e só mudam cores, produtos e
alguns números. O dono quer que cada ramo tenha um jeito próprio de jogar. Pelo formulário,
os 4 testadores estão na Padaria, porque ela é o único ramo novo liberado na 1ª venda.

## Objetivos
1. **Peça própria por ramo**, com toque opcional e um poder para ativar. Nesta atualização:
   Lojinha, Padaria, Mercadinho e Loja de roupas. Oficina, Salão, Pizzaria e Farmácia ficam
   para a Atualização 2b, logo depois, usando o mesmo molde.
2. **Dois ramos novos:** 🛒 Mercadinho e 👗 Loja de roupas.
3. **Escolha real na 1ª venda:** o Mercadinho libera junto com a Padaria.

## Não objetivos
- Peças de Oficina, Salão, Pizzaria e Farmácia (2b).
- Mudar a progressão, a despesa ou a crise (feitas na Equilíbrio).
- Datas especiais por calendário real como mecânica principal (ver Loja de roupas).

## Anti-objetivos (seria um fracasso mesmo funcionando)
- A peça virar obrigação: quem não toca **não pode vender menos que hoje**.
- Peça que cansa: pedir toque o tempo todo.
- Bônus calculado só na cena (o erro da prateleira que enchia sozinha): **quem conta
  dinheiro é o motor**.
- Peça mudar o ritmo com o jogo fechado.

## Jeitos considerados
- **A) Molde de peça na configuração (escolhido pelo dono).** Cada ramo descreve a peça em
  `config.js` (toque, poder, duração, recarga, efeitos, melhoria). O motor trata poder,
  recarga e bônus igual para todos; a cena desenha e avisa quando a peça pede toque.
  A favor: a 2b vira quase só configuração e desenho; números num lugar só, fáceis de
  calibrar. Contra: esta atualização demora um pouco mais.
- B) Cada peça programada do seu jeito. Sai um pouco antes, mas a 2b refaz tudo 4 vezes e
  fica mais fácil desequilibrar.
- Descartado: bônus só na cena (motor e cena discordam; já deu bug).

## Regra geral das peças (decidido)
- Cada peça tem: **toque opcional** que dá bônus; **poder** para ativar quando quiser, com
  duração e recarga; **melhoria própria** na loja de melhorias.
- Quem toca e ativa na hora certa ganha **uns 10 a 15% a mais** na loja; quem não toca vende
  igual a hoje. Valores exatos saem do simulador.
- **Jogo fechado:** a peça não faz nada; a loja rende igual a hoje.
- **Crise:** o poder não pode ser ativado (igual ao Frenesi). *(chamada minha, aprovada)*
- O poder e o Frenesi podem rodar juntos. *(chamada minha; conferir no simulador que a soma
  não passa do razoável)*

## As 4 peças (decidido)
| Ramo | Peça | Toque (opcional) | Poder | Melhoria |
|---|---|---|---|---|
| 🏪 Lojinha | Vitrine | às vezes alguém para na rua olhando; tocar faz entrar (vira cliente) | "Vitrine nova": mais clientes por 1 min | "Vitrine decorada": aumenta o efeito |
| 🥖 Padaria | Forno | a fornada vai assando; quando doura, tocar tira: a próxima leva de clientes gasta mais (pão quentinho). Sem toque, sai sozinha, sem bônus | "Pão saindo!": fila na porta por 1 min | "Forno maior": assa mais rápido |
| 🛒 Mercadinho | Ilha de ofertas (separada da prateleira) | tocar repõe a ilha; cliente que passa nela leva 1 item a mais | "Ofertão" por 1 min: cada cliente leva 2 itens (vende muito mais, prateleira esvazia 2× mais rápido) | "Ilha maior" |
| 👗 Loja de roupas | Provador | às vezes um cliente entra no provador; tocar no espelho ("Ficou lindo!") faz ele levar 2 peças | "Liquidação" por 1 min 30 s: muito mais clientes, cada um gastando menos | "Provador com espelho grande" |

## Ramos novos (decidido)
### 🛒 Mercadinho: "Muito movimento, prateleira grande"
- Clientes ×1,3, gasto ×0,8 (perto da Lojinha).
- Prateleira com o **dobro** da capacidade; cada cliente tira 1 item, esvazia rápido.
  Sem Estoquista, perde mais clientes que os outros ramos. É o ramo que ensina estoque.
- Diferente da Padaria (fila enorme, compra barata, sem pensar em estoque).

### 👗 Loja de roupas: "Datas especiais"
- Clientes e gasto parecidos com a Lojinha; vendas um pouco acima (ramo de 6ª loja).
- **Datas especiais inventadas**, como os eventos: um evento só dela entra no sorteio
  junto com Chuva, Feriado etc. Nomes sorteados: "Dia do Look Novo", "Semana da Moda",
  "Queima de Estoque", "Festival de Verão", "Dia da Amiga", "Desfile na Rua".
  Proposta: dura 2 min, ~+80% de clientes, mais frequente que os outros eventos
  (uma a cada 10–15 min de jogo aberto).
- **Datas reais aumentam o bônus:** Dia das Mães, dos Namorados, dos Pais, Black Friday
  (última sexta de novembro) e a semana antes do Natal. No dia: aviso "🎁 Hoje é Dia das
  Mães! Datas especiais em dobro"; as datas inventadas vêm com o dobro da frequência e
  ~+150% de clientes.
- Fora das datas, vende um pouco abaixo da Lojinha, para a média ficar justa.
- Jogada forte do ramo: ativar a Liquidação durante uma data especial.

## Ordem de liberação (decidido)
| Lojas vendidas | Libera |
|---|---|
| 0 | Lojinha |
| 1 | Padaria e **Mercadinho** |
| 2 | Oficina |
| 3 | Salão |
| 4 | Pizzaria |
| 5 | Farmácia |
| 6 | **Loja de roupas** |
Nenhum ramo atual muda de lugar.

## Tela (decidido)
- A peça aparece desenhada na cena (vitrine na frente, forno atrás do balcão, ilha no meio,
  provador no canto). Quando pede toque, um balãozinho pula em cima dela (como o
  "VAZIA! toque p/ repor").
- Botão do poder na fileira do Frenesi, ao lado dele: brilha pronto, mostra a recarga,
  barrinha de tempo durante o efeito.

```
┌──────────────────────────────────┐
│  [ cena da loja ...           ]  │
│   🥖 forno  ✨ "Dourou! toque"   │
│  ⚡ Frenesi      🥖 Pão saindo!  │
│   pronto          em 2:30        │
└──────────────────────────────────┘
```
- Primeira vez no ramo: balão rápido explicando a peça. FAQ ganha uma pergunta por peça e
  as respostas dos ramos novos.
- Cada ramo novo: ~90 nomes para o dado 🎲, produtos da prateleira, frases dos
  funcionários, itens de encomenda ("caixas de compras", "looks"), cores da cena.
- Melhorias das peças custam como as outras e crescem com o tamanho da loja.
- Novidades nº 8; cache v22.

## Restrições
- JS puro, mesmos arquivos (config.js, engine.js, scene.js, ui.js, faq.js); celular primeiro
  (iPhone 13), sem barras de rolagem no PC.
- Save antigo continua valendo: quem já passou da 1ª e da 6ª venda recebe os ramos novos
  liberados; peças começam sem melhoria e com o poder pronto.
- Testes antes do código no motor; simulador ganha as peças (perfil que toca e perfil que
  não toca); Playwright sem erro no console; revisão de código antes de publicar;
  main só com o ok do dono.

## Chamadas minhas (conferir)
- Encomenda: cada cliente conta 1, mesmo levando 2 itens no Ofertão ou 2 peças no Provador
  (o bônus é em dinheiro, não em contagem); VIP continua valendo 3.
- Datas reais: Dia das Mães = 2º domingo de maio; Namorados = 12/06; Pais = 2º domingo de
  agosto; Black Friday = última sexta de novembro; Natal = 18 a 24/12. Pela hora do aparelho.
- O evento de data especial só entra no sorteio quando o ramo é a Loja de roupas.
- A melhoria da peça só aparece na loja de melhorias do ramo dela.

## Fica para o construtor
- Formato exato do molde no config e como o motor recebe os toques da cena (seguir o padrão
  de `setShelfWorking`/toque da prateleira: a cena avisa, o motor decide e conta).
- Durações, recargas, chances de "pedir toque" e tamanhos dos bônus, dentro do alvo de
  10–15% para quem joga ativo e 0% de perda para quem não toca.
- Posições e desenho das peças na cena, sem tampar a prateleira, o balcão nem os bonecos.
- Multiplicadores finais dos ramos novos, mantendo a regra do ritmo da Equilíbrio
  (nenhuma loja passa de 2 dias para o jogador comum).
- Listas de nomes, frases, produtos e itens de encomenda.
