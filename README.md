# Portas Abertas

Jogo idle em português: você abre uma loja e precisa mantê-la aberta.
Web app instalável na tela inicial do iPhone, funciona sem internet.

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `config.js` | **Todos os números do jogo.** Ajuste aqui. |
| `engine.js` | Regras (tempo fora, problemas, crise, falência, recomeço). |
| `ui.js`, `index.html`, `style.css` | Tela. |
| `sound.js` | Sons gerados na hora (liga/desliga no menu). |
| `scene.js` | Lojinha animada: equipe, clientes, letreiro com o nome, janela com o céu da hora real, gente passando na rua, porta que abre, gato, quadro de encomendas e efeitos. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalação e modo offline. |
| `tests/` | Testes das regras: `npm test` (precisa de Node 18+). |
| `tools/simular.js` | Jogador robô para conferir o ritmo: `node tools/simular.js 14 20` (dias, jogadores). Com `PERFIL=gastador` simula quem não guarda reserva. |

## Regras desta versão

- A loja vende e gasta sozinha; fora do jogo rende por até 8 horas.
- Problemas chegam a cada 25–50 min. Fora do jogo acumulam até 3. Com você
  presente e 3 pendentes, o próximo faz o mais antigo ser cobrado sozinho.
- Cada pendência corta 10% das vendas.
- Cada punição sofrida dá 10% de resistência àquele tipo (máximo 50%), para sempre.
- Com o jogo aberto, clientes entram (6/min, +15% por nível de Divulgação) e cada um
  paga de verdade R$ 1,50–4,00 (+20% por nível de Atendimento). 4% de chance de VIP
  (+1% por nível de Atendimento), que gasta 15x a 30x.
- Frenesi de vendas (botão ⚡): 30s com 2,5x clientes gastando +30%; recarrega em 5 min.
  Megafone aumenta a duração e encurta a recarga.
- Evoluções: Estoque, Divulgação, Atendimento, Contador (−8% de despesas e −2% em boletos
  e multas por nível), Loja online (+1h fora e +5% de vendas por nível) e Megafone (frenesi).
- Meta por loja: faturar R$ 25.000 (x1,7 a cada loja vendida). Batida a meta, dá para
  vender a loja: +2 estrelas e abre uma loja nova.
- Ponto melhor: cada loja nova é maior (vendas, gasto dos clientes, custos e aluguel
  crescem: ×1,02, ×1,05, ×1,10, ×1,15 e depois ×1,68 por loja). O número de clientes não muda.
- Rede de lojas: a loja vendida vira filial e rende 10% do que vendia, com o jogo aberto ou
  fechado. Para junto com a loja na crise. Lista na aba ⭐ Progresso.
- Despesa: da 3ª loja em diante entra imposto de 35% sobre as vendas da loja (não da rede);
  o Contador e o Pão-duro reduzem a despesa toda.
- Árvore de talentos: estrelas compram talentos permanentes em 5 ramos (Vendas, Gestão,
  Habilidade, Equipe e Ofício), mais a Maestria ♾️ (abre com tudo completo; +1% de vendas por nível,
  nível n custa n estrelas, sem limite). Dá para refazer de graça. Talentos de começo (caixa e estoque) valem na
  hora em que você compra, uma vez por loja.
- Nome da loja: escolhido depois do tutorial, aparece no letreiro e passa para as
  próximas lojas. Trocar na aba ⚙︎ Ajustes.
- Encomendas (com o jogo aberto): um cliente pede N compras em 2min30; VIP conta 3.
  Aceite, atenda a tempo e ganhe ~25 min de vendas. Recusar ou perder não custa nada.
  O pedido é 100% dos clientes esperados; Chuva durante o prazo diminui o pedido.
- Tutorial na primeira vez; estatísticas na aba ⭐ Progresso e som na aba ⚙︎ Ajustes.
- Missões: 3 por rodada, rodada nova a cada 8 horas (a nova substitui a anterior), e
  presente por dias seguidos (cresce até o 7º dia).
- Eventos aleatórios com o jogo aberto: chuva, feriado, influenciador e promoção do fornecedor.
- Equipe: Caixa ágil, Vendedora e Estoquista (custam para contratar e têm salário).
- Loja viva: cada funcionário faz a sua função na cena (Caixa cobra, Vendedora recebe na
  porta, Estoquista repõe). A prateleira esvazia a cada venda; vazia, o cliente vai embora.
  O Estoquista repõe da metade para baixo; sem ele, o dono repõe quando está quase acabando.
  Toque na prateleira para repor 1 item.
- Ramos: Lojinha, Padaria, Mercadinho, Oficina, Sorveteria, Salão, Pet shop, Pizzaria, Cafeteria, Farmácia, Loja de roupas e Loja de games, liberados vendendo lojas;
  cada um com clientes, gastos e visual próprios. A Pizzaria lota à noite (17h–3h, pela hora
  do celular, com o jogo aberto) e a Farmácia tem menos problemas, mas frenesi mais fraco.
- Ramos novos (Atualização 2): 🛒 Mercadinho libera na 1ª venda, junto com a Padaria (prateleira em
  dobro, mas cada cliente tira 2 itens: o Estoquista pesa mais); 👗 Loja de roupas libera na 6ª,
  com datas especiais inventadas (2 min, +80% de clientes) que valem mais nas datas reais
  (Dia das Mães, Namorados, Pais, Black Friday e 18 a 24/12).
