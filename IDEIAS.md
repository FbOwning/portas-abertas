# Fila de ideias (nada disto está feito)

Ordem sugerida: das mais rápidas e seguras para as maiores.

## Já publicado (08 a 10/12)
- Loja viva, entrega 1 (funcionários em ação e prateleira na cena).
- Loja nova, nome novo (dado 🎲 por ramo) e Pizzaria com pico das 17h às 3h.
- Janela da loja sem barras de rolagem no PC.
- Atualização Equilíbrio (item 1 abaixo).
- ❓ Dúvidas no menu: perguntas frequentes com busca (`faq.js`, números lidos do config).
- Prateleira só enche com alguém repondo (o dono no caixa não repõe).
- Fileira de baixo da prateleira apoiada na tábua.
- 10–11/12: ajustes da cena (ilha com pés, cadeira de salão, moto maior, provador até o chão, manequim
  na vitrine, rua no vidro da porta), ícones das melhorias das peças e linha da Loja online na volta.
- Atualização 2 (item 2 abaixo): peças da Lojinha, Padaria, Mercadinho e Loja de roupas + os dois ramos novos.
- Atualização 2b: peças da Oficina (Elevador), Salão (Cadeira: toque vira VIP), Pizzaria (Moto: venda sem
  cliente) e Farmácia (Balcão de receitas); melhorias de peça com custo base 40 (antes 350 custavam mais do que rendiam).

Pequenos ajustes que ficaram para depois: ~~linha "Loja online vendeu" conta a rede junto~~ (feito em
11/12: a linha também mostra os +5% por nível e aparece em saídas curtas); painel
da equipe mostra o salário base; "20%" fixo no texto da dívida; gastador com crise a cada ~2 dias.
Da Atualização 2: cliente que desiste na prateleira vazia gasta o bônus do toque; cliente extra
da Vitrine pode passar do limite da cena; no Mercadinho, com 1 item na prateleira, o cliente
paga o item inteiro; texto "em dobro" das datas reais é solto.
Da 2b: VIP do toque do Salão se perde se o cliente desiste na prateleira vazia (~0,2%); missões
"compre 3 evoluções" e "atenda 1 VIP" ficaram mais fáceis; quem volta depois de muito tempo vê o
cartão antigo das peças nas novidades; caixa pisca até 1 s depois da entrega da moto.

## Ordem das próximas atualizações (aprovada em 09/12)
1. ✅ *(feita em 09/12, branch atualizacao-1)* **Equilíbrio:** progressão entre lojas (ponto melhor + rede de lojas), limites da crise,
   despesa crescendo com a loja, encomenda mais desafiadora e Chuva justa. Tudo calibrado
   junto no simulador; sem ramo novo nesta. **+ missões diárias que se renovam** (pedido do
   Victor no formulário, trazido da 3). Despesa e crise mais duras só da 3ª loja em diante.
2. ✅ *(publicada em 10/12)* **Loja viva, entrega 2 + Mercadinho e Loja de roupas** *(desenho:
   docs/superpowers/specs/2026-12-10-atualizacao-2-pecas-e-ramos-design.md)*. Peça com toque
   opcional + poder para ativar + melhoria própria: Vitrine (Lojinha), Forno (Padaria), Ilha de
   ofertas (Mercadinho), Provador (Loja de roupas). Mercadinho libera na 1ª venda junto com a
   Padaria; Loja de roupas na 6ª, com datas especiais inventadas (bônus maior nas datas reais).
   Ajustes da calibração: Provador = cliente gasta +60%; Liquidação só traz +40% de clientes;
   Mercadinho: cada cliente leva 2 itens; Ofertão recarrega em 10 min.
   ✅ **2b (publicada em 10/12; docs/superpowers/specs/2026-12-10-atualizacao-2b-pecas-design.md):**
   Elevador de carro (Oficina), Cadeira com espelho (Salão: toque vira VIP), Moto de entrega
   (Pizzaria: venda sem cliente) e Balcão de receitas (Farmácia), no mesmo molde. Poder do Salão: VIP ×1,5.
