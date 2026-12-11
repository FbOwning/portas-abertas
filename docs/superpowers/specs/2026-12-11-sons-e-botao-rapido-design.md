# Sons do ambiente + botão rápido de evolução (desenho)

Data: 11/12. Entrega única, pequena. Depois dela vem o redesenho da interface (conversa separada).

## Por quê

- O dono do jogo só ouve o caixa e os botões: o jogo tem 16 bipes e nenhum som de ambiente, e o som do
  cliente pagando é o mais baixo de todos. A loja parece muda.
- As evoluções ficam na seção "Crescer", no meio da rolagem: para comprar é preciso descer a tela toda vez.

## Objetivos

- A loja soar viva: porta, clientes, chuva, peças e pets com som próprio; música calma opcional.
- Comprar a evolução que mais vale a pena com 1 toque, sem descer a tela.

## Não-objetivos

- Não mudar a organização da tela (fica para o redesenho da interface).
- Não usar arquivos de áudio. Não mexer no equilíbrio do jogo.
- Contratações não entram no botão rápido.

## Anti-objetivos (seria fracasso mesmo funcionando)

- Som cansativo ou alto: sino tocando sem parar com a loja cheia, burburinho que não some.
- Música que começa sozinha.
- Botão que compra algo sem o jogador ver antes o que vai levar.

## Abordagens

- **A) Tudo gerado pelo jogo (escolhida pelo dono).** O `sound.js` atual ganha ambiente em repetição (ruído
  filtrado), sons de peça e pet sintetizados e uma caixinha de música por notas. Leve, sem internet, sem
  direitos autorais, tom e ritmo controlados por números. Custo: cara de "videogame simples".
- B) Arquivos gravados (mp3): som real, mas jogo pesado, licenças a conferir e arquivos que precisariam vir do dono.
- Descartada: mistura das duas (peso e trabalho do B, resultado desigual).
- Botão rápido: um caminho só (função no motor + botão na tela).

## O que o dono decidiu

### Botão rápido de evolução
- Fica logo abaixo do Frenesi e do poder da peça, sempre à vista.
- Mostra ícone, nome, próximo nível e preço: "📣 Megafone nv 3 · R$ 412". Um toque compra 1 nível, com o
  mesmo som e animação da compra normal.
- Sem dinheiro: apagado, com "faltam R$ X".
- Escolha: a evolução que **mais rende pelo preço** = quanto o lucro por minuto sobe com +1 nível, dividido
  pelo preço. Nível máximo fica de fora.
- Quando todas as que dão lucro estiverem no máximo, passa a sugerir as outras (Loja online, Estoque,
  melhoria da peça), **da mais barata para a mais cara**.
- "✅ Tudo no máximo" só quando não houver mais nada para comprar.
- Some na crise e com a loja falida.

### Sons (efeitos e ambiente, na chave de som que já existe)
- **Sino da porta** quando entra cliente; no máximo 1 a cada 2 s.
- **Burburinho** leve que cresce com o número de clientes na cena; some com a loja vazia, na crise e falida.
- **Chuva**: chiado suave enquanto dura o evento Chuva.
- **Cliente pagando**: um pouco mais alto que hoje e com leve variação de tom a cada vez.
- **Peças** com som próprio ao tocar: Vitrine, Forno ("dim" do timer), Ilha, Provador, Elevador,
  Cadeira (secador), Moto ("bi-bi"), Balcão de receitas, Balcão de sabores ("plop"), Banheira (bolhas).
- **Pets** com som próprio ao tocar: gato (miado), cachorro (latido), papagaio, coelho, aquário (bolhas),
  Faísca (rugidinho).
- Sons que hoje se repetem (o *pop* de pet, peça e prateleira) passam a ter som próprio.

### Música (desligada por padrão)
- Melodia calma e curta em repetição, gerada por notas.
- Muda com a hora: mais animada de dia, mais tranquila à noite; acelera no Frenesi.
- Botão 🎵 no menu ⚙︎ (chave própria, `settings.musica`, começa `false`); aviso na janela de novidades.
- Para quando o jogo vai para o fundo do celular (e o ambiente também).

## Decisões minhas (o dono pode corrigir)

- **Quem conta como "dá lucro"**: a evolução cujo +1 nível aumenta o lucro por minuto calculado pelo motor
  (`netPerMin`). Por essa regra a **Loja online entra no 1º grupo** (ela dá +5% de vendas por nível), e o
  **Megafone vai para o 2º** (ele melhora o Frenesi, que não aparece no lucro por minuto), junto com Estoque e
  a melhoria da peça.
- O botão usa o lucro por minuto "de base" (sem Frenesi, evento ou poder ativos), para a sugestão não pular
  de uma evolução para outra a cada segundo.
- Volume: ambiente bem abaixo dos efeitos; música abaixo do ambiente. Com o som desligado, nada toca
  (música inclusive).
- Saves antigos ganham `musica: false`. Cache sobe de versão.

## Para quem vai programar

- Os timbres exatos, as notas da melodia e os volumes ficam a seu critério, dentro dos limites acima.
- Testes do motor: a escolha do botão (maior ganho/preço; nível máximo fora; 2º grupo pela mais barata;
  "tudo no máximo"; some na crise). O som não tem teste automático: conferir no navegador sem erros no console.