- Ramos novos (Atualização 4b): ☕ Cafeteria libera na 4ª venda (pico das 6h às 11h; a Chuva traz
  clientes; Máquina de espresso faz entrar 2 clientes); 🎮 Loja de games libera na 7ª (VIP 2× mais comum;
  Fliperama: o próximo cliente paga +80%; evento próprio Lançamento).
- Ramos novos (Atualização 3b): 🍦 Sorveteria libera na 2ª venda (muitos clientes baratos, pico das
  12h às 17h, perde mais na Chuva); 🐾 Pet shop libera na 3ª (poucos clientes caros; alguns chegam
  com o bichinho).
- Peças dos ramos (Lojinha: Vitrine · Padaria: Forno · Mercadinho: Ilha de ofertas · Loja de roupas:
  Provador · Oficina: Elevador de carro · Salão: Cadeira com espelho, o toque faz o cliente virar VIP ·
  Pizzaria: Moto de entrega, venda sem cliente na loja · Farmácia: Balcão de receitas · Sorveteria:
  Balcão de sabores · Pet shop: Banheira de banho e tosa, o banho pronto entra no caixa na hora): a peça pede toque de vez em quando (bônus para os próximos clientes) e tem um poder
  no botão verde, com recarga. Tudo opcional e só com o jogo aberto: quem não toca vende igual;
  quem toca ganha uns 10 a 16% a mais (`node tools/simular-pecas.js`). Cada peça tem uma melhoria
  própria, que só aparece no ramo dela (custo baixo: com o custo antigo, comprar deixava o jogo mais lento).
- Botão rápido de evolução (abaixo do Frenesi): compra a evolução que mais aumenta o lucro por minuto com o jogo
  aberto pelo preço; quando essas acabam, as outras, da mais barata.
- Sons gerados pelo jogo (sem arquivos): efeitos, sino da porta, burburinho conforme os clientes, chuva, som de cada
  peça e pet, e música calma opcional (🎵 no menu, começa desligada). Tudo para com o jogo em segundo plano.
- 13 conquistas, cada uma com um bônus permanente.
- Minigames para cada problema: negociar boleto (toque no centro), cobrar o cliente
  (toques rápidos) e mostrar os papéis ao fiscal. Evento "Entrega": arrumar o estoque.
- Caixa em zero ou menos = crise: a loja para e você escolhe até 3 de 5 saídas; algumas
  cobram um preço depois. O empréstimo vira dívida de 1,3× paga com 20% das vendas, e o
  banco não empresta de novo com dívida aberta. A família ajuda 1 vez por dia. Em crises
  seguidas (sem 2 h de folga), as saídas rendem 20% menos a cada vez e cortar custos corta
  mais (20%, 30%, 40%).
  Se o caixa não voltar ao positivo, a loja quebra. A falência só acontece com
  você presente: fora do jogo a loja no máximo entra em crise e espera.
- No recomeço você mantém nome, estrelas, talentos, resistências e conquistas.
- Pets da loja (aba ⚙︎ Ajustes): gato, cachorro, papagaio, coelho, aquário ou nenhum, com nome (🎲). Só visuais.
- Faísca 🐉, exclusivo do alfa (todo save que abrir até `config.alfa.ate` é marcado; `null` = sem data ainda):
  brilha a cada 12–15 min e o toque traz um cliente dourado (6 min de vendas, nunca menos que um VIP); 1 vez por
  dia espanta um problema antes de nascer. Ganho com o jogo aberto ~5–13% conforme o ramo.
- Missões da semana: 3 por semana (vira na segunda-feira), cada uma paga 2 h de vendas; fechar as 3 dá +1 ⭐.
- Vender a loja pede confirmação. Aparência: modo escuro, letra maior e menos animação.

## Ritmo (simulador, Atualização Equilíbrio)

`node tools/simular.js 40 20`, jogador comum (6 sessões de 4 min por dia):

| Loja | Dias para vender | Rede na renda | Despesa ÷ vendas |
|---|---|---|---|
| 1ª | 0,9 | 0% | 13% |
| 2ª | 0,7 | 6% | 13% |
| 3ª | 1,0 | 11% | 28% |
| 5ª | 1,1 | 16% | 21% |
| 10ª | 0,9 | 12% | 20% |
| 20ª | 0,8 | 13% | 17% |
| 40ª | 0,8 | 13% | 13% |

Nenhuma loja passa de 1,4 dia no simulador (o jogador real costuma ser 2 a 3 vezes mais
lento). Gastador (`PERFIL=gastador`): ~19 crises em 40 dias, nenhuma falência.

Atualização 2: quem não toca nas peças joga no mesmo ritmo (45,4 lojas em 40 dias, contra 45,8
antes). Ramo forçado a vida toda: Lojinha 36,0 · Padaria 37,0 · Mercadinho 37,3 · Loja de roupas
42,3 lojas; nenhuma loja passa de 1,7 dia. Detalhes no plano da Atualização 2.
Atualização 2b: sem tocar, 45,5 lojas (main 45,4); tocando, todos os 8 ramos ficam iguais ou acima
de quem não toca, e nenhuma loja passa de 1,5 dia. Detalhes no plano da 2b.

## Publicar uma atualização

Depois de mudar arquivos, aumente `VERSAO` em `sw.js` (ex.: `portas-abertas-v2`)
para os celulares pegarem a versão nova.
- Interface em 5 abas no rodapé (Loja, Crescer, Equipe, Progresso, Ajustes) com bolinhas de aviso; botão rápido com modo ⭐ melhor / 💲 barato.
- Conquistas em séries (🥉 dinheiro, 🥈 1 ⭐, 🥇 título), 6 secretas, títulos no topo, barras de progresso e 4 pets especiais com bônus (Atualização 4a).