3. ✅ **(publicada em 11/12)** Ajustes rápidos + missões semanais (seções 1 e 2) + pets domésticos (sem bônus)
   **+ pet exclusivo do alfa (com bônus forte) + 2 ramos novos: 🐾 Pet shop e 🍦 Sorveteria.**
   Semanais: opção C (dinheiro por missão + 1 ⭐ por fechar as 3). Progresso das conquistas vai para a 4.
   Em duas entregas (desenho: docs/superpowers/specs/2026-12-11-atualizacao-3-design.md):
   ✅ **3a (publicada em 11/12)** pets com nome e dado 🎲 + Faísca 🐉 + semanais + ajustes. Calibração: o Faísca brilha
   a cada 12–15 min e o dourado paga 6 min de vendas (nunca menos que um VIP), ~5–13% com o jogo aberto; semanais
   pagam 2 h cada. Alfa encerra no **domingo 13/12** (`config.alfa.ate = '2026-12-13'`, publicado em 12/12).
   Detalhes para depois: save editado com semana quebrada trava a tela; o Faísca voando pode pegar um toque da peça.
   ✅ **3b (publicada em 11/12)** Sorveteria (2ª venda, pico 12h–17h, perde 70% na Chuva, Balcão de sabores) e Pet shop
   (3ª venda, Banheira: banho pronto entra no caixa; clientes com bichinho). Calibração: Sorveteria ≈ Oficina (−1%),
   Pet shop ≈ Salão (−3%), toque +9 a 17%. Detalhes para depois: aviso da Chuva diz "metade" na Sorveteria; ícone 🌙
   no pico da tarde; dinheiro do banho aparece na porta; banho conta como cliente; bichinho não vira com o cliente.
   Para decidir: Pet shop cumpre ~48% das encomendas sem Chuva (Salão 94%, Lojinha 66–71%).
3c. ✅ **(publicada em 11/12) Sons do ambiente + botão rápido de evolução** (sino da porta, burburinho, chuva, som de
   cada peça e pet, música calma desligada por padrão; botão abaixo do Frenesi que compra a evolução que mais aumenta
   o lucro com o jogo aberto pelo preço). Detalhes para depois: aviso do Chrome antes do 1º toque; iPhone pode ficar
   sem som depois de uma ligação; volume do ambiente recalculado a cada tique.
✅ 3d. **Interface com abas embaixo** (publicada em 12/12): Loja · Crescer · Equipe · Progresso · Ajustes, com
   bolinhas de aviso; topo com o caixa fixo; menu ⚙︎ virou a aba Ajustes; rede e estatísticas em Progresso; cartão de
   missão pronta na Loja; botão rápido com seletor ⭐ melhor / 💲 barato (só evoluções da loja atual). Para decidir:
   bolinha da Crescer fica acesa quase sempre; a barra de abas aparece nos vídeos do TikTok.
   Próximo passo: ouvir os jogadores (mandar os esboços no grupo) e escolher.
4. **Conquistas e resistências** (seção 2b) **+ pets especiais** (com bônus) e progresso das conquistas.
   **(desenho em 12/12, duas entregas)** ✅ **4a e 4b publicadas em 12/12** (4b: Cafeteria, Loja de games, talentos Equipe e Ofício, Maestria ♾️) (11 séries, 6 secretas; ficou para depois: caixa com valor enorme passa da borda em celular de 320 px). 4a: conquistas em séries 🥉/🥈/🥇 (~33) + ~6 secretas; prêmios sem %
   (bronze dinheiro, prata 1 ⭐, ouro título e às vezes pet especial); títulos no topo; barras de progresso (também
   nas antigas e nas resistências); pets especiais 🦊 Raposa de fogo, 🐱 Gato astronauta, 🦉 Coruja sábia,
   🐢 Tartaruga dourada. 4b: ramos de talento Equipe e Ofício + Maestria ♾️. As 13 conquistas antigas e a fórmula
   das resistências **não mudam** (decidido em 12/12; rebalanceamento geral fica para depois).
   4b também traz 2 ramos (escolhidos pelo Claude): ☕ **Cafeteria** (4 vendas; pico 6h–11h; Chuva traz mais
   clientes; Máquina de espresso: entram 2 clientes) e 🎮 **Loja de games** (7 vendas; VIP 2×; Fliperama: próximo
   cliente paga +80%; evento Lançamento).
