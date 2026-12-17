// Cria no seu Google Drive a 2ª enquete do Portas Abertas (dezembro de 2026).
// Como usar: script.google.com → Novo projeto → apague tudo, cole este código →
// Salvar → botão "Executar" (função criarEnquete2) → autorize com a sua conta.
// No fim, abra "Registro de execução": lá aparecem o link para editar e o link para mandar.

function criarEnquete2() {
  const f = FormApp.create('Portas Abertas — Como está o jogo? (enquete 2)');
  f.setDescription('Valeu por continuar jogando o Portas Abertas! 🏪 Desde a 1ª enquete entraram dívidas e banco, ' +
    'agiota, 5 ramos novos (até o Shopping), concorrente na rua, conquistas novas e vários ajustes de equilíbrio. ' +
    'Queremos saber como você está se sentindo com tudo isso. Leva uns 5 minutos e pode ser bem sincero.');
  f.setCollectEmail(false);
  f.setProgressBar(true);

  // ---------- Sobre você ----------
  f.addTextItem().setTitle('Seu nome ou apelido').setHelpText('Para a gente saber de quem é o save.').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Onde você joga?')
    .setChoiceValues(['Celular Android', 'iPhone', 'Computador', 'Mais de um']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Com que frequência você abre o jogo?')
    .setChoiceValues(['Várias vezes por dia', '1 ou 2 vezes por dia', 'Alguns dias por semana', 'Parei de jogar'])
    .setRequired(true);
  f.addMultipleChoiceItem().setTitle('Quantas lojas você já vendeu?')
    .setChoiceValues(['Nenhuma', '1 a 3', '4 a 7', '8 a 11', '12 ou mais (cheguei no Shopping)']).setRequired(true);
  f.addParagraphTextItem().setTitle('Se você parou ou está jogando menos, o que fez você parar?');

  // ---------- Como você está se sentindo ----------
  f.addPageBreakItem().setTitle('Como você está se sentindo com o jogo');
  f.addScaleItem().setTitle('O quanto você está se divertindo hoje?').setBounds(1, 5)
    .setLabels('Nada', 'Muito').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Comparando com o começo do teste, o jogo está…')
    .setChoiceValues(['Bem melhor', 'Um pouco melhor', 'Igual', 'Um pouco pior', 'Bem pior']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('O que você acha da quantidade de coisas novas?')
    .setChoiceValues(['Está vindo coisa demais, me perco', 'No ponto', 'Quero mais e mais rápido']).setRequired(true);
  f.addParagraphTextItem().setTitle('O que você mais gostou de tudo o que entrou nas atualizações? Por quê?');
  f.addParagraphTextItem().setTitle('E o que você não gostou ou achou confuso?');

  // ---------- As novidades, uma por uma ----------
  f.addPageBreakItem().setTitle('As novidades, uma por uma')
    .setHelpText('Marque como você se sente sobre cada uma. Se ainda não viu, marque "Não vi ainda".');
  f.addGridItem().setTitle('O que você achou de cada novidade?')
    .setRows(['🏦 Banco, empréstimo e score de crédito', '🧾 Boleto com juros e protesto',
      '🙅 Caloteiro (minigame, cobrador, tirar satisfação)', '🕶️ Agiota', '🏋️ Ramos novos (Academia até o Shopping)',
      '🥊 Concorrente na rua e a disputa na calçada', '🏆 Conquistas em séries e títulos', '🐾 Pets especiais',
      '🎁 Presente diário que só aumenta', '🚪 Porta de vidro e a rua na cena'])
    .setColumns(['Amei', 'Gostei', 'Tanto faz', 'Não gostei', 'Não vi ainda']);

  // ---------- Equilíbrio ----------
  f.addPageBreakItem().setTitle('Equilíbrio (dificuldade e ritmo)');
  f.addMultipleChoiceItem().setTitle('Como está a dificuldade agora?')
    .setChoiceValues(['Fácil demais', 'Um pouco fácil', 'No ponto', 'Um pouco difícil', 'Difícil demais']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Cada loja agora demora um pouco mais que a anterior (as grandes, uns 4 dias). O que achou?')
    .setChoiceValues(['Ficou rápido demais ainda', 'No ponto', 'Ficou devagar demais', 'Ainda não senti a diferença']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Os problemas (boleto, caloteiro, fiscal) aparecem…')
    .setChoiceValues(['Pouco, quase não ligo', 'Na medida', 'Demais, cansa']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Os minigames dos problemas estão…')
    .setChoiceValues(['Fáceis demais', 'No ponto', 'Difíceis demais', 'Eu quase não jogo, prefiro pagar']).setRequired(true);
  f.addParagraphTextItem().setTitle('Teve algum momento em que você empacou, se frustrou ou achou injusto? Conta como foi.');

  // ---------- O que você usa ----------
  f.addPageBreakItem().setTitle('O que você mais usa');
  f.addCheckboxItem().setTitle('O que você mais usa ou faz quando abre o jogo?')
    .setChoiceValues(['Frenesi ⚡', 'Poder da peça do ramo', 'Botão rápido de evolução (⭐ melhor / 💲 barato)',
      'Comprar evoluções uma por uma', 'Encomendas', 'Resolver problemas nos minigames', 'Missões do dia e da semana',
      'Árvore de talentos', 'Banco ou agiota', 'Disputa com o concorrente', 'Só olhar a loja e os bonecos'])
    .showOtherOption(true);
  f.addCheckboxItem().setTitle('E o que você quase nunca usa ou ignora?')
    .setChoiceValues(['Frenesi ⚡', 'Poder da peça do ramo', 'Botão rápido de evolução', 'Encomendas',
      'Minigames dos problemas', 'Missões', 'Árvore de talentos', 'Banco ou agiota', 'Disputa com o concorrente',
      'Pets', 'Conquistas e títulos'])
    .showOtherOption(true);

  // ---------- O que vem por aí ----------
  f.addPageBreakItem().setTitle('O que vem por aí');
  f.addCheckboxItem().setTitle('O que você mais quer nas próximas atualizações? (até 3)')
    .setChoiceValues(['👷 Funcionários que sobem de nível e cansam', '🧑‍🤝‍🧑 Clientes fixos com nome e álbum de figurinhas',
      '🎨 Decorar a loja e mudar a aparência do dono', '🍺 Ramo novo: Bar', '🤝 Jogar com amigos (ranking, visitar lojas)',
      '🎮 Mais minigames', '📱 Baixar na loja de apps (Play Store / App Store)'])
    .setValidation(FormApp.createCheckboxValidation().requireSelectAtMost(3).build())
    .showOtherOption(true);
  f.addParagraphTextItem().setTitle('O que você espera do jogo daqui pra frente? Alguma ideia sua?');
  f.addParagraphTextItem().setTitle('Achou algum erro ou coisa estranha na tela?')
    .setHelpText('Conte o que aconteceu e o que você estava fazendo. Se tiver print, mande no grupo.');
  f.addScaleItem().setTitle('De 0 a 10, quanto você recomendaria o jogo para um amigo?').setBounds(0, 10).setRequired(true);

  // ---------- Save ----------
  f.addPageBreakItem().setTitle('Seu save')
    .setHelpText('O save mostra exatamente onde você está e o que você mais usa no jogo, e ajuda muito a equilibrar. ' +
      'Para pegar: aba ⚙️ Ajustes (no rodapé) → 💾 Backup → "Copiar". Depois é só colar aqui. ' +
      'O save não tem dados pessoais, só o progresso do jogo.');
  f.addParagraphTextItem().setTitle('Cole aqui o código do save')
    .setHelpText('Começa com EMPREENDEDOR1: … É só colar tudo, mesmo que seja grande.');

  Logger.log('Para editar: ' + f.getEditUrl());
  Logger.log('Para mandar aos jogadores: ' + f.getPublishedUrl());
}
