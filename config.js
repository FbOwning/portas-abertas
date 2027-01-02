// =============================================================
//  NÚMEROS DO JOGO — ajuste aqui à vontade.
//  Valores em reais (R$). Tempos em minutos, salvo indicação.
//  Depois de mudar, recarregue o jogo (no celular pode ser
//  preciso fechar e abrir de novo para pegar a versão nova).
// =============================================================
(function (root) {
  const CONFIG = {
    // ---------- Empresa ----------
    caixaInicial: 1000,            // caixa ao abrir (e ao recomeçar)
    vendasPorMinuto: 12,           // vendas base, sem melhorias
    despesasPorMinuto: 6,          // aluguel, luz etc.

    // ---------- Tempo fora ----------
    // Hora do aparelho atrasada: a loja espera o relógio alcançar (senão adiantar e voltar a hora viraria dinheiro),
    // no máximo por isto ou pelo máximo do tempo fora, o que for maior
    relogio: { esperaMaxHoras: 12 },
    horasMaximasFora: 8,           // rende fora do jogo por no máximo isto
    segundosParaContarComoFora: 60, // pausa maior que isto vira "tempo fora"

    // ---------- Melhorias ----------
    // custo do nível N = custoBase * multiplicadorCusto^N
    // Nível ⭐: depois do máximo a evolução continua sem limite; cada ⭐ dá "fator" do efeito de um nível
    // (só nas propriedades em "estrela" de cada evolução) e custa "multiplicadorCusto" × o anterior.
    // Boosts (6.8): efeito passageiro, preço em minutos de vendas da loja (baseSalesPerMin × custoMin)
    boosts: {
      panfletagem: { icone: '📣', nome: 'Panfletagem', minutos: 10, custoMin: 20, multiplicador: 1.5 },
      vip:         { icone: '💎', nome: 'Noite VIP', minutos: 5, custoMin: 15, multiplicador: 2 },
      turno:       { icone: '🌙', nome: 'Turno da noite', horas: 3, custoMin: 30 },
      seguro:      { icone: '🛡️', nome: 'Seguro da loja', minutos: 30, custoMin: 25 },
    },
    boostPrecoSobe: 1.5, // cada compra do mesmo boost na loja deixa o próximo mais caro
    // Enfeites de Natal em todas as cenas na hora do aparelho: [ano, mês, dia]. "ate" já é o 1º dia sem enfeite.
    // clientesEVendas: bônus enquanto dura; conquista: exclusiva de quem abrir o jogo nesses dias (outro ano = outra conquista em "secretas").
    temaNatal: { de: [2026, 12, 24], ate: [2026, 12, 28], clientesEVendas: 1.25, conquista: 'natal2026' },
    // Botão ⭐ melhor: Megafone e melhoria da peça não entram na conta do lucro; são sugeridos quando custam até isto da próxima evolução
    rapidoApoio: 0.10,
    melhoriasEstrela: { fator: 0.5, multiplicadorCusto: 2.2 },
    melhorias: {
      estoque: {
        nome: 'Estoque',
        descricao: '+15% de vendas por nível',
        custoBase: 150, multiplicadorCusto: 1.85, nivelMaximo: 10,
        bonusVendas: 0.15, estrela: ['bonusVendas'],
      },
      divulgacao: {
        nome: 'Divulgação',
        descricao: '+20% de vendas e +15% de clientes por nível',
        custoBase: 300, multiplicadorCusto: 1.95, nivelMaximo: 10,
        bonusVendas: 0.20,
        maisClientes: 0.15, estrela: ['bonusVendas', 'maisClientes'],
      },
      atendimento: {
        nome: 'Atendimento',
        descricao: 'Clientes gastam +20%, VIP mais comum e problemas 12% mais raros, por nível',
        custoBase: 200, multiplicadorCusto: 1.9, nivelMaximo: 10,
        bonusVendas: 0,
        gastoClientes: 0.20,
        vipMaisComum: 0.01,
        problemasMaisRaros: 0.12, estrela: ['gastoClientes'],
      },
      contador: {
        nome: 'Contador',
        descricao: '-8% de despesas e -2% em boletos e multas por nível',
        custoBase: 400, multiplicadorCusto: 2.1, nivelMaximo: 5,
        menosDespesas: 0.08, multasMenores: 0.02, estrela: ['menosDespesas'],
      },
      lojaOnline: {
        nome: 'Loja online',
        descricao: '+1h fora do jogo e +5% de vendas por nível',
        custoBase: 600, multiplicadorCusto: 2.2, nivelMaximo: 8,
        horasForaExtra: 1, bonusVendas: 0.05, estrela: ['bonusVendas'],
      },
      megafone: {
        nome: 'Megafone',
        descricao: 'Frenesi dura +6s e recarrega 10% mais rápido por nível',
        custoBase: 350, multiplicadorCusto: 2.0, nivelMaximo: 5,
        frenesiSegExtra: 6, frenesiRecargaMenor: 0.10, estrela: ['frenesiSegExtra'],
      },
      // Melhorias das peças: só aparecem no ramo da peça (campo ramo).
      // bonusMaior: aumenta a parte "a mais" dos bônus da peça; intervaloMenor: pede toque mais vezes;
      // restamMais: o bônus do toque vale para mais clientes.
      vitrineDecorada: {
        nome: 'Vitrine decorada', ramo: 'loja',
        descricao: '+8% no bônus da Vitrine nova por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      fornoMaior: {
        nome: 'Forno maior', ramo: 'padaria',
        descricao: 'O forno assa 6% mais rápido por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      ilhaMaior: {
        nome: 'Ilha maior', ramo: 'mercadinho',
        descricao: 'Mais ofertas: a ilha pede reposição 5% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.05,
      },
      espelhoGrande: {
        nome: 'Provador com espelho grande', ramo: 'roupas',
        descricao: '+3% no bônus do Provador e da Liquidação por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.03,
      },
      ferramentasNovas: {
        nome: 'Ferramentas novas', ramo: 'oficina',
        descricao: '+8% no bônus do Elevador e da Revisão completa por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      cadeiraPremium: {
        nome: 'Cadeira premium', ramo: 'salao',
        descricao: 'A cadeira fica pronta 5% mais rápido por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.05,
      },
      motoRapida: {
        nome: 'Moto mais rápida', ramo: 'pizzaria',
        descricao: 'Entregas saem 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      balcaoOrganizado: {
        nome: 'Balcão organizado', ramo: 'farmacia',
        descricao: '+8% no bônus do Balcão e do Plantão 24h por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      freezerMaior: {
        nome: 'Freezer maior', ramo: 'sorveteria',
        descricao: '+8% no bônus do Balcão de sabores e do Dia de calor por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      secadorPotente: {
        nome: 'Secador potente', ramo: 'petshop',
        descricao: 'Banhos saem 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      moedorProfissional: {
        nome: 'Moedor profissional', ramo: 'cafeteria',
        descricao: 'Espresso sai 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      fliperamaTurbo: {
        nome: 'Fliperama turbo', ramo: 'games',
        descricao: '+8% no bônus do Fliperama e da Noite de lançamento por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      // Atualização 5b
      halteresNovos: {
        nome: 'Halteres novos', ramo: 'academia',
        descricao: '+8% no bônus da Esteira e da Aula aberta por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      estufa: {
        nome: 'Estufa', ramo: 'floricultura',
        descricao: 'Buquês saem 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      facaSushiman: {
        nome: 'Faca de sushiman', ramo: 'japones',
        descricao: '+8% no bônus da Esteira de sushi e do Festival de temaki por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      camaKing: {
        nome: 'Cama king size', ramo: 'pousada',
        descricao: '+8% no bônus da Alta temporada por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, bonusMaior: 0.08,
      },
      telaoHD: {
        nome: 'Telão em HD', ramo: 'shopping',
        descricao: 'O telão chama gente 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
      chopeiraDupla: {
        nome: 'Chopeira dupla', ramo: 'bar',
        descricao: 'A chopeira pede toque 6% mais vezes por nível',
        custoBase: 40, multiplicadorCusto: 2.0, nivelMaximo: 5, intervaloMenor: 0.06,
      },
    },

    // ---------- Funcionários ----------
    // Contratados uma vez por loja; o salário entra nas despesas.
    funcionarios: {
      caixa:      { nome: 'Caixa ágil', icone: '🧑‍💼', descricao: '+25% de clientes', custo: 800, salarioPorMinuto: 2, maisClientes: 0.25, roupa: '#4f7cac' },
      vendedor:   { nome: 'Vendedora', icone: '🗣️', descricao: 'Clientes gastam +25%', custo: 1200, salarioPorMinuto: 2.5, gastoClientes: 0.25, roupa: '#c8452f' },
      estoquista: { nome: 'Estoquista', icone: '📦', descricao: '+30% de vendas automáticas', custo: 1500, salarioPorMinuto: 3, bonusVendas: 0.30, roupa: '#8a6bbf' },
      // Gerente (ideia do jogador Dã): só trabalha com o jogo fechado; não aparece na cena
      gerente:    { nome: 'Gerente', icone: '👔', descricao: 'Resolve problemas com o jogo fechado', custo: 2000, salarioPorMinuto: 4, libera: 1, foraDaCena: true },
    },
    // Nível e cansaço (Caixa, Vendedora e Estoquista; só na loja atual). Experiência em "minutos de trabalho":
    // cada cliente ou item vale 1/movimento da loja, então sobe no mesmo ritmo em qualquer ramo.
    equipe: {
      quem: ['caixa', 'vendedor', 'estoquista'],
      niveisMin: [15, 45, 120, 240],  // minutos para os níveis 2, 3, 4 e 5
      bonusPorNivel: 0.05,            // cada nível soma isto do bônus base (os três se multiplicam: 0,15 acelerava as lojas em 10%+)
      reporPorNivel: 0.15,            // Estoquista: cada nível repõe 15% mais rápido
      vipVale: 5, foraConta: 0.25,    // VIP conta 5× para a Vendedora; jogo fechado conta 1/4
      energiaMin: 35, frenesiCansa: 2, // de cheio a vazio em 35 min; no Frenesi, 2×
      cansadoAbaixo: 0.25, cansadoRende: 0.5,
      cafe: 0.5, cafeEsperaMin: 10, descansoForaMin: 30,
    },
    // Com o jogo fechado, cada pendência espera esperaMin; negociou = desconto, senão paga cheio. Nunca deixa protestar.
    gerente: { esperaMin: 30, chanceBase: 0.2, chancePorNivel: 0.05, desconto: 0.5, treinoMinutos: [30, 60, 120, 240, 480, 960] },

    // ---------- Ramos de negócio ----------
    // Liberados conforme você vende lojas. Escolha ao abrir cada loja nova.
    // Multiplicadores: clientes, gasto, vip e vendas (automáticas).
    ramos: {
      loja:    { nome: 'Lojinha', icone: '🏪', lojasVendidasParaLiberar: 0, descricao: 'Equilibrada, para começar', clientes: 1, gasto: 1, vip: 1, vendas: 1,
        peca: { id: 'vitrine', nome: 'Vitrine', icone: '🪟', frasePedido: 'Olhando a vitrine…',
          toque: { intervaloSeg: [35, 60], janelaSeg: 10, bonus: { restam: 0, clientesNovos: 1 } },
          poder: { nome: 'Vitrine nova', icone: '✨', duracaoSeg: 60, recargaSeg: 240, clientes: 1.25 } } },
      padaria: { nome: 'Padaria', icone: '🥖', lojasVendidasParaLiberar: 1, descricao: 'Fila cheia, compras baratas', clientes: 1.7, gasto: 0.65, vip: 1, vendas: 1.05,
        peca: { id: 'forno', nome: 'Forno', icone: '🔥', frasePedido: 'Dourou! toque',
          toque: { intervaloSeg: [40, 60], janelaSeg: 12, bonus: { restam: 4, gasto: 1.25 } },
          poder: { nome: 'Pão saindo!', icone: '🥖', duracaoSeg: 60, recargaSeg: 240, clientes: 1.3 } } },
      oficina: { nome: 'Oficina', icone: '🔧', lojasVendidasParaLiberar: 2, descricao: 'Poucos clientes, serviços caros', clientes: 0.45, gasto: 2.6, vip: 0.7, vendas: 1.1,
        peca: { id: 'elevador', nome: 'Elevador de carro', icone: '🚗', frasePedido: 'Carro pronto! toque',
          toque: { intervaloSeg: [60, 90], janelaSeg: 12, bonus: { restam: 1, gasto: 1.5 } },
          poder: { nome: 'Revisão completa', icone: '🔩', duracaoSeg: 60, recargaSeg: 240, gasto: 1.25 } } },
      salao:   { nome: 'Salão de beleza', icone: '💇', lojasVendidasParaLiberar: 3, descricao: 'VIP 2,5x mais comum', clientes: 0.9, gasto: 1, vip: 2.5, vendas: 1,
        // toque raro: um VIP vale 15 a 30 compras
        peca: { id: 'cadeira', nome: 'Cadeira com espelho', icone: '💺', frasePedido: 'Escova pronta! toque',
          toque: { intervaloSeg: [240, 360], janelaSeg: 15, bonus: { restam: 1, vip: true } },
          poder: { nome: 'Dia de noiva', icone: '👰', duracaoSeg: 90, recargaSeg: 300, vip: 1.5 } } },
      // Movimento segue a hora do celular (só com o jogo aberto): fraco de manhã, pico à noite
      pizzaria: { nome: 'Pizzaria', icone: '🍕', lojasVendidasParaLiberar: 4, descricao: 'Pico de clientes à noite (17h–3h)', clientes: 1, gasto: 1.35, vip: 1, vendas: 1.25,
        // faixa com de > ate atravessa a meia-noite
        picoPorHora: [{ de: 17, ate: 3, x: 1.8 }, { de: 3, ate: 6, x: 0.4 }, { de: 6, ate: 11, x: 0.6 }, { de: 11, ate: 17, x: 1 }],
        // vendaDireta: a moto entrega e o dinheiro entra sem cliente na loja
        peca: { id: 'moto', nome: 'Moto de entrega', icone: '🛵', frasePedido: 'Entrega pronta! toque',
          toque: { intervaloSeg: [45, 75], janelaSeg: 12, textoVenda: 'a moto sai para a entrega', bonus: { restam: 0, vendaDireta: 1 } },
          poder: { nome: 'Noite da pizza', icone: '🍕', duracaoSeg: 60, recargaSeg: 240, clientes: 1.3 } } },
      // Tranquila: problemas mais raros, mas o frenesi rende menos
      farmacia: { nome: 'Farmácia', icone: '💊', lojasVendidasParaLiberar: 5, descricao: 'Menos problemas, frenesi mais fraco', clientes: 1.05, gasto: 1.3, vip: 0.6, vendas: 1.4,
        problemasMaisRaros: 0.4, frenesiRende: 0.7,
        peca: { id: 'balcao', nome: 'Balcão de receitas', icone: '📋', frasePedido: 'Receita na mão! toque',
          toque: { intervaloSeg: [45, 70], janelaSeg: 12, bonus: { restam: 3, gasto: 1.25 } },
          poder: { nome: 'Plantão 24h', icone: '🏥', duracaoSeg: 60, recargaSeg: 240, clientes: 1.3 } } },
      // prateleira: multiplica a capacidade da prateleira
      mercadinho: { nome: 'Mercadinho', icone: '🛒', lojasVendidasParaLiberar: 1, descricao: 'Muito movimento, prateleira grande', clientes: 1.3, gasto: 0.85, vip: 1, vendas: 1.05,
        prateleira: 2, itensPorCliente: 2,
        peca: { id: 'ilha', nome: 'Ilha de ofertas', icone: '🧺', frasePedido: 'Ilha vazia! toque',
          toque: { intervaloSeg: [90, 130], janelaSeg: 15, bonus: { restam: 2, itens: 2 } },
          poder: { nome: 'Ofertão', icone: '🏷️', duracaoSeg: 60, recargaSeg: 600, itens: 2 } } },
      roupas: { nome: 'Loja de roupas', icone: '👗', lojasVendidasParaLiberar: 6, descricao: 'Datas especiais lotam a loja', clientes: 0.9, gasto: 1.1, vip: 1, vendas: 1.3,
        peca: { id: 'provador', nome: 'Provador', icone: '🪞', frasePedido: 'Ficou lindo? toque',
          toque: { intervaloSeg: [40, 70], janelaSeg: 10, bonus: { restam: 1, gasto: 1.6 } },
          poder: { nome: 'Liquidação', icone: '🏷️', duracaoSeg: 90, recargaSeg: 300, clientes: 1.4 } } },
      // Atualização 3b
      sorveteria: { nome: 'Sorveteria', icone: '🍦', lojasVendidasParaLiberar: 2, descricao: 'Muito movimento à tarde (12h–17h)', clientes: 1.6, gasto: 0.6, vip: 1, vendas: 1.1,
        picoPorHora: [{ de: 12, ate: 17, x: 1.6 }, { de: 17, ate: 21, x: 1 }, { de: 21, ate: 8, x: 0.5 }, { de: 8, ate: 12, x: 0.8 }],
        chuvaClientes: 0.3, // na Chuva, ninguém quer sorvete: perde mais que os outros ramos
        peca: { id: 'sabores', nome: 'Balcão de sabores', icone: '🍨', frasePedido: 'Cobertura extra! toque',
          toque: { intervaloSeg: [40, 60], janelaSeg: 12, bonus: { restam: 3, gasto: 1.3 } },
          poder: { nome: 'Dia de calor', icone: '☀️', duracaoSeg: 60, recargaSeg: 240, clientes: 1.35 } } },
      petshop: { nome: 'Pet shop', icone: '🐾', lojasVendidasParaLiberar: 3, descricao: 'Banho e tosa: poucos clientes, caros', clientes: 0.5, gasto: 2.3, vip: 0.8, vendas: 1.3,
        peca: { id: 'banheira', nome: 'Banheira de banho e tosa', icone: '🛁', frasePedido: 'Banho pronto! toque',
          toque: { intervaloSeg: [50, 80], janelaSeg: 12, textoVenda: 'o dono busca o pet de banho tomado', bonus: { restam: 0, vendaDireta: 1 } },
          poder: { nome: 'Feira de adoção', icone: '🐶', duracaoSeg: 60, recargaSeg: 240, clientes: 1.25 } } },
      cafeteria: { nome: 'Cafeteria', icone: '☕', lojasVendidasParaLiberar: 4, descricao: 'Lota de manhã (6h–11h); a Chuva traz clientes', clientes: 1.5, gasto: 0.95, vip: 1, vendas: 1.4,
        picoPorHora: [{ de: 6, ate: 11, x: 1.7 }, { de: 11, ate: 18, x: 1 }, { de: 18, ate: 6, x: 0.6 }],
        chuvaClientes: 1.2, // café quente: na Chuva entra mais gente
        peca: { id: 'espresso', nome: 'Máquina de espresso', icone: '☕', frasePedido: 'Espresso pronto! toque',
          toque: { intervaloSeg: [40, 65], janelaSeg: 10, bonus: { restam: 0, clientesNovos: 2 } },
          poder: { nome: 'Hora do cafezinho', icone: '🥐', duracaoSeg: 60, recargaSeg: 240, clientes: 1.3 } } },
      games: { nome: 'Loja de games', icone: '🎮', lojasVendidasParaLiberar: 7, descricao: 'Colecionadores: poucos clientes, muito VIP', clientes: 0.6, gasto: 1.4, vip: 2, vendas: 1.2,
        peca: { id: 'fliperama', nome: 'Fliperama', icone: '🕹️', frasePedido: 'Recorde! toque',
          toque: { intervaloSeg: [45, 70], janelaSeg: 10, bonus: { restam: 1, gasto: 1.8 } },
          poder: { nome: 'Noite de lançamento', icone: '🌙', duracaoSeg: 90, recargaSeg: 360, clientes: 1.4 } } },
      // Atualização 5b: um por venda, da 8ª à 12ª
      // mensalidades: essa fração das vendas automáticas não cai com as pendências (o aluno paga de qualquer jeito)
      academia: { nome: 'Academia', icone: '🏋️', lojasVendidasParaLiberar: 8, descricao: 'Mensalidades: pendência pesa menos; picos 6h–9h e 18h–21h', clientes: 0.75, gasto: 1.5, vip: 1, vendas: 1.3,
        mensalidades: 0.5,
        picoPorHora: [{ de: 6, ate: 9, x: 1.8 }, { de: 9, ate: 18, x: 0.9 }, { de: 18, ate: 21, x: 1.8 }, { de: 21, ate: 6, x: 0.5 }],
        peca: { id: 'esteira', nome: 'Esteira', icone: '🏃', frasePedido: 'Treino pesado! toque',
          toque: { intervaloSeg: [45, 70], janelaSeg: 10, bonus: { restam: 3, gasto: 1.5 } },
          poder: { nome: 'Aula aberta', icone: '📣', duracaoSeg: 90, recargaSeg: 300, clientes: 1.4 } } },
      floricultura: { nome: 'Floricultura', icone: '🌸', lojasVendidasParaLiberar: 9, descricao: 'Datas das flores lotam a loja', clientes: 1.1, gasto: 1.45, vip: 1, vendas: 1.35,
        peca: { id: 'buque', nome: 'Mesa de buquês', icone: '💐', frasePedido: 'Buquê pronto! toque',
          toque: { intervaloSeg: [45, 75], janelaSeg: 12, textoVenda: 'o buquê sai para entrega', bonus: { restam: 0, vendaDireta: 2 } },
          poder: { nome: 'Semana das flores', icone: '🌷', duracaoSeg: 90, recargaSeg: 300, clientes: 1.35 } } },
      japones: { nome: 'Restaurante japonês', icone: '🍣', lojasVendidasParaLiberar: 10, descricao: 'Gasto alto; lota no almoço (11h–14h) e no jantar (19h–23h)', clientes: 0.85, gasto: 1.75, vip: 1.2, vendas: 1.4,
        picoPorHora: [{ de: 11, ate: 14, x: 1.7 }, { de: 14, ate: 19, x: 0.8 }, { de: 19, ate: 23, x: 1.8 }, { de: 23, ate: 11, x: 0.5 }],
        peca: { id: 'sushi', nome: 'Esteira de sushi', icone: '🍣', frasePedido: 'Rodízio! toque',
          toque: { intervaloSeg: [45, 70], janelaSeg: 10, bonus: { restam: 2, gasto: 2 } },
          poder: { nome: 'Festival de temaki', icone: '🥢', duracaoSeg: 90, recargaSeg: 360, clientes: 1.4 } } },
      // horasForaExtra: rende mais horas com o jogo fechado (as diárias correm de noite)
      pousada: { nome: 'Pousada', icone: '🏨', lojasVendidasParaLiberar: 11, descricao: 'Poucos hóspedes, diárias caras; +2 h com o jogo fechado', clientes: 0.4, gasto: 2.7, vip: 1, vendas: 1.5,
        horasForaExtra: 2,
        peca: { id: 'recepcao', nome: 'Recepção', icone: '🛎️', frasePedido: 'Check-in! toque',
          toque: { intervaloSeg: [50, 80], janelaSeg: 12, bonus: { restam: 1, vip: true, clientesNovos: 1 } },
          poder: { nome: 'Alta temporada', icone: '🏖️', duracaoSeg: 90, recargaSeg: 360, clientes: 1.5 } } },
      // despesas: multiplica a despesa fixa (aluguel de shopping)
      shopping: { nome: 'Shopping', icone: '🏬', lojasVendidasParaLiberar: 12, descricao: 'O maior movimento, mas o aluguel é caro', clientes: 1.6, gasto: 1.5, vip: 1.2, vendas: 1.6,
        despesas: 1.8,
        peca: { id: 'telao', nome: 'Telão de anúncio', icone: '📺', frasePedido: 'Anúncio no telão! toque',
          toque: { intervaloSeg: [45, 70], janelaSeg: 10, bonus: { restam: 0, clientesNovos: 3 } },
          poder: { nome: 'Liquidação do shopping', icone: '🏷️', duracaoSeg: 90, recargaSeg: 360, clientes: 1.5 } } },
      // 🍺 Bar (6.2): boteco que lota de noite e no fim de semana. porDiaDaSemana: getDay() (0 = domingo) → multiplicador
      bar: { nome: 'Bar', icone: '🍺', lojasVendidasParaLiberar: 13, descricao: 'Lota de noite e no fim de semana', clientes: 1.5, gasto: 1.6, vip: 1.1, vendas: 1.7,
        despesas: 1.5,
        picoPorHora: [{ de: 18, ate: 2, x: 1.9 }, { de: 2, ate: 6, x: 0.5 }, { de: 6, ate: 12, x: 0.4 }, { de: 12, ate: 18, x: 1 }],
        porDiaDaSemana: { 5: 1.3, 6: 1.3, 0: 0.8, 1: 0.8 },
        peca: { id: 'chopeira', nome: 'Chopeira', icone: '🍺', frasePedido: 'Chope gelado! toque',
          toque: { intervaloSeg: [60, 90], janelaSeg: 12, bonus: { restam: 3, itens: 2 } },
          poder: { nome: 'Happy hour', icone: '🍻', duracaoSeg: 90, recargaSeg: 360, clientes: 1.5 } } },
    },

    // ---------- Prateleira (só com o jogo aberto) ----------
    // Cada cliente pega 1 item; quase vazia alguns desistem; vazia ninguém compra.
    // Fora do jogo ela conta como cheia.
    prateleira: {
      capacidade: 10, porNivelEstoque: 2,
      baixa: 3, chanceDesistirBaixa: 0.25,  // de 1 a "baixa" itens: chance de o cliente desistir
      estoquistaApartirDe: 0.5,             // estoquista começa a repor com metade da capacidade
      estoquistaSegPorItem: 1.2,
      donoApartirDe: 4,                     // sem estoquista o dono só repõe quando está quase vazia
      donoSegPorItem: 2.2,
    },

    // ---------- Meta de cada loja ----------
    // Faturar o valor da meta libera "Vender a loja": você ganha estrelas
    // (gastas na árvore de talentos) e abre uma loja nova, com meta maior.
    // ---------- Tamanho do ponto (Atualização Equilíbrio) ----------
    // Cada loja vendida abre num ponto maior: vendas, gasto dos clientes e custos crescem juntos.
    // Fator da venda nº i = crescimento[i]; depois da lista, "depois" (igual à meta: o tempo por loja para de subir).
    ponto: { crescimento: [1.02, 1.05, 1.1, 1.15], depois: 1.68 }, // calibrado no simulador: ~1 dia por loja
    // ---------- Rede de lojas: cada loja vendida vira filial e paga esta fração das vendas dela ----------
    rede: { fracao: 0.10 },
    // ---------- Despesa que acompanha a loja: aluguel cresce com o ponto; imposto da 3ª loja em diante ----------
    despesa: { impostoAPartirDeWins: 2, imposto: 0.35, aluguelExpoente: 1 },

    metas: {
      faturamentoInicial: 25000,    // meta da 1ª loja vendida
      crescimento: 1.7,             // cada loja vendida multiplica a próxima meta (era 2,4: muro na 3ª loja)
      estrelasPorVenda: 2,
      // Ritmo (17/12): cada loja demora um pouco mais que a anterior. Alvo do jogador comum:
      // 1 + porLoja × lojas vendidas dias, até maxDias. A meta cresce por (alvo)^expoente
      // (o expoente compensa a renda que sobe durante a loja; calibrado no simulador).
      ritmo: { porLoja: 0.2, maxDias: 3, expoente: 2.3 },
      // save de antes da árvore: cada estrela antiga (+20% de vendas e gasto) vira 4,
      // o bastante para comprar talentos que valham o mesmo (ex.: Vitrine 4 + Simpatia 4 com 2 antigas)
      estrelasPorEstrelaAntiga: 4,
    },

    // ---------- Nome da loja ----------
    nomeLoja: { maximoLetras: 24 },

    // ---------- Pets da loja (Atualização 3a) ----------
    // Só visuais, exceto o Faísca (exclusivo do alfa). Nome renomeável com dado.
    pets: {
      maximoLetras: 16,
      tipos: {
        gato:     { nome: 'Gato',     icone: '🐱' },
        cachorro: { nome: 'Cachorro', icone: '🐶' },
        papagaio: { nome: 'Papagaio', icone: '🦜' },
        coelho:   { nome: 'Coelho',   icone: '🐰' },
        aquario:  { nome: 'Aquário',  icone: '🐠' },
        faisca:   { nome: 'Faísca',   icone: '🐉', alfa: true },
        // Especiais (Atualização 4a): ganhos com o ouro de uma série; o bônus vale só com o pet na loja
        raposa:     { nome: 'Raposa de fogo',   icone: '🦊', especial: true, serie: 'lojas',     efeito: 'Frenesi dura +3 s', frenesiSegExtra: 3 },
        astronauta: { nome: 'Gato astronauta',  icone: '🧑‍🚀', especial: true, serie: 'ramos',     efeito: '+1 h de vendas com o jogo fechado', horasForaExtra: 1 },
        coruja:     { nome: 'Coruja sábia',     icone: '🦉', especial: true, serie: 'problemas', efeito: 'Problemas 5% mais leves', danoMenor: 0.05 },
        tartaruga:  { nome: 'Tartaruga dourada', icone: '🐢', especial: true, serie: 'sequencia', efeito: 'Presente diário +50%', presenteExtra: 0.5 },
      },
      nomes: {
        raposa:     ['Brasa', 'Chama', 'Fagulha', 'Ruiva', 'Lava', 'Pimenta', 'Fogaréu', 'Tocha', 'Labareda', 'Sol', 'Cometa', 'Rubi', 'Faroeste', 'Canela'],
        astronauta: ['Apolo', 'Gagarin', 'Cosmo', 'Órbita', 'Lua', 'Nebulosa', 'Plutão', 'Estrela', 'Foguete', 'Galáxia', 'Saturno', 'Vega', 'Astro', 'Meteoro'],
        coruja:     ['Sábia', 'Minerva', 'Professora', 'Olhuda', 'Noturna', 'Atena', 'Pena', 'Sofia', 'Doutora', 'Lupa', 'Coruca', 'Biblioteca', 'Juju', 'Hoot'],
        tartaruga:  ['Dourada', 'Lentinha', 'Tartaruguinha', 'Casco', 'Moeda', 'Vovó', 'Sossego', 'Paciência', 'Ouro', 'Calma', 'Tetê', 'Jabuti', 'Sorte', 'Devagar'],
        gato:     ['Mingau', 'Frajola', 'Bichano', 'Pipoca', 'Nina', 'Tom', 'Luna', 'Salem', 'Paçoca', 'Fumaça', 'Mel', 'Garfield', 'Chiquinha', 'Pantera'],
        cachorro: ['Bolinha', 'Thor', 'Pudim', 'Caramelo', 'Rex', 'Pandora', 'Bidu', 'Pipoca', 'Toby', 'Mel', 'Paçoca', 'Fred', 'Belinha', 'Scooby'],
        papagaio: ['Louro', 'Zé', 'Chico', 'Loro José', 'Piu', 'Kiwi', 'Pepe', 'Lola', 'Tagarela', 'Verdinho', 'Juca', 'Blu', 'Penélope', 'Paco'],
        coelho:   ['Tambor', 'Algodão', 'Floquinho', 'Pompom', 'Cenoura', 'Biscoito', 'Neve', 'Pantufa', 'Fofinho', 'Orelha', 'Jujuba', 'Bolota', 'Pipoca', 'Nuvem'],
        aquario:  ['Nemo', 'Bolha', 'Dory', 'Doirado', 'Peixinho', 'Escama', 'Marola', 'Coral', 'Bubu', 'Aquarela', 'Splash', 'Neon', 'Lagoa', 'Barbatana'],
        faisca:   ['Faísca', 'Brasa', 'Cometa', 'Safira', 'Trovão', 'Azulão', 'Chama', 'Relâmpago', 'Cristal', 'Fogaréu', 'Estrela', 'Ventania', 'Turquesa', 'Fagulha'],
      },
      apelidos: ['Jr.', 'da Loja', 'do Balcão', 'Primeiro', 'Segundo', 'o Grande', 'Fofo'],
    },
    // Quem é do alfa: até esta data local ('AAAA-MM-DD'), todo save que abrir é marcado. null = sem data ainda.
    alfa: { ate: '2026-12-13' }, // o alfa termina no domingo 13/12

    // ---------- Save na nuvem (Supabase). url e chave "anon" são públicas; vazias = sem nuvem ----------
    nuvem: { url: 'https://vqsmyijixehufqkppohr.supabase.co', chave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxc215aWppeGVodWZxa3Bwb2hyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NTU0MDMsImV4cCI6MjExMzEzMTQwM30.CIE-IP5EFZvoVq617R_V0A1_7ViizS0aob7QJzJWG6M', intervaloMin: 2, jogoNovoAte: 5000 },
    // 🤝 Jogar com amigos (7.0): presente = minutos de vendas de quem recebe; no máximo N contam por dia; lista atualiza a cada X min
    amigos: { presenteMin: 10, presentesPorDia: 5, atualizaMin: 2 },
    // Faísca (pet do alfa): brilha de tempos em tempos; o toque traz um cliente dourado (VIP que paga douradoMinutos de vendas).
    // Guardião: espanta o 1º problema de cada dia.
    // voltaSeg: 1º pedido depois de ficar fora (ver voltaRapidaMin em eventos)
    faisca: { intervaloSeg: [180, 300], voltaSeg: [30, 60], janelaSeg: 45, douradoMinutos: 6 },

    // ---------- Nomes sorteados no dado (por ramo) ----------
    // "tipo + estilo" (Salão Charme), "tipo + dono" (Salão da Cida) ou um nome pronto
    nomes: {
      donos: ['da Cida', 'do Zé', 'da Vó', 'do Bairro', 'da Esquina', 'do Tião', 'da Lurdes', 'do Jorge', 'da Praça', 'do Centro', 'da Bia', 'do Rafa'],
      porRamo: {
        loja: { tipos: ['Mercadinho', 'Empório', 'Bazar', 'Armazém', 'Lojinha', 'Comercial'],
          estilos: ['Boa Vista', 'Sol Nascente', 'Primavera', 'Esperança', 'Bom Preço', 'Estrela', 'Ponto Certo', 'Vitória', 'Progresso', 'Arco-Íris'],
          especiais: ['Cantinho da Esquina', 'Vende Tudo', 'Casa da Vó', 'Tem de Tudo', 'Achados & Cia', 'Loja da Praça'] },
        padaria: { tipos: ['Padaria', 'Panificadora', 'Confeitaria', 'Doceria'],
          estilos: ['Pão Dourado', 'Trigo de Ouro', 'Forno Quente', 'Doce Manhã', 'Bom Dia', 'Fornalha', 'Pão Quentinho', 'Sabor da Terra', 'Massa Fina', 'Primavera'],
          especiais: ['Pão Nosso', 'Sonho de Padaria', 'Café com Pão', 'Pão & Prosa', 'Quentinho Sempre', 'Fornada Feliz'] },
        oficina: { tipos: ['Oficina', 'Auto Center', 'Mecânica', 'Auto Peças'],
          estilos: ['Chave de Ouro', 'Motor Forte', 'Pé na Estrada', 'Turbo', 'Rota Certa', 'Roda Viva', 'Pit Stop', 'Pistão', 'Engrenagem', 'Arranque'],
          especiais: ['Graxa & Cia', 'Conserta Tudo', 'Box do Bairro', 'Parafuso Solto', 'Garagem 77', 'Freio de Mão'] },
        salao: { tipos: ['Salão', 'Studio', 'Espaço', 'Ateliê'],
          estilos: ['Bela Vista', 'Charme', 'Glamour', 'Estilo', 'Divas', 'Beleza Pura', 'Tesoura de Ouro', 'Cachos', 'Bem-Me-Quer', 'Brilho'],
          especiais: ['Corte & Cia', 'Cabelo & Arte', 'Unha & Tal', 'Escova Mágica', 'Navalha de Ouro', 'Tô Bonita'] },
        pizzaria: { tipos: ['Pizzaria', 'Cantina', 'Trattoria', 'Pizza'],
          estilos: ['Bella Napoli', 'Forno a Lenha', 'Mamma Mia', 'Bom Sabor', 'Toscana', 'Dom Giuseppe', 'Brasa Viva', 'Calabresa', 'Fatia de Ouro', 'Massa Nobre'],
          especiais: ['Pizza na Brasa', 'Borda Recheada', 'Fatia & Cia', 'Pizza Express', 'Disk Pizza', 'Forninho Feliz'] },
        farmacia: { tipos: ['Farmácia', 'Drogaria', 'Farma', 'Botica'],
          estilos: ['Saúde', 'Bem-Estar', 'Vida', 'Popular', 'São João', 'Santa Luzia', 'Cuidar', 'Nova Esperança', 'Pague Pouco', 'do Povo'],
          especiais: ['Remédio Certo', 'Saúde em Dia', 'Farmácia 24h', 'Cuidado & Cia', 'Bem Cuidar', 'Drogaria Vida Boa'] },
        mercadinho: { tipos: ['Mercadinho', 'Mercearia', 'Minimercado', 'Supermercado'],
          estilos: ['Bom Preço', 'Econômico', 'da Família', 'Cesta Cheia', 'Compre Bem', 'Real', 'União', 'Sacolão', 'Vizinhança', 'Pague Menos'],
          especiais: ['Carrinho Cheio', 'Tudo Fresquinho', 'Despensa da Vila', 'Mercado do Bairro', 'Preço Bom & Cia', 'Leva Tudo'] },
        roupas: { tipos: ['Boutique', 'Moda', 'Ateliê', 'Brechó'],
          estilos: ['Charme', 'Estilo Livre', 'Bella', 'Fashion', 'Elegância', 'Look Novo', 'Passarela', 'Tendência', 'Vitrine', 'Glamour'],
          especiais: ['Veste Bem', 'Arara da Moda', 'Look do Dia', 'Provador Mágico', 'Linha & Agulha', 'Closet da Vila'] },
        sorveteria: { tipos: ['Sorveteria', 'Gelateria', 'Sorvetes', 'Açaí'],
          estilos: ['Polo Norte', 'Geladinho', 'Casquinha', 'Iglu', 'Picolé', 'Brisa', 'Frutas do Sol', 'Neve', 'Chantilly', 'Cremosinho'],
          especiais: ['Gelato & Cia', 'Bola Dupla', 'Derrete na Boca', 'Picolé de Ouro', 'Casquinha Feliz', 'Frio na Barriga'] },
        petshop: { tipos: ['Pet Shop', 'Pet', 'Banho e Tosa', 'Mundo Pet'],
          estilos: ['Patinhas', 'Au-Au', 'Focinho', 'Bigodes', 'Rabo Feliz', 'Amigo Fiel', 'Lambeijo', 'Pelúcia', 'Late-Late', 'Miau'],
          especiais: ['Cão & Gato', 'Patinha Limpa', 'Bicho Cheiroso', 'Late Mais', 'Toca do Pet', 'Osso Dourado'] },
        cafeteria: { tipos: ['Café', 'Cafeteria', 'Coffee', 'Empório'],
          estilos: ['Grão Dourado', 'Bom Dia', 'Xícara Cheia', 'Espresso', 'Cantinho', 'Aroma', 'Torra Fina', 'Pão de Queijo', 'Cappuccino', 'Manhã'],
          especiais: ['Café com Prosa', 'Grão & Cia', 'Xícara Feliz', 'Cafezinho da Esquina', 'Coado na Hora', 'Bule de Ouro'] },
        games: { tipos: ['Games', 'Game Store', 'Gamer Shop', 'Mundo Gamer'],
          estilos: ['Pixel', 'Fase Bônus', 'Continue', 'Joystick', 'Arcade', 'Level Up', 'Combo', 'Cartucho', 'Turbo', 'Chefão'],
          especiais: ['Game Over', 'Fliperama Feliz', 'Vida Extra', 'Aperta Start', 'Castelo dos Games', 'Ficha Dourada'] },
        academia: { tipos: ['Academia', 'Studio', 'Fitness', 'Box'],
          estilos: ['Força Total', 'Corpo em Forma', 'Ferro', 'Energia', 'Supino', 'Bombado', 'Pulso', 'Atleta', 'Músculo', 'Movimento'],
          especiais: ['Saúde de Ferro', 'Puxa Ferro', 'Treino Sem Desculpa', 'Shape da Vila', 'Treino Pago', 'Suor & Cia'] },
        floricultura: { tipos: ['Floricultura', 'Flores', 'Jardim', 'Ateliê'],
          estilos: ['Primavera', 'Rosa Bela', 'Girassol', 'Orquídea', 'Margarida', 'Jasmim', 'Lírio', 'Flor de Lis', 'Violeta', 'Begônia'],
          especiais: ['Buquê da Vila', 'Pétala & Cia', 'Bem-Me-Quer', 'Flor do Dia', 'Cheiro de Rosa', 'Jardim Secreto'] },
        japones: { tipos: ['Restaurante', 'Temakeria', 'Sushi', 'Izakaya'],
          estilos: ['Sakura', 'Nippon', 'Hashi', 'Samurai', 'Tokyo', 'Koi', 'Fuji', 'Oishii', 'Wasabi', 'Shoyu'],
          especiais: ['Sushi da Esquina', 'Temaki & Cia', 'Rodízio Feliz', 'Peixe Cru', 'Hashi de Ouro', 'Arigatô'] },
        pousada: { tipos: ['Pousada', 'Hotel', 'Hostel', 'Chalé'],
          estilos: ['Recanto', 'Brisa do Mar', 'Pôr do Sol', 'Mirante', 'Serra Azul', 'Vila Bela', 'Sossego', 'Encanto', 'Lua Cheia', 'Beira-Mar'],
          especiais: ['Dorme Bem', 'Casa da Praia', 'Rede & Café', 'Cantinho do Sossego', 'Hospeda Bem', 'Chave de Ouro'] },
        shopping: { tipos: ['Shopping', 'Mall', 'Center', 'Galeria'],
          estilos: ['Central', 'Plaza', 'Vila Nova', 'Boulevard', 'Grande Praça', 'Bairro Novo', 'Estação', 'Avenida', 'Jardins', 'Metrópole'],
          especiais: ['Tudo num Lugar Só', 'Shopping da Gente', 'Praça de Alimentação', 'Escada Rolante', 'Vitrine Gigante', 'Corredor das Lojas'] },
        bar: { tipos: ['Bar', 'Boteco', 'Botequim', 'Choperia', 'Bar e Lanches'],
          estilos: ['do Zé', 'do Português', 'da Esquina', 'do Seu Jorge', 'Ponto Certo', 'Copo Sujo', 'Pé-Sujo', 'Gelada', 'Sinuca', 'da Vila', 'do Bigode', 'Saideira'],
          especiais: ['Bar do Alemão', 'Cantinho do Chopp', 'Boteco da Vila', 'Esquina do Samba', 'Fiado Só Amanhã', 'Bar da Saideira'] },
      },
    },

    // ---------- Árvore de talentos (comprada com estrelas, vale para sempre) ----------
    // custo = estrelas por nível · requer = { talento: nível mínimo }
    // Os bônus somam por nível. Dá para refazer a árvore de graça quando quiser.
    talentos: {
      vendas: {
        nome: 'Vendas', icone: '🛍️',
        itens: {
          vitrine:   { nome: 'Vitrine caprichada', icone: '🪟', efeito: '+6% de vendas', custo: 1, max: 5, bonusVendas: 0.06 },
          simpatia:  { nome: 'Simpatia', icone: '😊', efeito: 'Clientes gastam +10%', custo: 1, max: 5, gastoExtra: 0.10, requer: { vitrine: 1 } },
          fama:      { nome: 'Fama no bairro', icone: '👑', efeito: '+1% de chance de VIP', custo: 2, max: 3, vipExtra: 0.01, requer: { simpatia: 2 } },
          bocaABoca: { nome: 'Boca a boca', icone: '🗣️', efeito: '+10% de clientes', custo: 2, max: 3, clientesExtra: 0.10, requer: { fama: 1 } },
        },
      },
      gestao: {
        nome: 'Gestão', icone: '📊',
        itens: {
          capital:      { nome: 'Capital de giro', icone: '💰', efeito: '+R$ 500 no caixa de cada loja', custo: 1, max: 5, caixaExtra: 500 },
          economia:     { nome: 'Pão-duro', icone: '🐷', efeito: '-5% de despesas', custo: 1, max: 4, reducaoDespesas: 0.05, requer: { capital: 1 } },
          estoqueCheio: { nome: 'Começo forte', icone: '📦', efeito: '+1 nível de Estoque grátis em cada loja', custo: 2, max: 3, estoqueInicial: 1, requer: { capital: 2 } },
          jogoDeCintura:{ nome: 'Jogo de cintura', icone: '🧘', efeito: 'Problemas aparecem 15% menos', custo: 2, max: 2, problemasMaisRaros: 0.15, requer: { economia: 2 } },
        },
      },
      habilidade: {
        nome: 'Habilidade', icone: '⚡',
        itens: {
          turbo:  { nome: 'Turbo', icone: '🔥', efeito: 'Frenesi dura +5s', custo: 1, max: 4, frenesiSegExtra: 5 },
          folego: { nome: 'Fôlego', icone: '⏱️', efeito: 'Frenesi recarrega 8% mais rápido', custo: 1, max: 4, frenesiRecargaMenor: 0.08, requer: { turbo: 1 } },
          labia:  { nome: 'Lábia', icone: '🤝', efeito: '+5% de desconto nos minigames', custo: 2, max: 3, descontoExtra: 0.05, requer: { folego: 1 } },
          planoB: { nome: 'Plano B', icone: '🛟', efeito: '+1 tentativa na crise', custo: 3, max: 1, acoesCriseExtra: 1, requer: { labia: 1 } },
        },
      },
      equipe: {
        nome: 'Equipe', icone: '👥',
        itens: {
          contratoBarato:    { nome: 'Bom de contrato', icone: '📝', efeito: 'Contratações 8% mais baratas', custo: 1, max: 3, contratoMenor: 0.08 },
          acordo:            { nome: 'Acordo coletivo', icone: '🤝', efeito: 'Salários 6% menores', custo: 2, max: 3, salarioMenor: 0.06, requer: { contratoBarato: 1 } },
          estoquistaLigeiro: { nome: 'Estoquista ligeiro', icone: '🏃', efeito: 'Estoquista repõe 20% mais rápido', custo: 2, max: 2, reposicaoRapida: 0.20, requer: { acordo: 1 } },
          caixaExpresso:     { nome: 'Caixa expresso', icone: '💨', efeito: 'Caixa ágil traz +20% do efeito dele', custo: 3, max: 2, caixaRapido: 0.20, requer: { estoquistaLigeiro: 1 } },
        },
      },
      oficio: {
        nome: 'Ofício', icone: '🛠️',
        itens: {
          freguesEncomenda: { nome: 'Freguês de encomenda', icone: '📋', efeito: 'Encomendas pagam +10%', custo: 1, max: 3, encomendaExtra: 0.10 },
          maosDeFada:       { nome: 'Mãos de fada', icone: '✨', efeito: 'Toque da peça rende +10%', custo: 2, max: 3, toqueMaior: 0.10, requer: { freguesEncomenda: 1 } },
          poderCarregado:   { nome: 'Poder carregado', icone: '🔋', efeito: 'Poder da peça recarrega 8% mais rápido', custo: 2, max: 2, poderRecargaMenor: 0.08, requer: { maosDeFada: 1 } },
          peDeMeia:         { nome: 'Pé de meia', icone: '🧦', efeito: '+5% das vendas pagam a dívida', custo: 2, max: 2, dividaMaisRapida: 0.05, requer: { poderCarregado: 1 } },
        },
      },
    },
    // Maestria: abre com todos os talentos no máximo; sem limite. Nível n custa n estrelas.
    maestria: { nome: 'Maestria', icone: '♾️', efeito: '+1% de vendas por nível', bonusVendas: 0.01 },

    // ---------- Encomendas (só com o jogo aberto) ----------
    // Um cliente pede uma quantidade de compras num prazo. Aceite e atenda a
    // tempo para ganhar a recompensa. Recusar ou perder o prazo não custa nada.
    // ---------- Primeiros passos (7.8) ----------
    // Metas curtas de quem nunca jogou, só na 1ª loja de um jogo novo. O prêmio entra no caixa e não conta para a meta da loja.
    primeirosPassos: [
      { stat: 'melhorias', meta: 1, premio: 100, texto: 'Compre sua 1ª evolução', dica: 'Toque no botão verde aqui em cima.' },
      { stat: 'customers', meta: 8, premio: 200, texto: 'Atenda 8 clientes', dica: 'Eles entram sozinhos. Evoluir a loja traz mais gente.' },
      { stat: 'frenzies', meta: 1, premio: 250, texto: 'Use o Frenesi ⚡', dica: 'O botão laranja lota a loja por alguns segundos.' },
      { stat: 'customers', meta: 18, premio: 250, texto: 'Atenda 18 clientes', dica: 'O Frenesi recarrega: use de novo quando puder.' },
      { stat: 'problemsResolved', meta: 1, premio: 300, texto: 'Resolva o 1º problema', dica: 'Negocie para pagar menos.', espera: 'Ele chega daqui a pouco. Enquanto isso, junte dinheiro.' },
      { stat: 'customers', meta: 45, premio: 350, texto: 'Atenda 45 clientes', dica: 'Evolua a Divulgação para vir mais gente.' },
      { stat: 'melhorias', meta: 9, premio: 500, texto: 'Tenha 9 evoluções', dica: 'A lista completa fica em ⬆️ Crescer.' },
    ],
    // 1ª loja de um jogo novo: minutos até o 1º problema e a 1ª encomenda, e quanto do caixa o 1º problema pode custar
    novato: { primeiroProblemaEm: 4, primeiraEncomendaEm: 7, problemaFracaoCaixa: 0.3, problemaMinimo: 40 },

    encomendas: {
      primeiraEm: 2,                // minutos depois de abrir a loja
      intervaloMinimo: 6,           // minutos entre encomendas
      intervaloMaximo: 12,
      ofertaSeg: 45,                // tempo para aceitar
      prazoSeg: 150,                // tempo para entregar depois de aceitar
      fatorMeta: 1.0,               // pede 100% dos clientes que devem chegar no prazo (eventos que tiram clientes descontam)
      metaMinima: 4,
      vipVale: 3,                   // cliente VIP conta como 3 compras
      minutosDeVenda: 25,           // recompensa
      clientes: ['Dona Cida', 'Seu Jorge', 'Bia', 'Tio Zé', 'Marina', 'Rafa', 'Dona Lurdes', 'Kaique'],
      itens: { loja: 'pedidos', padaria: 'pães', oficina: 'consertos', salao: 'atendimentos', pizzaria: 'pizzas', farmacia: 'receitas', mercadinho: 'caixas de compras', roupas: 'looks', sorveteria: 'casquinhas', petshop: 'banhos', cafeteria: 'cafés', games: 'jogos', academia: 'matrículas', floricultura: 'buquês', japones: 'combinados', pousada: 'reservas', shopping: 'sacolas', bar: 'rodadas' },
    },

    // ---------- Missões do dia ----------
    // 3 por dia. "minutosDeVenda" = recompensa em minutos de vendas atuais.
    missoes: {
      porDia: 3,                    // missões por rodada
      renovaHoras: 8,               // rodada nova a cada 8 h (até 3 por dia)
      tipos: {
        clientes:   { texto: 'Atenda {n} clientes',          stat: 'customers',        meta: 40, minutosDeVenda: 15 },
        vip:        { texto: 'Atenda {n} cliente VIP',       stat: 'vips',             meta: 1,  minutosDeVenda: 18 },
        frenesi:    { texto: 'Use o frenesi {n} vezes',      stat: 'frenzies',         meta: 2,  minutosDeVenda: 15 },
        problemas:  { texto: 'Resolva {n} problemas',        stat: 'problemsResolved', meta: 3,  minutosDeVenda: 15 },
        negociar:   { texto: 'Jogue {n} minigames de problema', stat: 'negotiations',  meta: 2,  minutosDeVenda: 15 },
        melhorias:  { texto: 'Compre {n} evoluções',         stat: 'upgradesBought',   meta: 3,  minutosDeVenda: 15 },
        encomendas: { texto: 'Entregue {n} encomenda',     stat: 'orders',           meta: 1,  minutosDeVenda: 18 },
        faturar:    { texto: 'Fature {n}',                   stat: 'totalEarned',      metaEmMinutosDeVenda: 120, minutosDeVenda: 20 },
      },
    },

    // ---------- Missões semanais (Atualização 3a) ----------
    // 3 por semana (renova na segunda-feira). Cada uma paga minutos de vendas; fechar as 3 dá estrelas.
    // 23/12: metas para uns 3 a 5 dias de quem joga todo dia (medido nos saves da nuvem; antes fechava em 2) e prêmio 2,5×.
    // metaPorVitorias: [vitórias, meta], porque cada loja demora mais que a anterior.
    missoesSemana: {
      porSemana: 3,
      estrelas: 2,
      tipos: {
        vender:     { texto: 'Venda {n} lojas', textoUm: 'Venda 1 loja', stat: 'wins', metaPorVitorias: [[0, 3], [4, 2], [8, 1]], minutosDeVenda: 300 },
        encomendas: { texto: 'Entregue {n} encomendas',      stat: 'orders',      meta: 10,   minutosDeVenda: 300 },
        vips:       { texto: 'Atenda {n} clientes VIP',      stat: 'vips',        meta: 250,  minutosDeVenda: 300 },
        poderes:    { texto: 'Use o poder da peça {n} vezes', stat: 'pecaPoderes', meta: 25,   minutosDeVenda: 300 },
        frenesi:    { texto: 'Use o frenesi {n} vezes',      stat: 'frenzies',    meta: 40,   minutosDeVenda: 300 },
        clientes:   { texto: 'Atenda {n} clientes',          stat: 'customers',   meta: 1800, minutosDeVenda: 300 },
      },
    },

    // ---------- Bônus por voltar em dias seguidos ----------
    // Recompensa em minutos de vendas, do 1º ao 7º dia seguido.
    // Do 8º dia em diante a tela mostra uma semana nova (8 a 14...), mas o presente nunca diminui:
    // cada dia seguido soma bonusDiarioPorDia minutos ao último valor da tabela.
    bonusDiario: [10, 15, 20, 30, 40, 60, 90],
    bonusDiarioPorDia: 10,

    // ---------- Eventos aleatórios (só com o jogo aberto) ----------
    eventos: {
      primeiroEm: 3,                // minutos
      intervaloMinimo: 4,           // minutos entre eventos
      intervaloMaximo: 9,
      // 24/12: quem ficou pelo menos voltaRapidaMin fora vê o 1º evento (voltaMin, minutos) e o 1º pedido do Faísca logo ao abrir
      voltaRapidaMin: 30, voltaMin: [1, 2],
      tipos: {
        chuva:         { nome: 'Chuva forte', icone: '🌧️', descricao: 'Metade dos clientes', duracaoSeg: 90, peso: 3, clientes: 0.5 },
        feriado:       { nome: 'Feriado', icone: '🎉', descricao: '+60% de clientes', duracaoSeg: 90, peso: 3, clientes: 1.6 },
        influenciador: { nome: 'Influenciador na loja', icone: '🤳', descricao: 'VIP 5x mais comum', duracaoSeg: 60, peso: 2, vip: 5 },
        entrega:       { nome: 'Entrega chegou', icone: '📦', descricao: 'Toque aqui e arrume o estoque', duracaoSeg: 60, peso: 2, minigame: true },
        fornecedor:    { nome: 'Promoção do fornecedor', icone: '🚚', descricao: 'Evoluções 25% mais baratas', duracaoSeg: 90, peso: 2, descontoMelhorias: 0.25 },
        // Só na Loja de roupas (ramo). Nas datas reais vem mais vezes e mais forte (dataReal).
        dataEspecial:  { nome: 'Data especial', icone: '🛍️', descricao: 'Muito mais clientes', duracaoSeg: 120, peso: 12, clientes: 1.8,
          ramo: 'roupas',
          nomes: ['Dia do Look Novo', 'Semana da Moda', 'Queima de Estoque', 'Festival de Verão', 'Dia da Amiga', 'Desfile na Rua'],
          dataReal: { peso: 2, clientes: 2.5 } },
        lancamento:    { nome: 'Lançamento', icone: '🎮', descricao: 'Jogo novo na praça: fila na porta', duracaoSeg: 120, peso: 12, clientes: 1.8, ramo: 'games' },
        // Atualização 5b. Datas das flores: como a data especial da Loja de roupas, com as datas reais das flores
        datasFlores:   { nome: 'Data das flores', icone: '💐', descricao: 'Todo mundo quer flores', duracaoSeg: 120, peso: 12, clientes: 1.8,
          ramo: 'floricultura', datas: 'flores',
          nomes: ['Dia do Buquê', 'Semana do Amor', 'Festa da Primavera', 'Dia da Vovó', 'Casamento na Praça', 'Dia da Amizade'],
          dataReal: { peso: 2, clientes: 2.5 } },
        // Só no Shopping e só sábado e domingo
        feirao:        { nome: 'Feirão de fim de semana', icone: '🛍️', descricao: 'Shopping lotado', duracaoSeg: 120, peso: 14, clientes: 2, ramo: 'shopping', fimDeSemana: true },
        // Só no Bar e só das 16h às 23h (horas: [de, até), hora local)
        jogoTv:        { nome: 'Jogo do Brasil na TV', icone: '⚽', descricao: 'Bar lotado pro jogo', duracaoSeg: 120, peso: 12, clientes: 2, ramo: 'bar', horas: [16, 23] },
      },
    },

    // ---------- Habilidade: Frenesi de vendas ----------
    // Botão que, por alguns segundos, traz muito mais clientes gastando mais.
    frenesi: {
      nome: 'Frenesi de vendas',
      duracaoSeg: 30,
      recargaSeg: 300,              // tempo para usar de novo (conta depois que acaba)
      multiplicadorClientes: 2.5,
      multiplicadorGasto: 1.3,
    },

    // ---------- Clientes na loja (só com o jogo aberto) ----------
    // Cada cliente atendido paga de verdade, além das vendas automáticas.
    clientes: {
      porMinuto: 6,                 // quantos entram por minuto, sem melhorias
      gastoMinimo: 1.5,             // cada compra é sorteada entre mínimo e máximo
      gastoMaximo: 4,
      chanceVip: 0.04,              // 4% de chance de entrar um cliente VIP
      vipMultiplicadorMin: 15,      // o VIP gasta 15x a 30x uma compra normal
      vipMultiplicadorMax: 30,
    },

    // ---------- Problemas ----------
    problemas: {
      maximoPendentes: 3,
      intervaloMinimo: 25,          // minutos entre problemas (sorteado)
      intervaloMaximo: 50,
      primeiroProblemaEm: 2,        // minutos, no começo de cada empresa
      quedaVendasPorPendente: 0.10, // cada problema pendente corta 10% das vendas
      // "valor" = minutos de vendas atuais (escala com a empresa)
      tipos: {
        boleto: {
          nome: 'Boleto atrasado', punicao: 'Juros', resistencia: 'Juros menores',
          peso: 4, valorEmMinutosDeVenda: 20, juros: 0.40,
        },
        calote: {
          nome: 'Cliente que não paga', punicao: 'Perda de caixa', resistencia: 'Calote menor',
          peso: 3, valorEmMinutosDeVenda: 25,
        },
        fiscal: {
          nome: 'Fiscalização', punicao: 'Multa', resistencia: 'Multa mais leve',
          peso: 2, valorEmMinutosDeVenda: 35,
        },
        // Só no Bar: o freguês pendurou e não volta para pagar. Resolve achando o nome no caderninho.
        fiado: {
          nome: 'Conta pendurada', punicao: 'Fiado perdido', resistencia: 'Freguês honesto',
          peso: 3, valorEmMinutosDeVenda: 25, ramo: 'bar',
        },
      },
    },

    // ---------- Resistência ----------
    // Cada punição do mesmo tipo chega 3% mais perto do máximo: 30% perto da 30ª, 40% perto da 53ª.
    resistenciaCurva: 0.97,
    resistenciaMaxima: 0.50,        // até 50%
    resistenciaPorPunicaoAntiga: 0.10, // regra até 17/12 (10% por punição): vira piso para quem já jogava

    // ---------- Crise ----------
    // Caixa chegou a zero (ou menos) com você presente: vendas param e
    // você escolhe até "maximoAcoes" entre as opções (cada uma uma vez).
    // Valores em minutos de venda. Algumas cobram um preço depois.
    crise: {
      maximoAcoes: 3,
      // crises em seguida (sem 2 h de folga entre elas) rendem 20% menos a cada vez
      seguidas: { perda: 0.20, esqueceHoras: 2 },
      acoes: {
        emprestimo: {
          nome: 'Pedir empréstimo', icone: '🏦',
          descricao: 'Dinheiro garantido, mas vira dívida de 1,3×, paga com 20% das vendas.',
          chanceSucesso: 1.0, minimo: 40, maximo: 60,
          divida: { fator: 1.3, parteDasVendas: 0.20 },
        },
        liquidacao: {
          nome: 'Fazer liquidação', icone: '🏷️',
          descricao: 'Vende rápido, mas perde 1 nível de Estoque.',
          chanceSucesso: 1.0, minimo: 15, maximo: 35, perdeNivelEstoque: true,
        },
        cortarCustos: {
          nome: 'Cortar custos', icone: '✂️',
          descricao: 'Clientes gastam 20% menos por 30 min (mais, se usar em crises seguidas).',
          chanceSucesso: 1.0, minimo: 10, maximo: 25,
          penalidade: { tipo: 'corte', gasto: [0.80, 0.70, 0.60], minutos: 30 },
        },
        familia: {
          nome: 'Pedir ajuda à família', icone: '👵',
          descricao: 'Sem custo nenhum, mas só dá certo metade das vezes. Uma vez por dia.',
          chanceSucesso: 0.5, minimo: 15, maximo: 40, umaVezPorDia: true,
        },
        equipamento: {
          nome: 'Vender equipamento', icone: '🔧',
          descricao: 'Perde 1 nível da sua maior evolução e recebe metade do que pagou nele.',
          chanceSucesso: 1.0, vendeEquipamento: true, fracaoDoCusto: 0.5,
        },
      },
    },

    // ---------- Score de crédito (Atualização 5a): o nome do dono, continua entre as lojas ----------
    credito: {
      inicial: 700,
      faixas: { limpo: 700, sujo: 400 },   // 700+ Nome limpo · 400–699 Atenção · abaixo de 400 Nome sujo
      ganhos: { boletoPago: 10, boletoRapido: 15, boletoRapidoHoras: 1, quitarEmprestimo: 40, pagarAVista: 30, porHoraJogada: 5 },
      perdas: { protesto: 150, aVistaEstourado: 200 },
    },

    // ---------- Boleto atrasado (Atualização 5a): juros crescem por hora, também com o jogo fechado ----------
    // juros atuais = juros do boleto × (1 + taxaPorHora × horas, até jurosMaxHoras); em protestoHoras vira protesto:
    // multa de multaProtesto × valor, o score cai e o banco nega até pagar.
    boleto: { taxaPorHora: 0.25, jurosMaxHoras: 24, protestoHoras: 6, multaProtesto: 0.30 },

    // ---------- Banco a qualquer hora (Atualização 5a) ----------
    // Limite = minutos de vendas × (score / 700), menos o que já deve. Juros mudam com o score
    // (fator 1 em 700; menor com score alto, maior com baixo, entre fatorJurosMin e fatorJurosMax).
    banco: {
      limiteMinutos: 120, jurosParcelado: 0.30, jurosAVista: 0.15, prazoHoras: 24,
      jurosPorPontoScore: 1 / 600, fatorJurosMin: 0.5, fatorJurosMax: 1.5,
      multaEstouro: 0.20,           // à vista vencido: vira dívida parcelada com +20%
      quitarDescontoJuros: 0.5,     // quitar agora: metade dos juros restantes de desconto
    },

    // ---------- Agiota (Atualização 5b): empresta muito e sempre, mas cobra caro ----------
    // Limite = minutos de vendas. Saldo = valor × (1 + jurosInicial + jurosPorHora × horas, até jurosMaxHoras).
    // Pegar baixa o score. Em visitaHoras sem pagar ele visita a loja: leva 1 nível da maior evolução e os clientes
    // ficam com medo (penalidade); volta a cada repeteHoras. Com o jogo fechado, no máximo 1 visita por volta.
    agiota: {
      // 23/12: dinheiro grande e rápido (8 h de vendas; o banco dá ~2 h). Medido no simulador: ver AGIOTA=arranque.
      limiteMinutos: 480, jurosInicial: 0.30, jurosPorHora: 0.05, jurosMaxHoras: 24,
      niveisVisita: [1, 2],         // níveis que ele leva na 1ª visita, na 2ª... (a última vale para as seguintes)
      scorePerda: 60, visitaHoras: 6, repeteHoras: 4,
      penalidade: { tipo: 'agiota', clientes: 0.60, minutos: 10 },
    },

    // ---------- Concorrente na rua (17/12) ----------
    // Uma vez por loja, a partir da 2ª, ao chegar a metaPct da meta: rouba clientes até perder a disputa ou desistir.
    // Dificuldade da disputa: [base, passo por loja depois da 2ª, limite]
    concorrente: {
      aPartirDaLoja: 2, metaPct: 0.30, roubaClientes: 0.20, desisteHoras: 6, tentarDeNovoMin: 15, premioMinutos: 30,
      disputa: { segundos: 10, porSegundo: [1.2, 0.08, 2.2], travessiaSeg: [2.0, -0.07, 1.3],
        // cliente apressado: atravessa 2,6× mais rápido; às vezes vem outro junto (dupla)
        apressado: { chance: 0.3, velocidade: 2.6, dupla: 0.35 } },
    },

    // ---------- Cliente que não paga: os outros dois jeitos de cobrar (Atualização 5a) ----------
    calote: {
      // Cobrador: demora alguns minutos (também com o jogo fechado), recupera 85–100% e fica com 25%
      cobrador: { minutos: 15, recupera: [0.85, 1], comissao: 0.25 },
      // Tirar satisfação: com "chance" recebe tudo + ganho; senão paga o calote cheio + multa e os clientes ficam com medo
      satisfacao: { chance: 0.65, ganho: 0.20, multa: 0.30, penalidade: { tipo: 'medo', clientes: 0.70, minutos: 5 } },
    },

    // ---------- Minigames ----------
    minigames: {
      // cliente que não paga: até 65%; com Lábia e bônus, nunca passa de tetoComBonus (só neste minigame)
      cobranca: { segundos: 4, toquesParaMaximo: 32, descontoMaximo: 0.65, tetoComBonus: 0.75 },
      caderninho: { rodadas: 3, segundosPorRodada: [6, 5, 4], nomes: 6, descontoMaximo: 0.75, tetoComBonus: 0.85 }, // conta pendurada: 25% por nome achado
      papelada: { rodadas: 3, segundosPorRodada: 3, descontoMaximo: 0.75, tetoComBonus: 0.85 }, // fiscalização: 25% por papel; com Lábia e bônus, até 85%
      estoque:  { segundos: 10, minutosDeVendaPorCaixa: 1.5 },                // evento "Entrega"
    },

    // ---------- Minigame (negociar boleto) ----------
    minigame: {
      voltasPorSegundo: 0.9,        // velocidade do ponteiro
      zonaPerfeita: 0.08,           // distância do centro (0 a 1) para "perfeito"
      distanciaSemDesconto: 0.75,   // a partir daqui não há desconto
      tetoSemPerfeito: 0.90,        // com Lábia e bônus, sem parada perfeita, os juros caem no máximo 90%
    },

    // ---------- Conquistas (bônus permanentes) ----------
    // ---------- Conquistas em séries (Atualização 4a) ----------
    // Bronze: dinheiro (minutos de vendas da loja atual, com um mínimo); prata: estrelas; ouro: título (e às vezes pet).
    seriesPremios: { bronzeMinutos: 30, bronzeMinimo: 100, prataEstrelas: 1 },
    series: {
      clientes:   { nome: 'Freguês de carteirinha', icone: '🧍', categoria: 'Clientes', unidade: 'clientes atendidos', metas: [1000, 10000, 100000], titulo: 'Queridinho do bairro' },
      vips:       { nome: 'Tapete dourado',        icone: '👑', categoria: 'Clientes', unidade: 'VIPs atendidos', metas: [50, 1000, 10000], titulo: 'Anfitrião dos VIPs' },
      faturamento:{ nome: 'Rios de dinheiro',      icone: '💰', categoria: 'Dinheiro', unidade: 'faturados no total', dinheiro: true, metas: [1e6, 1e10, 1e15], titulo: 'Magnata' },
      frenesi:    { nome: 'Pé no acelerador',      icone: '⚡', categoria: 'Loja', unidade: 'frenesis', metas: [30, 500, 3000], titulo: 'Rei do Frenesi' },
      problemas:  { nome: 'Resolve-tudo',          icone: '🧯', categoria: 'Problemas', unidade: 'problemas resolvidos', metas: [50, 500, 3000], titulo: 'Mestre dos problemas' },
      crises:     { nome: 'Inabalável',            icone: '🔥', categoria: 'Problemas', unidade: 'crises superadas', metas: [2, 10, 30], titulo: 'Fênix lendária' },
      lojas:      { nome: 'Empreendedor serial',   icone: '🏪', categoria: 'Lojas', unidade: 'lojas vendidas', metas: [3, 10, 25], titulo: 'Dono da rua' },
      ramos:      { nome: 'Faz de tudo',           icone: '🧭', categoria: 'Lojas', unidade: 'ramos diferentes', metas: [3, 6, 10], titulo: 'Explorador de negócios' },
      encomendas: { nome: 'Entrega garantida',     icone: '📦', categoria: 'Loja', unidade: 'encomendas entregues', metas: [10, 100, 500], titulo: 'Lenda das encomendas' },
      pecas:      { nome: 'Mão na massa',          icone: '🪄', categoria: 'Loja', unidade: 'toques nas peças', metas: [50, 400, 2500], titulo: 'Artesão' },
      fiados:     { nome: 'Caderninho em dia',     icone: '📒', categoria: 'Problemas', unidade: 'fiados cobrados no Bar', metas: [5, 50, 250], titulo: 'Rei do fiado' },
      rivais:     { nome: 'Briga de rua',          icone: '🥊', categoria: 'Lojas', unidade: 'rivais vencidos', metas: [1, 5, 15], titulo: 'Terror da concorrência' },
      sequencia:  { nome: 'Todo santo dia',        icone: '📅', categoria: 'Constância', unidade: 'dias seguidos (recorde)', metas: [3, 7, 30], titulo: 'Fiel escudeiro' },
    },
    // ---------- 🎨 Personalização (6.10) ----------
    // Básicos de graça e sem bônus. Especiais saem das conquistas (como os pets) e o bônus só vale com o item em uso.
    // "padrao" de cada espaço = o dono e a loja de antes da 6.10.
    visual: {
      cores: {
        pele: ['#f2c9a0', '#e0a979', '#c68a5e', '#8d5a3b', '#f5d6b8', '#6b4430'],
        cabelo: ['#3a2a20', '#1f1b18', '#a0522d', '#d9a441', '#6b4a3a', '#9a9a9a', '#c0392b'],
        camisa: ['#2d5a43', '#4f7cac', '#c8452f', '#8a6bbf', '#e0a03a', '#d86a9a', '#5a5f6e', '#2f8f9d'],
      },
      cortes: ['curto', 'franja', 'coque', 'longo', 'cacheado', 'careca'],
      dono: {
        pele: { nome: 'Pele', cor: 'pele', padrao: '#f2c9a0' },
        cabelo: { nome: 'Cabelo', cor: 'cabelo', padrao: '#3a2a20' },
        corte: { nome: 'Corte', lista: 'cortes', padrao: 'curto' },
        camisa: { nome: 'Camisa', cor: 'camisa', padrao: '#2d5a43' },
        chapeu: { nome: 'Chapéu', padrao: 'bone', itens: {
          nenhum: { nome: 'Nenhum', icone: '🚫', basico: true },
          bone: { nome: 'Boné', icone: '🧢', basico: true },
          palha: { nome: 'Chapéu de palha', icone: '👒', libera: { serie: 'clientes', nivel: 2 }, efeito: '+5% de clientes', clientesExtra: 0.05 },
          coroa: { nome: 'Coroa', icone: '👑', libera: { serie: 'vips', nivel: 3 }, efeito: 'Clientes gastam +5%', gastoExtra: 0.05 } } },
        oculos: { nome: 'Óculos', padrao: 'nenhum', itens: {
          nenhum: { nome: 'Nenhum', icone: '🚫', basico: true },
          grau: { nome: 'De grau', icone: '👓', basico: true },
          escuros: { nome: 'Óculos escuros', icone: '🕶️', libera: { serie: 'frenesi', nivel: 2 }, efeito: 'Frenesi dura +3 s', frenesiSegExtra: 3 } } },
        roupa: { nome: 'Roupa', padrao: 'avental', itens: {
          avental: { nome: 'Avental', icone: '🧑‍🍳', basico: true },
          terno: { nome: 'Terno', icone: '👔', libera: { serie: 'faturamento', nivel: 2 }, efeito: '+3% de vendas', bonusVendas: 0.03 },
          florida: { nome: 'Camisa florida', icone: '🌺', libera: { secreta: 'madrugada' }, efeito: 'Presente diário +25%', presenteExtra: 0.25 } } },
        acessorio: { nome: 'Acessório', padrao: 'nenhum', itens: {
          nenhum: { nome: 'Nenhum', icone: '🚫', basico: true },
          corrente: { nome: 'Corrente de ouro', icone: '📿', libera: { serie: 'rivais', nivel: 2 }, efeito: '+5% de desconto nos minigames', descontoExtra: 0.05 } } },
      },
      loja: {
        letreiro: { nome: 'Letreiro', padrao: 'padrao', itens: {
          padrao: { nome: 'Do ramo', icone: '🪧', basico: true },
          vermelho: { nome: 'Vermelho', icone: '🟥', basico: true, cor: '#c8452f' },
          azul: { nome: 'Azul', icone: '🟦', basico: true, cor: '#1f4f9c' },
          roxo: { nome: 'Roxo', icone: '🟪', basico: true, cor: '#6a1b9a' },
          preto: { nome: 'Preto', icone: '⬛', basico: true, cor: '#212121' },
          neon: { nome: 'Letreiro neon', icone: '💡', libera: { serie: 'pecas', nivel: 2 }, efeito: '+5% de clientes', clientesExtra: 0.05 } } },
        tapete: { nome: 'Tapete', padrao: 'padrao', itens: {
          padrao: { nome: 'Redondo', icone: '🟠', basico: true },
          listrado: { nome: 'Listrado', icone: '🟦', basico: true },
          liso: { nome: 'Liso', icone: '🟩', basico: true },
          vermelho: { nome: 'Tapete vermelho', icone: '🟥', libera: { serie: 'encomendas', nivel: 2 }, efeito: '+3% de vendas', bonusVendas: 0.03 } } },
        planta: { nome: 'Planta do balcão', padrao: 'vaso', itens: {
          vaso: { nome: 'Vaso', icone: '🪴', basico: true },
          cacto: { nome: 'Cacto', icone: '🌵', basico: true },
          samambaia: { nome: 'Samambaia', icone: '🌿', libera: { serie: 'crises', nivel: 2 }, efeito: 'Problemas 3% mais leves', danoMenor: 0.03 } } },
        quadro: { nome: 'Quadro', padrao: 'nenhum', itens: {
          nenhum: { nome: 'Nenhum', icone: '🚫', basico: true },
          paisagem: { nome: 'Paisagem', icone: '🏞️', basico: true },
          dourado: { nome: 'Quadro dourado', icone: '🖼️', libera: { secreta: 'semCrise' }, efeito: '+3% de vendas', bonusVendas: 0.03 } } },
        balcao: { nome: 'Enfeite do balcão', padrao: 'sino', itens: {
          sino: { nome: 'Sino', icone: '🛎️', basico: true },
          sorte: { nome: 'Gato da sorte', icone: '😺', libera: { secreta: 'vipDuplo' }, efeito: 'Clientes gastam +5%', gastoExtra: 0.05 },
          trofeu: { nome: 'Troféu', icone: '🏆', libera: { serie: 'fiados', nivel: 2 }, efeito: '+1 h de vendas com o jogo fechado', horasForaExtra: 1 } } },
      },
    },

    // Secretas: a descrição só aparece depois de ganhar; prêmio é um título
    secretas: {
      madrugada:     { nome: 'Coruja da madrugada', icone: '🌙', descricao: 'Abrir o jogo entre meia-noite e 4h', titulo: 'Notívago' },
      petCarinho:    { nome: 'Amigo dos bichos',    icone: '🐾', descricao: 'Fazer carinho no pet 50 vezes', titulo: 'Amigo dos bichos', meta: 50 },
      vendaApertada: { nome: 'No limite',           icone: '😅', descricao: 'Vender a loja com o caixa quase zerado', titulo: 'Corajoso' },
      maratona:      { nome: 'Compra compulsiva',   icone: '🛍️', descricao: 'Comprar 10 evoluções em 1 minuto', titulo: 'Gastador' },
      semCrise:      { nome: 'Gestão de ouro',      icone: '🧘', descricao: 'Vender 3 lojas seguidas sem crise', titulo: 'Gestor zen', meta: 3 },
      vipDuplo:      { nome: 'Noite de gala',       icone: '🥂', descricao: 'Ter 2 VIPs na loja ao mesmo tempo', titulo: 'Anfitrião de gala' },
      // exclusiva: só aparece durante o evento ou para quem ganhou
      natal2026:     { nome: 'Natal de 2026', icone: '🎄', descricao: 'Jogar com a loja enfeitada no Natal de 2026', titulo: 'Espírito natalino', exclusiva: true },
    },

    conquistas: {
      faturamento: {
        nome: 'Dez milhões... de centavos', descricao: 'Faturar R$ 100.000 numa empresa',
        meta: 100000, bonus: '+5% de vendas', bonusVendas: 0.05,
      },
      bombeiro: {
        nome: 'Apaga-incêndio', descricao: 'Resolver 25 problemas (no total)',
        meta: 25, bonus: '-10% de despesas', reducaoDespesas: 0.10,
      },
      fenix: {
        nome: 'Fênix', descricao: 'Sair de uma crise',
        bonus: '+R$ 300 de caixa inicial', caixaExtra: 300,
      },
      negociador: {
        nome: 'Negociador nato', descricao: 'Acerto perfeito em um minigame de problema',
        bonus: '+10% de desconto nas negociações', descontoExtra: 0.10,
      },
      expansao: {
        nome: 'Expansão', descricao: 'Estoque, Divulgação e Atendimento no nível 3',
        meta: 3, bonus: '+10% de vendas', bonusVendas: 0.10,
      },
      tapeteVermelho: {
        nome: 'Tapete vermelho', descricao: 'Atender 20 clientes VIP',
        meta: 20, bonus: '+2% de chance de VIP', vipExtra: 0.02,
      },
      freguesia: {
        nome: 'Freguesia fiel', descricao: 'Atender 600 clientes (no total)',
        meta: 600, bonus: 'Clientes gastam +10%', gastoExtra: 0.10,
      },
      blackFriday: {
        nome: 'Black Friday', descricao: 'Usar o frenesi 20 vezes',
        meta: 20, bonus: 'Frenesi dura +5s', frenesiSegExtra: 5,
      },
      cascaGrossa: {
        nome: 'Casca grossa', descricao: 'Chegar a 40% de resistência em algum tipo de problema',
        meta: 0.40, bonus: 'Problemas 10% mais leves', danoMenor: 0.10,
      },
      voltaPorCima: {
        nome: 'Volta por cima', descricao: 'Abrir a sua 4ª loja',
        meta: 4, bonus: '+R$ 200 de caixa inicial', caixaExtra: 200,
      },
      cofreCheio: {
        nome: 'Cofre cheio', descricao: 'Ter R$ 50.000 em caixa',
        meta: 50000, bonus: '+10% de vendas', bonusVendas: 0.10,
      },
      lojaCompleta: {
        nome: 'Loja completa', descricao: 'Todas as 6 evoluções no nível 5',
        meta: 5, bonus: '+15% de vendas e de gasto dos clientes', bonusVendas: 0.15,
      },
      sempreNoPrazo: {
        nome: 'Sempre no prazo', descricao: 'Entregar 10 encomendas',
        meta: 10, bonus: 'Encomendas pagam +25%', encomendaExtra: 0.25,
      },
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(typeof self !== 'undefined' ? self : this);