5. **Pacote "Dinheiro e dívidas"** (seção 3; depende dos limites da crise).
   **(desenho em 12/12, duas entregas)** 5a "o nome na praça": score de crédito 0–1000 (começa 700; nome sujo <400),
   banco a qualquer hora (parcelado ~30% ou à vista ~15% com prazo; nome sujo nega), boleto com juros crescentes e
   protesto em ~6 h, caloteiro com 3 jeitos (minigame até ~65%, teto 75% com Lábia; cobrador 85–100% menos 25%;
   tirar satisfação 120% com ~65% de chance ou dá ruim). 5b "o lado escuro": agiota com visita na loja + 2 ramos:
   🏬 Shopping (10 vendas, ramo final) e 🏋️ Academia (8 vendas, mensalidades). **Revisto em 14/12: 5 ramos, um por venda:** 🏋️ Academia (8), 🌸 Floricultura (9), 🍣 Restaurante japonês (10), 🏨 Pousada (11), 🏬 Shopping (12). Desenho:
   docs/superpowers/specs/2026-12-12-atualizacao-5-design.md. **5a publicada em 14/12 e 5b publicada em 15/12** (o Shopping ganhou o 📺 Telão de anúncio no lugar da escada rolante). Depois da 5: rebalanceamento geral (**bugs pequenos corrigidos em 17/12**: caixa enorme cabe na tela, bolinha da Crescer só com evolução nova, som do iPhone após ligação; Pet shop já cumpre 98% das encomendas com sessões longas. **Conquistas antigas espalhadas pela 1ª semana em 17/12**: metas maiores, bônus iguais. **Resistências crescendo aos poucos em 17/12** (3% mais perto dos 50% a cada punição; Casca grossa pede 40%; ninguém perde). **Minigames e Lábia em 17/12** (Lábia +5%/nível; fiscal 25% por papel, teto 85%; boleto 100% só na perfeita). Rebalanceamento geral concluído).
Depois: Shopping ✅, concorrente ✅ (17/12), save na nuvem ✅ (18/12), 🍺 Bar ✅ (18/12).
**Ordem nova (definida pelo dono em 18/12):** 1 🍺 Bar ✅ · 2 decoração + personalização do dono ✅ (6.10, 20/12) · 3 jogar com amigos ✅ (7.0, 21/12) ·
4 funcionários com nível e cansaço · 5 clientes fixos com nome + álbum · 6 equilíbrio pelos saves da nuvem. Depois: PA2.
Formulário lido em 09/12: ordem mantida (resumo na seção 0).


## 0. Feedback do teste com amigos (prioridade)

### Pets da loja (decidido em 10/12)
Feedback: "Maneiro essa parada de árvores de talentos" e "To puto é com esse gato andando pela minha loja".
- **Pets domésticos (Atualização 3):** só visuais, **sem bônus**, com opção "sem pet". Escolha no menu ⚙︎.
  Ideias: gato, cachorro na porta, papagaio que fala às vezes, coelho, aquário.
- **Pets especiais (Atualização 4):** **com bônus**, ganhos com conquistas ou vendendo X lojas. Ideias: filhote
  de dragão azul (original nosso; o dragão do Yu-Gi-Oh não pode, é marca de outra empresa), raposa de fogo,
  gato astronauta.
- **Exclusivo do alfa (Atualização 3, decidido em 11/12):** um pet especial só para quem jogou o teste com
  amigos, com **bônus bem maneiro**, por ser único. Proposta: ganha quem abrir o jogo com um save até a data de
  encerramento do alfa (a definir).
