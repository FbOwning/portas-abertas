// Cria no seu Google Drive a 2ª enquete do Portas Abertas (dezembro de 2026, até a versão 7.3).
// Como usar: script.google.com → Novo projeto → apague tudo, cole este código →
// Salvar → botão "Executar" (função criarEnquete2) → autorize com a sua conta.
// No fim, abra "Registro de execução": lá aparecem o link para editar e o link para mandar.
// Não pede mais o código do save: quem entrou na nuvem é achado pelo @nome (respondendo, a pessoa autoriza).

function criarEnquete2() {
  const f = FormApp.create('Portas Abertas: como está o jogo? (enquete 2)');
  f.setDescription('Valeu por continuar jogando o Portas Abertas! 🏪 Desde a 1ª enquete entrou muita coisa: banco e agiota, ' +
    'negócios novos até o Bar, concorrente na rua, save na nuvem, evoluções sem fim, boosts, gerente, personalização e amigos. ' +
    'Conta pra gente como você está se sentindo com tudo isso. Leva uns 5 minutos, e pode ser bem sincero.');
  f.setCollectEmail(false);
  f.setProgressBar(true);

  // ---------- Sobre você ----------
  f.addTextItem().setTitle('Seu nome ou apelido').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Onde você joga?')
    .setChoiceValues(['Celular Android', 'iPhone', 'Computador', 'Mais de um']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Com que frequência você abre o jogo?')
    .setChoiceValues(['Várias vezes por dia', '1 ou 2 vezes por dia', 'Alguns dias por semana', 'Parei de jogar'])
    .setRequired(true);
  f.addMultipleChoiceItem().setTitle('Quantas lojas você já vendeu?')
    .setChoiceValues(['Nenhuma', '1 a 3', '4 a 7', '8 a 11', '12 ou mais']).setRequired(true);
  f.addParagraphTextItem().setTitle('Se você parou ou está jogando menos, o que fez você parar?');

  // ---------- Nuvem e @nome ----------
  f.addPageBreakItem().setTitle('☁️ Seu jogo está salvo?')
    .setHelpText('Salvar na nuvem protege o seu progresso se você trocar de celular ou remover o jogo da tela inicial. ' +
      'No jogo: ⚙️ Ajustes → Salvar na nuvem. Depois, em ⭐ Progresso → 🤝 Amigos, escolha o seu @nome, que é único: quem pega primeiro, fica.');
  f.addMultipleChoiceItem().setTitle('Você já salvou o jogo na nuvem e garantiu o seu @nome?')
    .setChoiceValues(['Sim, salvei e já escolhi meu @nome', 'Salvei, mas ainda não escolhi o @nome', 'Ainda não salvei', 'Nem sabia que dava'])
    .setRequired(true);
  f.addTextItem().setTitle('Qual é o seu @nome no jogo?')
    .setHelpText('Só se você já escolheu. Com ele a gente olha o seu save na nuvem para equilibrar o jogo, sem você precisar copiar nada.');
  f.addCheckboxItem().setTitle('Se ainda não salvou, por quê?')
    .setChoiceValues(['Não quis colocar meu e-mail', 'O código não chegou no e-mail', 'Não achei onde fica', 'Achei complicado', 'Deixei para depois'])
    .showOtherOption(true);

  // ---------- Como você está se sentindo ----------
  f.addPageBreakItem().setTitle('Como você está se sentindo com o jogo');
  f.addScaleItem().setTitle('O quanto você está se divertindo hoje?').setBounds(1, 5)
    .setLabels('Nada', 'Muito').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Comparando com o começo do teste, o jogo está…')
    .setChoiceValues(['Bem melhor', 'Um pouco melhor', 'Igual', 'Um pouco pior', 'Bem pior']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('O que você acha da quantidade de coisas novas?')
    .setChoiceValues(['Está vindo coisa demais, me perco', 'No ponto', 'Quero mais e mais rápido']).setRequired(true);

  // ---------- As novidades ----------
  const NOTAS = ['Amei', 'Gostei', 'Tanto faz', 'Não gostei', 'Não vi ainda'];
  f.addPageBreakItem().setTitle('As novidades, uma por uma')
    .setHelpText('Se ainda não viu ou não usou, marque "Não vi ainda". No celular, arraste a tabela para o lado para ver todas as opções.');
  f.addGridItem().setTitle('A loja e a rua')
    .setRows(['🏋️ Negócios novos (Academia até o Shopping)', '🍺 Bar', '🥊 Concorrente na rua e a disputa', '🚪 Porta de vidro com a rua atrás',
      '🐶 Pets redesenhados', '🎨 Personalizar o dono e a loja', '🏆 Conquistas em séries e títulos'])
    .setColumns(NOTAS);
  f.addGridItem().setTitle('O dinheiro e a ajuda')
    .setRows(['🏦 Banco e score', '🕶️ Agiota', '🧾 Boleto com juros e protesto', '⭐ Evoluções sem fim', '🚀 Boosts', '🧑‍💼 Gerente',
      '☁️ Save na nuvem', '🤝 Amigos, ranking e presentes'])
    .setColumns(NOTAS);
  f.addParagraphTextItem().setTitle('De tudo isso, o que você mais gostou? Por quê?');
  f.addParagraphTextItem().setTitle('E o que você não gostou ou achou confuso?');

  // ---------- Equilíbrio ----------
  f.addPageBreakItem().setTitle('Dificuldade e ritmo');
  f.addMultipleChoiceItem().setTitle('Como está a dificuldade agora?')
    .setChoiceValues(['Fácil demais', 'Um pouco fácil', 'No ponto', 'Um pouco difícil', 'Difícil demais']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Cada loja demora um pouco mais que a anterior. O que você acha do ritmo?')
    .setChoiceValues(['Rápido demais', 'No ponto', 'Devagar demais', 'Ainda não deu para sentir']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Os problemas (boleto, caloteiro, fiscal) aparecem…')
    .setChoiceValues(['Pouco, quase não ligo', 'Na medida', 'Demais, cansa']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Os minigames dos problemas estão…')
    .setChoiceValues(['Fáceis demais', 'No ponto', 'Difíceis demais', 'Quase não jogo, prefiro pagar']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('O dinheiro da loja…')
    .setChoiceValues(['Sobra, não tenho no que gastar', 'Na medida', 'Falta, vivo apertado']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Você já pegou dinheiro emprestado no jogo?')
    .setChoiceValues(['Só no banco', 'Só no agiota', 'Nos dois', 'Nunca precisei', 'Nunca, tenho medo da dívida']).setRequired(true);
  f.addParagraphTextItem().setTitle('Teve algum momento em que você empacou, se frustrou ou achou injusto? Conta como foi.');

  // ---------- O que vem por aí ----------
  f.addPageBreakItem().setTitle('O que vem por aí');
  f.addCheckboxItem().setTitle('O que você mais quer nas próximas atualizações? (até 2)')
    .setChoiceValues(['👷 Funcionários que sobem de nível e cansam', '📒 Clientes fixos com nome e álbum de figurinhas',
      '🎮 Mais minigames', '🏪 Mais negócios novos', '🤝 Mais coisas para fazer com os amigos', '📱 Baixar o jogo na Play Store'])
    .setValidation(FormApp.createCheckboxValidation().requireSelectAtMost(2).build())
    .showOtherOption(true);
  f.addParagraphTextItem().setTitle('O que você espera do jogo daqui pra frente? Tem alguma ideia sua?');
  f.addParagraphTextItem().setTitle('Achou algum erro ou coisa estranha na tela?')
    .setHelpText('Conte o que aconteceu e o que você estava fazendo. Se tiver print, mande no grupo.');
  f.addScaleItem().setTitle('De 0 a 10, quanto você recomendaria o jogo para um amigo?').setBounds(0, 10).setRequired(true);

  Logger.log('Para editar: ' + f.getEditUrl());
  Logger.log('Para mandar aos jogadores: ' + f.getPublishedUrl());
}
