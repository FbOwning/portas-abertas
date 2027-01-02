// Notas de atualização do Portas Abertas — a mais nova primeiro.
// A cada entrega que muda o jogo, adicione uma versão no topo desta lista (a página notas.html lê daqui).
// tipo de cada item: 'novo' (coisa nova), 'equilibrio' (números e ritmo), 'visual' (cena e tela), 'correcao' (erro consertado)
(function (root) {
  const NOTAS = [
    {
      versao: '7.8.1', data: '2027-01-02', icone: '🎨', titulo: 'Tela mais caprichada',
      resumo: 'Modo escuro legível, botões maiores e uma lista de consertos pequenos.',
      itens: [
        ['visual', '🌙 <b>Modo escuro</b>: Dúvidas, avisos, meta e resistências agora dão para ler bem.'],
        ['visual', '🎉 As bandeirinhas do <b>Feriado</b> ficaram do lado certo, e a coruja e o aquário não tampam mais o dono.'],
        ['visual', '👆 Botões e cores pequenos ficaram <b>maiores</b>, e os avisos não cobrem mais o título das janelas.'],
        ['correcao', '📦 Na <b>entrega</b>, a caixa não some mais antes da hora.'],
        ['correcao', '🌙 O <b>Turno da noite</b> só é gasto quando você passa do limite normal com o jogo fechado.'],
        ['correcao', '🎯 Acertar tudo no <b>fiscal</b>, no <b>caderninho</b> ou na <b>cobrança</b> também conta como negociação perfeita.'],
        ['correcao', '💯 A meta só mostra <b>100%</b> quando foi batida de verdade.'],
        ['visual', '🎨 Personalizar, Pet e Títulos <b>ficam no lugar</b> quando você escolhe um item.'],
        ['correcao', '🐢 <b>Menos animação</b> agora para também os botões que pulsam e as pernas dos clientes.'],
        ['visual', '🤷 No calote, o botão Pagar virou <b>Desistir</b>, e Gerente, Cobrador e Gato astronauta ganharam ícones próprios.'],
      ],
    },
    {
      versao: '7.8', data: '2027-01-02', icone: '🌱', titulo: 'Primeiros passos',
      resumo: 'Ficou mais fácil começar: tutorial curtinho e pequenas metas com prêmio para quem acabou de chegar.',
      itens: [
        ['novo', '🌱 Quem abre a <b>primeira loja</b> ganha 7 metas curtas, com R$ 1.950 em prêmios ao todo.'],
        ['novo', '▶️ Fiscal, caderninho e entrega agora têm o botão <b>Começar!</b>: dá tempo de ler antes de o relógio correr.'],
        ['visual', '👋 O tutorial passou de 7 para <b>3 passos</b>. O resto é explicado quando acontece.'],
        ['equilibrio', 'Na primeira loja, o primeiro problema chega mais tarde e cabe no bolso.'],
      ],
    },
    {
      versao: '7.7.2', data: '2026-12-31', icone: '🛡️', titulo: 'Mais segurança',
      resumo: 'Toque duplo não vende mais a loja, e o seu progresso está mais protegido.',
      itens: [
        ['correcao', '🏪 <b>Toque duplo</b> não vende mais a loja sem querer nem paga dois problemas de uma vez.'],
        ['correcao', '💾 Se o jogo salvo <b>não abrir</b>, ele fica guardado e o jogo avisa. Quem tem conta na nuvem volta de onde parou.'],
        ['novo', '💰 O botão <b>Pagar</b> mostra o valor e avisa antes se isso for deixar a loja em crise.'],
        ['correcao', '🔧 Na crise, vender uma evolução ⭐ devolve <b>metade do que ela custou</b>, como o texto dizia.'],
        ['correcao', '📦 A <b>entrega</b> tocada nos últimos segundos agora paga pelas caixas.'],
        ['correcao', '👋 O <b>Bem-vindo de volta</b> aparece mesmo se você saiu com uma janela aberta.'],
        ['novo', '🕒 Se a hora do celular estiver atrasada, o jogo explica por que a loja parou e quando ela volta.'],
        ['correcao', '🗑️ <b>Apagar tudo</b> recomeça na hora, com o tutorial.'],
      ],
    },
    {
      versao: '7.7.1', data: '2026-12-27', icone: '📱', titulo: 'Tela piscando no iPhone',
      resumo: 'O jogo ficou bem mais leve de desenhar, para parar de piscar no iPhone.',
      itens: [
        ['correcao', '📱 A loja e os cartões <b>piscavam ou sumiam</b> no iPhone, principalmente com o Frenesi recarregando. O jogo redesenhava a tela inteira 60 vezes por segundo; agora só redesenha o que muda.'],
        ['correcao', '💵 O <b>+R$</b> da venda voltou a subir e sumir na loja. Tinha ficado parado no lugar.'],
        ['visual', 'Para isso, as nuvens, as luminárias e o reflexo da porta ficaram paradinhos.'],
      ],
    },
    {
      versao: '7.7', data: '2026-12-27', icone: '📊', titulo: 'Contagem anônima',
      resumo: 'O jogo passa a contar quantas pessoas voltam a cada dia, sem identificar ninguém.',
      itens: [
        ['novo', '📊 <b>Contagem anônima</b>: o servidor recebe só o dia em que a pessoa chegou, há quantos dias foi, de onde veio (por exemplo, TikTok) e se terminou o tutorial ou vendeu a 1ª e a 3ª loja. Ele guarda apenas o total de cada grupo.'],
        ['novo', '🔒 Não vai nome, @nome, e-mail, save nem número do aparelho. Para <b>desligar</b>: ⚙️ Ajustes → Contagem anônima.'],
        ['novo', '📄 A <b>política de privacidade</b> mudou para explicar isso. Antes ela dizia que, sem conta, nada saía do aparelho.'],
      ],
    },
    {
      versao: '7.6', data: '2026-12-25', icone: '👥', titulo: 'Equipe com nível e cansaço',
      resumo: 'Seus funcionários agora aprendem com o trabalho, cansam com o movimento e aceitam um cafezinho.',
      itens: [
        ['novo', '⭐ <b>Níveis de 1 a 5</b> para Caixa, Vendedora e Estoquista: eles sobem trabalhando, e também com o jogo fechado, a 1/4 da velocidade. Cada nível aumenta o bônus da pessoa em 5%, sem mexer no salário.'],
        ['novo', '📦 O <b>Estoquista repõe 15% mais rápido por nível</b>: no nível 5, 60% mais rápido.'],
        ['novo', '🥱 <b>Cansaço</b>: com o jogo aberto, a energia acaba em uns 35 minutos de movimento, e o Frenesi cansa em dobro. Quem está cansado rende metade.'],
        ['novo', '☕ <b>Cafezinho de graça</b>: toque em quem está bocejando na loja, ou use o botão da aba Equipe. Devolve metade da energia, um a cada 10 minutos por pessoa. Com o jogo fechado, todos descansam.'],
        ['equilibrio', 'O nível vale só na loja atual. Quem já tinha equipe começa com todos no nível 1, com o mesmo bônus de antes.'],
      ],
    },
    {
      versao: '7.5.2', data: '2026-12-25', icone: '📱', titulo: 'Loja mais leve no iPhone',
      resumo: 'Partes da loja podiam sumir e piscar no iPhone depois de um tempo jogando.',
      itens: [
        ['correcao', 'A cena usa <b>menos memória de vídeo</b>: a chuva, a nuvem da crise e outros efeitos ficavam ligados mesmo sem aparecer. Agora só ligam na hora certa.'],
        ['correcao', 'O pessoal que passa na rua não obriga mais o iPhone a redesenhar a janela e a porta em pedaços separados.'],
      ],
    },
    {
      versao: '7.5.1', data: '2026-12-25', icone: '🎁', titulo: 'Presente de Natal',
      resumo: 'Bônus em todas as lojas até domingo e uma conquista exclusiva para quem jogar no Natal.',
      itens: [
        ['novo', '🎄 <b>+25% de clientes e vendas</b> até a virada de domingo (27/12) para segunda, com o jogo aberto ou fechado. Soma com eventos, Frenesi e boosts, e não muda o preço de nada.'],
        ['novo', '🏆 Conquista exclusiva <b>Natal de 2026</b>: é só abrir o jogo até domingo. Ela dá o título <b>Espírito natalino</b>, fica para sempre e não volta depois.'],
      ],
    },
    {
      versao: '7.5', data: '2026-12-24', icone: '🎄', titulo: 'Natal nas lojas',
      resumo: 'Todas as lojas estão enfeitadas para o Natal, até domingo, 27 de dezembro.',
      itens: [
        ['visual', '🎄 Pisca-pisca no toldo, árvore com presentes, guirlanda na porta e festão no balcão, em <b>todos os negócios</b>.'],
        ['visual', '🎅 A equipe, parte dos clientes e quase todos os pets usam <b>gorro de Natal</b>. Chapéu de palha e coroa do dono continuam aparecendo.'],
        ['visual', 'É só enfeite, não muda preço nem venda. Sai sozinho na virada de domingo para segunda.'],
      ],
    },
    {
      versao: '7.4.1', data: '2026-12-24', icone: '⬆️', titulo: 'O botão ⭐ melhor lembra do Megafone',
      resumo: 'O botão rápido tinha parado de sugerir o Megafone e a melhoria da peça do negócio.',
      itens: [
        ['correcao', 'Desde que as evoluções ficaram sem fim, o <b>⭐ melhor</b> nunca sugeria o <b>Megafone</b> nem a <b>melhoria da peça</b>. Agora ele sugere os dois assim que custam até <b>10%</b> da próxima evolução.'],
        ['equilibrio', 'As outras continuam iguais: primeiro a que dá mais lucro pelo preço.'],
      ],
    },
    {
      versao: '7.4', data: '2026-12-24', icone: '🐉', titulo: 'Voltou, já tem coisa acontecendo',
      resumo: 'Quem abre o jogo por poucos minutos agora também vê o Faísca pedir e os eventos da loja.',
      itens: [
        ['equilibrio', '🐉 Ficou <b>30 minutos ou mais</b> fora? O <b>Faísca</b> faz o primeiro pedido entre 30 segundos e 1 minuto depois que você abre o jogo (eram 3 a 5 minutos).'],
        ['equilibrio', '🎉 O primeiro <b>evento da loja</b> vem entre 1 e 2 minutos depois que você volta (eram 4 a 9).'],
        ['equilibrio', 'Daí em diante, e nas saídas mais curtas, os tempos continuam como antes.'],
      ],
    },
    {
      versao: '7.3.1', data: '2026-12-23', icone: '☁️', titulo: 'O resumo não some mais',
      resumo: 'Depois de escolher entre o save do aparelho e o da nuvem, a tela do que a loja vendeu volta.',
      itens: [
        ['correcao', 'A tela <b>Bem-vindo de volta</b> sumia quando aparecia a pergunta <b>Dois saves diferentes</b>. Agora ela volta logo depois da escolha, com os números do save que você escolheu.'],
        ['correcao', 'A pergunta também podia aparecer <b>sem precisar</b>, quando você fechava o jogo bem na hora em que ele salvava na nuvem. Agora o jogo reconhece que é o mesmo aparelho e segue salvando.'],
      ],
    },
    {
      versao: '7.3', data: '2026-12-23', icone: '📅', titulo: 'Missões da semana para a semana toda',
      resumo: 'As missões da semana acabavam em dois dias. Agora pedem mais, e pagam bem mais.',
      itens: [
        ['equilibrio', '📅 Metas maiores, para fazer aos poucos: <b>40 frenesis</b> (eram 15), <b>25 poderes da peça</b> (eram 10), <b>10 encomendas</b> (eram 3), <b>250 clientes VIP</b> (eram 50) e <b>1.800 clientes</b> (eram 400).'],
        ['equilibrio', 'A missão de vender lojas acompanha você: 3 lojas para quem está começando, 2 da 5ª à 8ª loja e 1 depois, porque as lojas grandes demoram mais.'],
        ['equilibrio', '💰 Cada missão paga <b>5 horas de vendas</b> (eram 2), e o prêmio cresce junto com a loja até você pegar.'],
        ['equilibrio', '⭐ Fechar as 3 agora dá <b>2 estrelas</b> (era 1).'],
        ['equilibrio', 'Vale a partir da <b>próxima segunda-feira</b>. As missões desta semana continuam como estão.'],
      ],
    },
    {
      versao: '7.2', data: '2026-12-23', icone: '🕶️', titulo: 'O agiota agora vale a pena',
      resumo: 'Ele virou o empréstimo do dinheiro grande e rápido: muito mais que o banco, para quem quer dar um salto e paga logo.',
      itens: [
        ['equilibrio', '🕶️ O agiota empresta até <b>8 horas de vendas</b> de uma vez (eram 90 minutos).'],
        ['equilibrio', 'Juros menores: <b>30% na hora</b> e mais <b>5% por hora</b> (eram 50% e 10%).'],
        ['equilibrio', 'A primeira visita dele agora é em <b>6 horas</b> (eram 4): ele leva 1 nível da sua maior evolução e espanta os clientes.'],
        ['equilibrio', 'Quem enrola se arrepende: da segunda visita em diante, a cada 4 horas, ele leva <b>2 níveis</b> por vez (era 1).'],
        ['visual', 'A tela dele mostra quanto você vai dever pagando em 1 hora e pagando em 6, e quantos níveis ele leva na próxima visita. E o ❓ Dúvidas explica quando usar o banco e quando usar o agiota.'],
      ],
    },
    {
      versao: '7.1', data: '2026-12-21', icone: '🖱️', titulo: 'Um clique basta',
      resumo: 'O botão verde de evolução rápida às vezes precisava de 2 cliques, principalmente no computador. Agora compra no primeiro.',
      itens: [
        ['correcao', 'O <b>botão verde de evolução</b> perdia o clique quando o texto dele mudava com o botão do mouse apertado. Não perde mais.'],
        ['correcao', 'Dá para comprar várias evoluções seguidas nele sem esperar entre um clique e outro. Ele compra sempre a evolução que estava escrita quando você apertou.'],
      ],
    },
    {
      versao: '7.0', data: '2026-12-21', icone: '🤝', titulo: 'Jogar com amigos',
      resumo: 'Escolha seu @nome de jogador, adicione os amigos, veja a loja deles, dispute o ranking e mande um presente por dia.',
      itens: [
        ['novo', '<b>@nome de jogador</b>: depois de entrar na nuvem, escolha um nome único (3 a 15 letras sem acento, números ou _). Ninguém mais pode usar o mesmo. A 1ª troca é livre (para corrigir erro de digitação); depois, 1 vez a cada 30 dias.'],
        ['novo', 'Seção <b>🤝 Amigos</b> no topo de ⭐ Progresso: digite o @nome de quem você conhece e toque em Adicionar. Quando a pessoa aceitar, vocês viram amigos.'],
        ['novo', 'Toque num amigo para <b>visitar a loja</b> dele: o dono com o visual que ele montou, o letreiro, o negócio de agora, as lojas vendidas e o faturamento.'],
        ['novo', '<b>🏆 Ranking</b> entre você e os seus amigos, por lojas vendidas ou por faturamento.'],
        ['novo', '<b>🎁 Presente do dia</b>: mande 1 por dia para cada amigo. Cada presente recebido vale 10 minutos de vendas da sua loja e entra no caixa quando você abre o jogo (até 5 por dia; os outros chegam como abraço). Não conta para a meta.'],
        ['novo', 'A bolinha da ⭐ Progresso acende quando chega um <b>pedido de amizade</b>.'],
        ['novo', 'Privacidade: só quem você aceitou vê o seu @nome e a sua loja; o e-mail nunca aparece. Apagar a conta apaga também o @nome e os amigos.'],
      ],
    },
    {
      versao: '6.10', data: '2026-12-20', icone: '🎨', titulo: 'Personalização',
      resumo: 'Monte a cara do dono e da sua loja, com itens especiais que saem das conquistas e dão bônus.',
      itens: [
        ['novo', 'Em ⚙️ Ajustes → <b>🎨 Personalizar</b>: escolha pele, cabelo, corte, camisa, chapéu, óculos, roupa e acessório do dono, e o letreiro, o tapete, a planta, o quadro e o enfeite do balcão da loja. A escolha vale para todas as lojas.'],
        ['novo', '<b>12 itens especiais</b> liberados pelas conquistas (🥈 prata, 🥇 ouro e secretas), como 👒 chapéu de palha, 👑 coroa, 💡 letreiro neon e 🐱 gato da sorte. Cada um dá um bônus enquanto está em uso.'],
        ['visual', 'Os itens aparecem na cena, no traço da loja. O piso, a parede e o toldo continuam sendo de cada ramo.'],
        ['equilibrio', '🧑‍💼 O <b>treino do gerente</b> agora vale só na loja atual: cada loja é uma loja. Ao vender, o gerente sai e o treino zera, como as evoluções; na próxima, contrate e treine de novo.'],
      ],
    },
    {
      versao: '6.9', data: '2026-12-20', icone: '🧑‍💼', titulo: 'Gerente',
      resumo: 'Um funcionário novo que segura a loja enquanto você está fora: resolve os problemas pendentes e não deixa boleto protestar. Ideia do jogador Dã!',
      itens: [
        ['novo', 'Depois de vender a 1ª loja, o <b>🧑‍💼 Gerente</b> aparece na aba Equipe. Ele só trabalha com o jogo fechado: cada problema pendente espera 30 min e ele resolve.'],
        ['novo', 'Ele tenta negociar: se conseguir, paga com <b>50% de desconto</b>; se não, paga cheio. <b>Boleto nunca chega a protestar</b> (ele corre antes do prazo do cartório). Ele só paga se o caixa der, e nunca deixa o caixa zerado.'],
        ['novo', 'Começa com <b>20%</b> de chance de negociar. O botão <b>🎓 Treinar</b> sobe +5% por nível até 50%.'],
        ['novo', 'Quando você volta, o resumo do tempo fora conta o que o gerente fez.'],
        ['equilibrio', 'Ele tem salário (pesa nas despesas também com o jogo fechado) e é contratado de novo a cada loja. Com o jogo fechado continuam aparecendo no máximo 3 problemas, contando os que ele resolveu.'],
      ],
    },
    {
      versao: '6.8', data: '2026-12-20', icone: '⭐', titulo: 'Evoluções sem fim + Boosts',
      resumo: 'Depois do nível máximo, as evoluções continuam com níveis ⭐, sem limite. E chegaram os boosts: 4 compras de efeito passageiro. O dinheiro não fica mais parado esperando a meta.',
      itens: [
        ['novo', 'Chegou no máximo? A evolução continua: <b>⭐1, ⭐2, ⭐3...</b> Cada nível ⭐ dá metade do efeito de um nível normal (Estoque +7,5% de vendas, Divulgação +10% de vendas e +7,5% de clientes, Atendimento +10% no gasto, Contador -4% de despesas, Loja online +2,5% de vendas, Megafone +3 s de frenesi) e custa 2,2× o anterior.'],
        ['novo', 'O botão rápido (⭐ melhor / 💲 barato) também compra níveis ⭐. Eles zeram ao vender a loja, como as evoluções.'],
        ['novo', '🚀 <b>Boosts</b> no fim da aba Crescer: 📣 <b>Panfletagem</b> (+50% de clientes e de vendas por 10 min), 💎 <b>Noite VIP</b> (chance de VIP em dobro por 5 min), 🌙 <b>Turno da noite</b> (+3 h de loja vendendo na próxima vez que você fechar o jogo) e 🛡️ <b>Seguro da loja</b> (nenhum problema novo por 30 min).'],
        ['equilibrio', 'O preço dos boosts acompanha as vendas da loja, e cada compra do mesmo boost deixa o próximo 1,5× mais caro até você vender a loja. Panfletagem e Noite VIP valem com o jogo aberto: acabam quando você sai.'],
        ['equilibrio', 'Algumas partes param no máximo para não quebrar o jogo: tamanho da prateleira, chance de VIP, problemas mais raros, horas fora do jogo e recarga do frenesi.'],
      ],
    },
    {
      versao: '6.7', data: '2026-12-19', icone: '💰', titulo: 'Dinheiro no lugar no computador',
      resumo: 'No computador, o dinheiro do topo não sai mais da tela quando um cliente compra.',
      itens: [
        ['correcao', 'No computador (tela larga), o valor do caixa dava um pulinho a cada compra e saía pela esquerda, criando uma barra de rolagem de lado. Agora ele pula no lugar e a tela fica parada. Valeu pelo aviso!'],
      ],
    },
    {
      versao: '6.6', data: '2026-12-19', icone: '🏷️', titulo: 'Quais negócios você já teve',
      resumo: 'Na hora de vender e abrir outra loja, cada negócio mostra se você já vendeu, quantas vezes, ou se nunca abriu. E o dono voltou a cobrar na loja nova.',
      itens: [
        ['novo', 'Na escolha do próximo negócio (ao vender a loja ou recomeçar), cada opção ganhou uma etiqueta: <b>✅ Vendeu 2 vezes</b>, <b>📍 Aberta agora</b> ou <b>🆕 Nunca abriu</b>. Assim fica fácil variar e saber o que falta conhecer. Ideia de um jogador do grupo!'],
        ['correcao', 'Às vezes, ao abrir uma loja nova, o dono ficava parado fora do lugar e não cobrava ninguém: a fila crescia até você contratar o Caixa. Agora ele volta para o balcão sozinho e atende a fila. Valeu pelo aviso!'],
      ],
    },
    {
      versao: '6.5', data: '2026-12-19', icone: '🖥️', titulo: 'Animações calmas no computador',
      resumo: 'Corrigidas as animações aceleradas em quem usa "reduzir animações" no aparelho.',
      itens: [
        ['correcao', 'Com a opção <b>reduzir animações</b> ligada no computador ou no celular (no Windows ela é comum: Acessibilidade → Efeitos de animação), as animações da loja ficavam super aceleradas. Agora elas ficam paradas e calmas, como a opção pede.'],
      ],
    },
    {
      versao: '6.4', data: '2026-12-19', icone: '👥', titulo: 'Loja lotada vende tudo',
      resumo: 'Quando a loja lota, ninguém mais vai embora sem comprar.',
      itens: [
        ['correcao', 'A loja só cabia 6 clientes (8 no frenesi) e quem chegava com ela cheia não comprava. Agora quem não cabe entra junto com o próximo: o cliente aparece com um selo <b>×2</b>, <b>×3</b>... e paga a compra de todos.'],
        ['equilibrio', 'Com isso, Divulgação, frenesi, eventos e peças que trazem mais clientes passam a render de verdade nas lojas grandes, e os clientes atendidos batem com o número de clientes por minuto do topo.'],
      ],
    },
    {
      versao: '6.3', data: '2026-12-18', icone: '🔴', titulo: 'Bolinha da aba Progresso explicada',
      resumo: 'Agora a aba Progresso diz por que a bolinha vermelha acendeu.',
      itens: [
        ['correcao', 'Quando a bolinha vermelha da <b>⭐ Progresso</b> acende, o topo da aba mostra o motivo: estrelas para gastar nos talentos, missão pronta para resgatar ou conquista nova (com o nome). Toque no aviso para ir direto até ela.'],
        ['visual', 'A conquista que você acabou de ganhar aparece com o selo <b>NOVA</b> na lista.'],
      ],
    },
    {
      versao: '6.2', data: '2026-12-18', icone: '🍺', titulo: 'Bar',
      resumo: 'Depois do Shopping, um boteco bem brasileiro: lota de noite, no fim de semana e em dia de jogo.',
      itens: [
        ['novo', 'Novo negócio, o <b>🍺 Bar</b>, liberado na 13ª loja vendida. Movimento forte das 18h às 2h e mais ainda na sexta e no sábado; domingo e segunda são mais fracos.'],
        ['novo', 'Peça <b>Chopeira</b>: "Chope gelado! toque" e os próximos clientes levam 2 itens. Poder <b>🍻 Happy hour</b>: 50% mais clientes. Evolução própria: Chopeira dupla.'],
        ['novo', 'Evento <b>⚽ Jogo do Brasil na TV</b>, só no Bar e só das 16h às 23h: o bar lota.'],
        ['novo', 'Problema novo só do Bar, a <b>📒 Conta pendurada</b>: ache o nome do freguês no caderninho antes do tempo acabar. Cada nome achado traz uma parte do fiado de volta. Resistência nova: <b>Freguês honesto</b> e série de conquistas <b>📒 Caderninho em dia</b>.'],
        ['visual', 'No Bar, a TV passa novela, plantão, previsão do tempo, desenho e outros programas quando não tem jogo.'],
        ['visual', 'Cena de boteco: azulejo, ladrilho, TV no alto, quadro de giz, bandeirinhas verde-amarelas e a placa "FIADO SÓ AMANHÃ".'],
      ],
    },
    {
      versao: '6.1', data: '2026-12-18', icone: '📱', titulo: 'Barra de abas no lugar',
      resumo: 'A barra de abas não sobe mais nas abas curtas.',
      itens: [
        ['correcao', 'No iPhone, nas abas com pouca coisa (como 👥 Equipe), a barra de abas subia e deixava uma sobra clara embaixo. Agora ela fica colada no rodapé em todas as abas.'],
      ],
    },
    {
      versao: '6.0', data: '2026-12-18', icone: '☁️', titulo: 'Save na nuvem',
      resumo: 'Seu progresso agora pode ficar guardado na nuvem e voltar em qualquer aparelho.',
      itens: [
        ['novo', 'Em ⚙️ Ajustes → <b>Salvar na nuvem</b>: entre com seu e-mail (chega um código de 6 números) e o jogo salva sozinho. Se o celular apagar o jogo ou você trocar de aparelho, é só entrar de novo que tudo volta.'],
        ['novo', 'Você entra uma vez só. Depois o jogo entra sozinho e salva a cada poucos minutos, ao fechar e ao vender uma loja. Sem internet, ele espera e salva quando a conexão voltar.'],
        ['novo', 'Se o aparelho e a nuvem tiverem jogos diferentes, você escolhe qual fica. O outro vira uma reserva, que dá para recuperar em 💾 Backup.'],
        ['novo', 'É opcional: quem não quiser continua jogando igual. Tem <b>política de privacidade</b> e um botão para <b>apagar a conta</b> quando quiser.'],
      ],
    },
    {
      versao: '5.11', data: '2026-12-18', icone: '🐶', titulo: 'Pets redesenhados',
      resumo: 'Os pets ganharam desenho novo, no mesmo traço da loja, e agora têm vida própria.',
      itens: [
        ['visual', 'Cachorro, papagaio, coelho, raposa, gato astronauta, coruja e tartaruga foram redesenhados e piscam, respiram e mexem orelhas, rabo e asas.'],
        ['novo', 'Cada um tem seu jeito: o <b>cachorro</b> e a <b>raposa</b> passeiam, sentam e deitam; o <b>papagaio</b> voa do poleiro até o balcão; o <b>gato astronauta</b> flutua; a <b>coruja</b> fica no balcão virando a cabeça; a <b>tartaruga</b> anda devagarinho e se esconde no casco com carinho.'],
        ['visual', 'O aquário ganhou bolhas e uma alga balançando.'],
        ['correcao', 'Quando o papagaio (ou outro pet) falava, o desenho descia para dar espaço ao texto, e a frase ficava parada na tela. Agora a fala aparece num balão em cima dele.'],
      ],
    },
    {
      versao: '5.10', data: '2026-12-18', icone: '⚠️', titulo: 'Cuidado ao remover o jogo da tela inicial',
      resumo: 'No iPhone, remover o ícone da tela inicial apaga o progresso.',
      itens: [
        ['correcao', 'A nota do ícone novo sugeria remover o jogo da tela inicial e adicionar de novo. <b>Não faça isso sem backup:</b> no iPhone, o jogo da tela inicial guarda o progresso só nele, e remover o ícone apaga tudo. O ícone novo aparece sozinho com o tempo.'],
        ['novo', 'O aviso agora está também em ⚙️ Ajustes → 💾 Backup e nas perguntas frequentes.'],
      ],
    },
    {
      versao: '5.9', data: '2026-12-18', icone: '🏃', titulo: 'Disputa mais difícil',
      resumo: 'A briga com o concorrente agora pede reflexo de verdade.',
      itens: [
        ['equilibrio', 'Na disputa da calçada aparecem os <b>🏃 apressados</b>: mais ou menos 1 em cada 3 clientes passa correndo, bem mais rápido que os outros, e às vezes vêm dois juntos.'],
        ['equilibrio', 'Os outros clientes também atravessam um pouco mais rápido. Dá para vencer, mas não dá mais para fazer 21 × 0 tão fácil.'],
      ],
    },
    {
      versao: '5.8', data: '2026-12-18', icone: '🏪', titulo: 'Ícone novo',
      resumo: 'O jogo ganhou um ícone novo: a lojinha de toldo laranja, de porta aberta.',
      itens: [
        ['visual', 'Ícone novo na tela inicial do celular e na aba do navegador. Ele troca sozinho com o tempo. <b>Não remova o jogo da tela inicial para trocar o ícone:</b> no iPhone, isso apaga o progresso. Se for remover, faça antes um backup em ⚙️ Ajustes → 💾 Backup.'],
      ],
    },
    {
      versao: '5.7', data: '2026-12-17', icone: '📜', titulo: 'Notas de atualização',
      resumo: 'Esta página! Tudo o que muda no jogo, às claras e num lugar só.',
      itens: [
        ['novo', 'Todas as versões do jogo, da mais nova para a mais antiga, com o que entrou, o que foi ajustado e o que foi consertado. Dá para buscar e filtrar.'],
        ['novo', 'Fica em ⚙️ Ajustes → 📜 Notas de atualização, e a janela de novidades também leva até aqui. As versões que você ainda não viu aparecem com o selo <b>NOVO PRA VOCÊ</b>.'],
      ],
    },
    {
      versao: '5.6', data: '2026-12-17', icone: '📊', titulo: 'O jogo anota o que você mais usa',
      resumo: 'Para equilibrar o jogo com dados de verdade.',
      itens: [
        ['novo', 'O jogo passa a contar, <b>só no seu save</b>, quantas vezes cada botão é tocado, quais evoluções você compra (e em que ordem) e quanto tempo fica em cada aba. Nada sai do celular e não tem nada pessoal.'],
        ['novo', 'Quando você manda o save na enquete, esses números mostram o que todo mundo mais usa, o que fica de lado e o que precisa de ajuste.'],
      ],
    },
    {
      versao: '5.5', data: '2026-12-17', icone: '🚪', titulo: 'Lojas com mais calma e porta de vidro',
      resumo: 'Cada loja agora dura mais que a anterior, e a porta mostra a rua de verdade.',
      itens: [
        ['equilibrio', 'Cada loja nova pede um pouco mais de tempo que a anterior: a 1ª continua em ~1 dia, a 5ª leva ~2 e, da 11ª em diante, ~4 dias. O Shopping vira uma conquista de verdade (por volta do 29º dia).'],
        ['equilibrio', 'A loja que você estava tocando quando a regra chegou ficou com a meta antiga. A regra nova vale a partir da próxima.'],
        ['visual', 'A <b>porta de vidro</b> mostra a rua: céu da hora, nuvens, prédios, calçada e gente passando bem pertinho. Quando a porta abre, aparece a rua inteira.'],
        ['correcao', 'Os pedestres da janela voltaram a ser desenhados do jeito certo (o minigame da calçada atrapalhava o desenho deles).'],
      ],
    },
    {
      versao: '5.4', data: '2026-12-17', icone: '👆', titulo: 'Aviso de dívida e toques certeiros',
      itens: [
        ['novo', 'Ao vender a loja com <b>banco, empréstimo à vista ou agiota</b> pendente, a janela "Meta batida!" mostra quanto você deve, avisa que a dívida vai junto para a loja nova e tem botões para pagar antes.'],
        ['correcao', 'Os botões não pedem mais <b>dois toques</b> às vezes no iPhone. Missões, banco e encomenda se redesenhavam sozinhos e o Safari cancelava o toque que pegava essa troca.'],
      ],
    },
    {
      versao: '5.3', data: '2026-12-17', icone: '🥊', titulo: 'Concorrente na rua',
      resumo: 'Uma loja rival abre do outro lado da rua e disputa os seus clientes.',
      itens: [
        ['novo', 'Da 2ª loja em diante, quando você passa de 30% da meta, abre uma <b>loja rival</b> que leva 20% das suas vendas e clientes, com o jogo aberto ou fechado.'],
        ['novo', 'Toque em <b>🥊 Disputar</b>: 10 segundos para puxar os clientes da calçada para a sua porta. Venceu, o rival fecha e você ganha 30 minutos de vendas. Perdeu, tenta de novo em 15 minutos. Se ninguém disputar, ele desiste em 6 horas.'],
        ['novo', 'Série de conquistas <b>Briga de rua</b> (1, 5 e 15 rivais vencidos), com o título "Terror da concorrência".'],
        ['visual', 'O panfleteiro de colete laranja do rival aparece na sua loja gritando "Promoção lá do lado!".'],
      ],
    },
    {
      versao: '5.2', data: '2026-12-17', icone: '⚖️', titulo: 'Rebalanceamento geral',
      resumo: 'Conquistas, resistências e minigames repensados para durar a semana toda.',
      itens: [
        ['equilibrio', 'As conquistas da primeira lista pedem um pouco mais (600 clientes, 20 VIPs, faturar R$ 100 mil numa loja, abrir a 4ª loja…) e saem ao longo da 1ª semana. Os bônus são os mesmos e ninguém perdeu nenhuma.'],
        ['equilibrio', 'As <b>resistências</b> sobem rápido no começo e cada vez mais devagar perto dos 50%. A Casca grossa pede 40%. Quem já tinha resistência não perdeu nada.'],
        ['equilibrio', 'Minigames: a 🤝 Lábia dá +5% por nível; no fiscal, cada papel certo tira 25% (até 85% com bônus); no boleto, só a parada <b>perfeita</b> zera os juros.'],
        ['correcao', 'O cartão do boleto parou de piscar.'],
        ['correcao', 'Caixa muito grande agora diminui a letra e cabe na tela.'],
        ['correcao', 'A bolinha da aba Crescer só acende quando aparece evolução nova para comprar.'],
        ['correcao', 'O som volta depois de uma ligação no iPhone.'],
      ],
    },
    {
      versao: '5.1', data: '2026-12-15', icone: '🕶️', titulo: 'O agiota e 5 negócios novos',
      resumo: 'O lado escuro do dinheiro e um negócio novo a cada loja vendida até o Shopping.',
      itens: [
        ['novo', 'O <b>agiota</b> empresta até com nome sujo e no meio da crise. Mas os juros sobem toda hora e, sem pagar em 4 horas, ele visita a loja, leva 1 nível da sua maior evolução e espanta os clientes.'],
        ['novo', 'Cinco negócios novos, um a cada venda: <b>🏋️ Academia</b> (8ª), <b>🌸 Floricultura</b> (9ª), <b>🍣 Restaurante japonês</b> (10ª), <b>🏨 Pousada</b> (11ª) e o grande final, o <b>🏬 Shopping</b> (12ª). Cada um com a sua peça e o seu poder.'],
        ['visual', 'Móveis e máquinas ficam no chão, depois do balcão; na parede, só janela, vitrine, espelho e placas. O Shopping ganhou o 📺 Telão de anúncio.'],
      ],
    },
    {
      versao: '5.0', data: '2026-12-14', icone: '💳', titulo: 'Dinheiro e dívidas',
      resumo: 'Seu nome na praça: score, banco, boleto e três jeitos de cobrar o caloteiro.',
      itens: [
        ['novo', '<b>Score de crédito</b> de 0 a 1000 (veja em ⭐ Progresso). Pagar em dia sobe, atrasar desce.'],
        ['novo', '<b>🏦 Banco</b> a qualquer hora: empréstimo parcelado ou à vista, com desconto para quitar.'],
        ['novo', 'O <b>boleto</b> parado fica mais caro a cada hora e, depois de 6 horas, é protestado.'],
        ['novo', 'O cliente que não paga tem 3 jeitos de cobrar: você mesmo no minigame, o <b>cobrador</b> ou <b>tirar satisfação</b>.'],
        ['correcao', 'Minigames sem zoom: tocar rápido com dois dedos não aproxima mais a tela no iPhone.'],
      ],
    },
    {
      versao: '4.2', data: '2026-12-13', icone: '🎁', titulo: 'Presente diário que nunca para de crescer',
      itens: [
        ['equilibrio', 'Passou do 7º dia seguido? A tela mostra a semana 2, 3… e cada dia seguido vale mais que o anterior (+10 minutos de vendas por dia). Só não pode pular um dia.'],
        ['equilibrio', 'O 🐉 Faísca brilha a cada 3 a 5 minutos e espera o seu toque por 45 segundos.'],
      ],
    },
    {
      versao: '4.1', data: '2026-12-12', icone: '☕', titulo: 'Cafeteria, Loja de games e talentos novos',
      itens: [
        ['novo', '<b>☕ Cafeteria</b> (4 lojas vendidas): lota de manhã e é a única que ganha clientes na Chuva. A máquina de espresso faz entrar 2 clientes de uma vez.'],
        ['novo', '<b>🎮 Loja de games</b> (7 lojas vendidas): VIP 2× mais comum, o Fliperama e o evento Lançamento.'],
        ['novo', 'A árvore ganhou os ramos <b>👥 Equipe</b> e <b>🛠️ Ofício</b>, e a <b>Maestria ♾️</b>: com tudo completo, cada nível dá +1% de vendas, sem limite.'],
      ],
    },
    {
      versao: '4.0', data: '2026-12-12', icone: '🏆', titulo: 'Conquistas em séries e pets especiais',
      itens: [
        ['novo', '<b>11 séries de conquistas</b> com 🥉 bronze (dinheiro), 🥈 prata (1 ⭐) e 🥇 ouro (um título para mostrar no topo), mais 6 secretas. Tudo com barra de progresso.'],
        ['novo', 'O ouro de algumas séries libera <b>pets especiais</b> com bônus: 🦊 Raposa de fogo, 🐱 Gato astronauta, 🦉 Coruja sábia e 🐢 Tartaruga dourada.'],
      ],
    },
    {
      versao: '3.3', data: '2026-12-12', icone: '🗂️', titulo: 'Abas no rodapé',
      itens: [
        ['visual', 'A tela ficou organizada em abas: 🏪 Loja, ⬆️ Crescer, 👥 Equipe, ⭐ Progresso e ⚙️ Ajustes. A bolinha vermelha avisa quando tem algo para ver.'],
        ['novo', 'O botão rápido ganhou um seletor: <b>⭐ melhor</b> compra o que mais rende e <b>💲 barato</b> compra o mais barato primeiro.'],
        ['visual', 'O Faísca virou um dragãozinho em pixel art.'],
      ],
    },
    {
      versao: '3.2', data: '2026-12-11', icone: '🔊', titulo: 'Sons e botão rápido',
      itens: [
        ['novo', 'A loja tem som: sino da porta, burburinho dos clientes, chuva e um som para cada peça e pet. A música é opcional, em ⚙️ Ajustes.'],
        ['novo', 'O <b>botão verde</b> embaixo do Frenesi compra a evolução que mais rende, sem descer a tela.'],
      ],
    },
    {
      versao: '3.1', data: '2026-12-11', icone: '🍦', titulo: 'Sorveteria e Pet shop',
      itens: [
        ['novo', '<b>🍦 Sorveteria</b> (2 lojas vendidas): lota à tarde, das 12h às 17h. Toque no Balcão de sabores para a cobertura extra.'],
        ['novo', '<b>🐾 Pet shop</b> (3 lojas vendidas): a Banheira dá banho e dinheiro na hora. E tem cliente que chega com o bichinho!'],
      ],
    },
    {
      versao: '3.0', data: '2026-12-11', icone: '🐾', titulo: 'Pets, missões da semana e aparência',
      itens: [
        ['novo', 'Escolha o <b>pet da loja</b> (cachorro, papagaio, coelho, aquário…) e dê um nome com o 🎲.'],
        ['novo', '<b>Missões da semana</b>: feche as 3 e ganhe ⭐.'],
        ['novo', 'Quem jogou o alfa ganhou o <b>🐉 Faísca</b>, que chama um cliente dourado e espanta um problema por dia.'],
        ['visual', 'Modo escuro, letra maior e menos animação, em ⚙️ Ajustes.'],
        ['novo', 'Vender a loja agora pede confirmação.'],
      ],
    },
    {
      versao: '2.1', data: '2026-12-10', icone: '🛵', titulo: 'Peças em todos os ramos',
      itens: [
        ['novo', 'Todo ramo tem a sua peça: 🚗 Elevador na Oficina, 💺 Cadeira com espelho no Salão (o cliente vira VIP!), 🛵 Moto de entrega na Pizzaria e 📋 Balcão de receitas na Farmácia.'],
        ['equilibrio', 'As melhorias das peças ficaram bem mais baratas.'],
      ],
    },
    {
      versao: '2.0', data: '2026-12-10', icone: '🪄', titulo: 'Peças dos ramos, Mercadinho e Loja de roupas',
      itens: [
        ['novo', 'Lojinha, Padaria, Mercadinho e Loja de roupas ganharam uma <b>peça</b>: toque quando ela pedir e ligue o <b>poder</b> no botão ao lado do Frenesi.'],
        ['novo', 'Ramos novos: <b>🛒 Mercadinho</b> (já na 1ª venda) e <b>👗 Loja de roupas</b>, com datas especiais.'],
      ],
    },
    {
      versao: '1.1', data: '2026-12-09', icone: '❓', titulo: 'Perguntas frequentes',
      itens: [
        ['novo', 'Ficou com dúvida? ⚙️ Ajustes tem as perguntas frequentes, com busca.'],
      ],
    },
    {
      versao: '1.0', data: '2026-12-09', icone: '⚖️', titulo: 'Atualização Equilíbrio',
      resumo: 'Quem jogava muito empacava na 3ª loja. Agora cada loja nova é maior.',
      itens: [
        ['equilibrio', 'Cada loja nova é um <b>ponto maior</b>: vende e cobra mais.'],
        ['novo', 'A loja vendida vira <b>filial</b> e continua rendendo um pouco (veja em ⭐ Progresso).'],
        ['equilibrio', 'Aluguel cresce com o ponto e tem imposto da 3ª loja em diante.'],
        ['equilibrio', 'Na crise, o empréstimo vira dívida e a família ajuda 1 vez por dia.'],
        ['equilibrio', 'Encomendas pedem tudo o que foi combinado (a chuva desconta o pedido). Contador e Loja online passaram a valer a compra.'],
        ['novo', 'Missões novas a cada 8 horas.'],
      ],
    },
    {
      versao: '0.6', data: '2026-12-09', icone: '🎲', titulo: 'Loja nova, nome novo',
      itens: [
        ['novo', 'Ao vender a loja, você dá nome à próxima. O 🎲 sorteia nomes do ramo.'],
        ['equilibrio', 'A Pizzaria lota das 17h às 3h.'],
        ['correcao', 'A janela da loja não mostra mais barras de rolagem no computador.'],
      ],
    },
    {
      versao: '0.5', data: '2026-12-08', icone: '🧑‍🤝‍🧑', titulo: 'Funcionários em ação',
      itens: [
        ['novo', 'O Caixa cobra, a Vendedora recebe na porta e o Estoquista repõe.'],
        ['novo', 'A prateleira esvazia com as vendas e, vazia, o cliente vai embora. Toque nela para repor.'],
      ],
    },
    {
      versao: '0.4', data: '2026-12-08', icone: '🍕', titulo: 'Pizzaria e Farmácia',
      itens: [
        ['novo', '<b>🍕 Pizzaria</b> (4 lojas vendidas): lota à noite e fica fraca de manhã.'],
        ['novo', '<b>💊 Farmácia</b> (5 lojas vendidas): bem menos problemas, mas o frenesi rende menos.'],
      ],
    },
    {
      versao: '0.3', data: '2026-12-08', icone: '🎯', titulo: 'Metas mais justas',
      itens: [
        ['equilibrio', 'A meta de cada loja nova cresce bem menos (×1,7 em vez de ×2,4), e cada estrela vale mais.'],
        ['novo', 'O jogo avisa as novidades quando você abre depois de uma atualização.'],
      ],
    },
    {
      versao: '0.2', data: '2026-12-06', icone: '🌳', titulo: 'A loja ganha vida',
      resumo: 'Um dia inteiro de novidades logo depois da estreia.',
      itens: [
        ['visual', 'Lojinha animada com funcionário e clientes, janela com o céu da hora de verdade, gente passando na rua e um gato que mora na prateleira.'],
        ['novo', 'Clientes pagam de verdade e às vezes aparece um <b>VIP</b> que gasta muito.'],
        ['novo', '<b>⚡ Frenesi de vendas</b>, meta por loja com ⭐ estrelas, sons, tutorial e estatísticas.'],
        ['novo', 'Missões do dia, presente por dias seguidos e eventos aleatórios.'],
        ['novo', 'Crise com escolhas e minigames para resolver os problemas.'],
        ['novo', 'Funcionários e os primeiros ramos: Lojinha, Padaria, Oficina e Salão.'],
        ['novo', 'Nome da loja no letreiro, <b>árvore de talentos</b> e encomendas com prazo.'],
      ],
    },
    {
      versao: '0.1', data: '2026-12-05', icone: '🏪', titulo: 'As portas se abrem',
      resumo: 'A primeira versão do jogo.',
      itens: [
        ['novo', 'Você abre uma loja e precisa mantê-la aberta: ela vende e gasta sozinha, até com o jogo fechado.'],
        ['novo', 'Problemas aparecem de tempo em tempo; se acumular, vem a crise e, no pior caso, a falência.'],
        ['novo', 'Funciona no celular, instala na tela inicial e abre sem internet.'],
      ],
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = NOTAS;
  else root.NOTAS = NOTAS;
})(typeof self !== 'undefined' ? self : this);