- A calibrar: bônus pequenos, e quais conquistas e quantas lojas dão cada pet.
- **Formulário dos testadores (09/12, 4 respostas de 6):** diversão 5, 4, 5, 5 (média 4,75);
  recomendaria 10, 8, 10, 9 (média 9,25); nenhum erro relatado.
  - Dificuldade: os 3 que jogaram ~1,5 h (1 a 2 lojas vendidas) acham "no ponto"; o ioxi (PC,
    32 h, 4 vendidas, na 5ª) acha "um pouco difícil": "parece que o faturamento dá uma empacada".
    Save dele: meta da 5ª R$ 208 mil, faturou R$ 28 mil com equipe completa e melhorias quase no
    máximo; 10 crises, nenhuma falência; as 16 estrelas foram em talentos de começo e de frenesi.
  - Mais gostam: Frenesi 4/4, ver a loja e os bonecos 3, minigames 3, encomendas 2, crise 2.
  - Mais querem: ramos novos 4/4, mais conquistas 3, missões semanais 3, dívidas 2, amigos 2,
    modo escuro 1.
  - Victor: missões que recarregam a cada 8–10 h. Os 4 estão na Padaria (único ramo da 1ª venda).
  - Conclusão: Equilíbrio primeiro (ramo novo libera na 4ª/5ª loja e quase ninguém chega lá);
    não endurecer o começo.
- **"Cheguei na 3ª loja e empaquei"** (amigo + dono do jogo concordam): o lucro quase não
  cresce de uma loja para outra, mas a meta multiplica por 2,4. Diagnóstico: a estrela dá
  só +10% (2 estrelas/+talentos no branch), os ramos rendem parecido (~1,1x) e as
  evoluções zeram e têm teto. Simulador (bot ótimo): dias por loja 1, 1, 2, 3, 5, 11, 12+.
  Gente real sente isso já na 3ª.
- **Correção rápida já no main (08/12):** meta x1,7 por loja (era x2,4) e estrela +20%
  (era +10%); simulador: 11 lojas em 30 dias (antes 7). Ao juntar a `atualizacao-2`
  no main, refazer esse ajuste nela (lá a estrela/talentos são diferentes) e usar sw v12 (main já tem aviso de novidades nº 1; o da atualizacao-2 é o nº 2).
- **Proposta (fechar em brainstorming):**
  - Cada loja nova é maior: "ponto melhor" (mais clientes e gasto, ex. ×1,8 por loja),
    então a meta maior vem com renda maior.
  - **Rede de lojas:** loja vendida vira franquia e paga uma renda pequena para sempre
    ("depende de quantas lojas tu tem", como o amigo esperava).
  - Calibrar no simulador: tempo por loja crescendo devagar (ex. 1, 1,5, 2, 2,5, 3 dias),
    nunca um muro; dificuldade vem de escolhas, não de espera.

- **Crise sem limite entre uma crise e outra** (dúvida do dono do jogo, 08/12): dentro da
  crise cada opção vale 1 vez (máx. 3), mas na próxima tudo volta. Pior: o empréstimo dá
  40–60 min de vendas e o corte de 20% por 60 min custa só ~12 min (e não pega o toque),
  então ele dá lucro; um novo empréstimo só reinicia o tempo (não acumula). Cortar custos
  também dá lucro (10–25 min contra ~6); família é grátis (50%). Simulador gastador: ~6
  crises em 30 dias e nenhuma falência. Para o próximo update:
  1. Empréstimo vira dívida: pega R$ X, deve X × 1,3; parte das vendas paga até quitar.
  2. Banco nega novo empréstimo enquanto houver dívida.
  3. Família 1 vez por dia; cortar custos com corte maior a cada uso seguido.
  4. Crises seguidas na mesma loja rendem ~20% menos cada (volta ao normal ao vender a
     loja ou ficar um tempo sem crise).
  5. Depois liga no score de crédito do pacote "Dinheiro e dívidas" (nome sujo → agiota).
  Testes antes; simulador deve mostrar crise rara e falência possível para o gastador.

- **Despesa vira troco** (dúvida do dono do jogo, 09/12): despesa é fixa (R$ 6/min + salários
  até R$ 7,50/min) e não cresce por loja; vendas crescem com estrelas/talentos e Contador/Pão-duro
  ainda cortam. Simulador (30 dias, na hora de vender cada loja): 1ª 13% das vendas, 2ª 14%,
  3ª 9%, 5ª 5%, 8ª em diante 3%. Quem nunca gasta tudo nunca chega perto da crise. Para o
  próximo update (junto com os limites da crise acima):
  1. Aluguel cresce a cada loja nova (ex. ×1,5 por loja): ponto melhor, aluguel mais caro
     (casa com o "ponto melhor" do feedback).
  2. Impostos e taxas: parte do que vende (ex. 10%), para nunca virar troco.
  3. Meta: despesa em ~20–30% das vendas em todas as lojas; Contador e Pão-duro passam a valer mais.
  Calibrar no simulador: mais crises, mas ninguém sem rumo nem falindo toda hora. Não mexer no começo.

- **Melhorias fracas: Contador e Loja online** (dono do jogo não usa nenhuma das duas, 09/12).
  Contador: nível 1 custa R$ 400 e economiza ~R$ 0,50/min (se paga em ~14 h de jogo); o Estoque
  custa R$ 150 e se paga em ~1 h, umas 10x melhor. Loja online: +1 h fora do jogo além das 8 h,
  só ajuda quem fica mais de 8 h fora, e o ganho nunca aparece. Na Atualização 1:
  1. Contador melhora sozinho com a despesa maior; reforçar com "boletos e multas 10% mais baratos".
  2. Loja online: mostrar na volta "📦 A Loja online vendeu R$ X enquanto você estava fora" e dar
     efeito com o jogo aberto (encomendas online ou +5% de vendas por nível).
  Não criar mais melhorias de "+X% de vendas": o jogador só compra a mais barata sem pensar.
  - **Melhoria própria de cada ramo** (Atualização 2, junto das peças vivas da Loja viva entrega 2):
    forno da Pizzaria assa mais rápido no pico, cadeira do Salão atende VIP mais rápido, balcão da
    Farmácia dá mais receitas nas encomendas…
  - **Ramo de talentos "Equipe"** (Atualização 3 ou 4): contratar mais barato, salário menor,
    Estoquista repõe mais rápido, Caixa cobra mais rápido. Depois, talentos de encomendas e de dívidas.

- **Encomenda fácil demais, só a Chuva derruba** (dúvida do dono do jogo, 09/12). Simulação
  de 4.000 encomendas por cenário, com o jogo aberto: sem evento, 94–100% de acerto (com
  Frenesi, 100%). O pedido é 90% dos clientes esperados e quase todos chegam. Com Chuva no
  meio do prazo: 30 s → 64%, 60 s → 17%, 90 s → 2% (com Frenesi: 100%, 91%, 42%). Para o
  próximo update:
  1. Pedir 100% dos clientes esperados (era 90%): sem Frenesi a chance cai para uns 50–70%,
     e usar o Frenesi na hora certa vira a jogada. Recalibrar a recompensa se precisar.
  2. A Chuva reduz o pedido de quem já aceitou (na proporção dos clientes perdidos), para
     não virar perda certa sem o jogador ter culpa.
  Script da simulação: imitar a chegada da cena (intervalo ×0,7–1,3) e ~6 s da porta até
  pagar; conferir de novo depois da mudança.

## 1. Ajustes rápidos
- **Notas de atualização no menu:** item "📝 Novidades" no menu ⚙︎ com todas as versões,
  da mais nova para a mais antiga (data + o que mudou). Pontinho no ⚙︎ quando há versão
  nova não lida. A tela de novidades única ganha o botão "ver todas as notas".
- **Progresso das conquistas** (sua ideia 4): barra e número em cada conquista,
  ex.: "143/200 clientes". As que não têm número ("Fênix") mostram só a dica.
- **Confirmar a venda da loja** (sua ideia 5): "Tem certeza? Você perde o caixa de
  R$ X e as evoluções desta loja; leva estrelas, talentos e conquistas." Botões
  "Sim, vender" / "Ainda não".
- **Acessibilidade:** modo escuro, letra maior, reduzir animações.

## 2. Missões: diárias que se renovam + semanais (sua ideia 6)
- Ao pegar o prêmio de uma diária, nasce outra no lugar.
  Limite para não virar fonte infinita: até 6 missões por dia (ou nova só depois de 30 min).
- Semanais: 3 missões maiores, de segunda a domingo ("Atenda 1.000 clientes",
  "Entregue 10 encomendas", "Venda 1 loja"). Prêmio mais forte: 1 estrela ⭐ ou um baú.
- Uma barra da semana: cumprir as 3 dá um bônus extra.

## 2b. Mais conquistas e equilíbrio das resistências
- Resistências (**feito em 17/12** com curva mais lenta, 0,97 por punição): era +10% por punição, máximo 50% com só 5 punições. Proposta original:
  resistência = 50% × (1 − 0,9^punições) → 5% (1), 14% (3), 20% (5), 33% (10), 44% (20).
  Casca grossa passa a pedir 30%. Calibrar no simulador.
- Passar de 13 para 40+ conquistas, em categorias e algumas secretas: clientes e
  vendas, frenesi, problemas, crise, lojas e ramos, equipe, encomendas, talentos,
  constância (dias seguidos), divertidas (tocar no gato 50 vezes, jogar de madrugada).
- Equilíbrio: hoje os bônus já somam +40% de vendas. Conquistas em níveis
  (bronze/prata/ouro) com bônus pequenos; a maioria das novas dá estrelas, títulos ou
  cosméticos em vez de %; rever Loja completa (15%→10%) e Cofre cheio (10%→5%), mirando
  ~+25% no total; conferir no simulador que a 1ª loja segue sendo vendida no ~1º dia.

## 2c. Funcionários em ação (desenho aprovado)
- **Caminho do cliente:** porta (Vendedora recebe: "Bom dia!", VIP "Seja muito
  bem-vindo!") → prateleira (pega 1 produto, prateleira diminui; às vezes "Esse tá em
  promoção!") → caixa (Caixa parado cobra: "Débito ou crédito?", plim + moedinha) → sai
  com a sacola.
- **Prateleira com efeito leve:** 10 itens (+ por nível de "Estoque"); cada venda com o
  jogo aberto tira 1. Até a metade: nada muda. 3 a 1 item: ~1 em 4 clientes vai embora
  ("Não tem o que eu queria…"). Vazia: ninguém compra ("Ih, acabou!"). Jogo fechado conta
  como cheia (sem perda).
- **Reposição:** Estoquista repõe sozinho ao chegar na metade (caixa 📦, item a item com
  pop, "Repondo!"); sem ele, o dono repõe mais tarde e devagar; o jogador pode tocar na
  prateleira (1 item por toque) a qualquer momento.
- **Dono:** sem equipe faz tudo correndo; cada contratação tira uma tarefa; com equipe
  completa supervisiona/passeia.
- **Balões:** frases por função, sorteadas; cada pessoa no máximo 1 vez a cada ~5 s;
  até 2 balões na tela; no frenesi: "Calma, gente!", "Um de cada vez!".
- **Técnico:** conta da prateleira no motor (testes antes), migração do save (começa
  cheia), simulador mirando 5–10% de perda sem Estoquista e sem tocar / ~0% com ele;
  conferir que a vazão da cena não cai com o caminho maior (talvez acelerar a caminhada).

## 2d. Novos ramos (2 por atualização)
**Feito em 08/12:** 🍕 Pizzaria (4 lojas, pico 18h–0h) e 💊 Farmácia (5 lojas, menos
problemas, frenesi mais fraco). Próximos: Mercadinho (com a prateleira), Loja de roupas, Shopping.
Hoje são 4 ramos (Lojinha, Padaria, Oficina, Salão) e da 5ª loja em diante tudo repete.
Pedido do dono do jogo: mais variação, **cerca de 2 ramos novos a cada atualização**.
Cada ramo novo libera com mais lojas vendidas e muda o jeito de jogar, não só os números.
- 🍕 **Pizzaria:** movimento forte à noite (usa a hora real), pedidos por entrega.
- 💊 **Farmácia:** clientes constantes, pouca variação, menos problemas.
- 👗 **Loja de roupas:** vende muito em datas especiais e liquidações.
- 🛒 **Mercadinho:** prateleira grande, combina com o Estoquista dos "funcionários em ação".
- 🏬 **Shopping:** ramo final, mais difícil e com o maior lucro.
- Cada ramo tem visual próprio na cena (tema, produtos, frases dos funcionários) e itens
  de encomenda próprios.
- Fechar em brainstorming: ordem de liberação, a mecânica especial de cada um e quais 2
  entram primeiro (sugestão: Mercadinho + Pizzaria).
- ✅ 🍺 **Bar (publicado em 18/12, versão 6.2):** 13ª venda; lota das 18h às 2h e na sexta/sábado; Chopeira + Happy hour;
  ⚽ Jogo do Brasil na TV (16h–23h); problema só do Bar 📒 **Conta pendurada** (minigame "achar o nome no caderninho",
  resistência Freguês honesto, série 📒 Caderninho em dia); cena de boteco; TV com programas sorteados.
  Ideia original:
  Shopping (13ª loja vendida). Movimento pela hora real: quase parado de manhã, pico das 18h
  às 2h e mais forte na sexta e no sábado. Peça própria: **Chopeira** ("Chope gelado! toque").
  Poder: **Happy hour** (mais clientes por um tempo). Evento próprio: **Jogo do Brasil na TV**
  lota o bar. Problema com a cara do ramo: a **conta pendurada** (o "fiado", parente do
  caloteiro). Cena: balcão com banquetas, TV e placas na parede, mesas no chão.

## 3. Pacote "Dinheiro e dívidas" (suas ideias 1, 2, 3 e 8 juntas)
A ideia central é um **score de crédito** (nome limpo / nome sujo) ligando tudo.
- **Empréstimo do banco a qualquer hora** (3): escolhe o valor (limite pelo
  faturamento) e a forma: à vista (paga tudo numa data, juros menores) ou parcelado
  (desconta um pouco por minuto, inclusive com o jogo fechado). Mostra o saldo devedor
  e um botão "quitar agora" com desconto.
- **Agiota** (2): empresta mesmo com nome sujo e na crise, dinheiro na hora, juros
  altíssimos que crescem com o tempo. Atrasou: "visita do agiota" (leva uma evolução,
  quebra a vitrine, assusta clientes). Personagem próprio na cena, de óculos escuros.
- **Boleto mais punido** (8): boleto parado fica mais caro a cada hora (juros sobre
  juros). Passou do prazo: vira "protesto": nome sujo, banco nega empréstimo, multa.
  Pagar tudo limpa o nome aos poucos.
- **Caloteiro** (1): três jeitos de cobrar.
  - Você mesmo (o minigame de hoje).
  - **Cobrador terceirizado:** paga uma taxa (ex.: 30% do recuperado), ele sai pela
    porta e volta depois de alguns minutos com o dinheiro (ou de mãos vazias).
  - **"Ir tirar satisfação":** versão cômica, sem violência explícita (nuvem de poeira
    de desenho animado). Pode recuperar tudo, mas tem chance de dar ruim: processo,
    multa e clientes com medo por um tempo. Manter tom de humor ajuda na
    classificação etária das lojas de apps.
- Equilíbrio: o banco vira estratégia (investir antes de ter o dinheiro), o agiota
  vira tentação arriscada e o boleto passa a dar medo de verdade.

## 4. Jogar com amigos (sua ideia 7) — a maior de todas
- ✅ **Feito na 7.0 (21/12):** @nome único, pedidos de amizade, visita à loja do amigo, ranking (lojas vendidas /
  faturamento) e 🎁 presente de 1 por dia por amigo (10 min de vendas de quem recebe, até 5 por dia).
- Deixados da revisão (pequenos): bloqueio de quem foi recusado; @nome antigo fica livre na hora; limites de 50 amigos
  e 20 pedidos podem passar por 1 em aceites simultâneos; título enorme de um amigo bagunça a lista; botão "Cancelar"
  na troca de @nome; presente entra no caixa mesmo na crise.
- Precisa de servidor e contas (ex.: Supabase ou Firebase), porque hoje tudo fica só
  no celular. Isso também traz LGPD: política de privacidade e consentimento.
- Começo simples: código de amigo, ver a loja do amigo e mandar um presente por dia.
- Depois: **emprestar dinheiro com juros**: o amigo pede, você define valor, juros e
  prazo; o servidor cobra as parcelas sozinho. Se ele não pagar, vira um "calote de
  amigo" e fica marcado no score dele.
- Cuidado: como o save fica no celular, dá para trapacear; o servidor precisa
  limitar valores e controlar as transferências.
- Faz mais sentido depois do teste com amigos e de decidir se vai para as lojas.

## 5. Ideias anteriores que continuam na fila
- Evoluções próprias de cada ramo (forno, elevador, cadeira de salão).
- 🟡 **Funcionários com nível e cansaço** (pronto na 7.6, esperando o ok do dono para publicar).
- Aparência do dono e decoração (piso, letreiro, vitrine), só visual.
- Clientes fixos com nome e um álbum de clientes.
- ✅ **Concorrente na rua (publicado em 17/12):** rival uma vez por loja (da 2ª, aos 30% da meta), −20% de vendas,
  disputa de 10 s na calçada, prêmio de 30 min de vendas, desiste em 6 h; série 🥊 Briga de rua.
- Notificações e vibração (precisam do app nas lojas, via Capacitor).
- Ranking, salvar na nuvem e anúncios/compras (precisam de servidor).

## 6. Portas Abertas 2 (caderno para o futuro)
Só começa quando o 1 tiver público que volta, a fila estiver quase vazia e as ideias
novas exigirem mudar a base (quebrar saves). Estimativa: 3 a 6 meses.
- Grandes ideias (escolher 2 ou 3): a rua inteira com várias lojas ao mesmo tempo;
  bairro com moradores de nome e rotina; fornecedores e entregas; épocas (anos 70 até
  o online); amigos e nuvem desde o começo; calendário brasileiro (Natal, Black Friday,
  Carnaval); vida do dono (casa, carro, família).
- **Cena em 3D** (ideia do dono, prévia em 12/12): loja em "casa de bonecas" com a câmera um pouco afastada (de cima
  e de lado), clientes andando porta → prateleira → balcão, mesmo painel e abas embaixo. Prévia em
  docs/ideias/3d/ (imagem + página com three.js). Combina com "a rua inteira". Custos: refazer toda a cena e os
  12 ramos, peças, pets e Faísca em 3D (estilo único); ~600 KB a mais e mais bateria em celular fraco.
- Levar do 1: tom brasileiro, tocar no balcão, frenesi, crise, encomendas, funcionários
  em ação; presente para quem jogou o 1 (selo "Fundador").
- Decidir antes: HTML/JS ou motor (Phaser/Godot), estilo visual, monetização desde o
  início, servidor + LGPD + security-review.
Detalhes no documento de ideias, seção 7.

## Como trabalhar na próxima rodada (pedido do dono do jogo)
Usar as skills: superpowers:brainstorming (fechar o desenho), superpowers:writing-plans
(etapas), superpowers:test-driven-development (testes antes do código) e code-review
antes de publicar (security-review se entrar servidor/contas).
