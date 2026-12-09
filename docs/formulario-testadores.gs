// Cria no seu Google Drive o formulário de feedback do Portas Abertas.
// Como usar: script.google.com → Novo projeto → apague tudo, cole este código →
// Salvar → botão "Executar" (função criarFormulario) → autorize com a sua conta.
// No fim, abra "Registro de execução": lá aparecem o link para editar e o link para mandar.

function criarFormulario() {
  const f = FormApp.create('Portas Abertas — Feedback dos testadores');
  f.setDescription('Valeu por testar o Portas Abertas! 🏪 Leva uns 5 minutos. ' +
    'Pode ser sincero: o que achar chato ou difícil é o que mais ajuda.');
  f.setCollectEmail(false);
  f.setProgressBar(true);

  // ---------- Sobre você ----------
  f.addTextItem().setTitle('Seu nome ou apelido').setHelpText('Para a gente saber de quem é o save.').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Onde você joga?')
    .setChoiceValues(['Celular Android', 'iPhone', 'Computador', 'Mais de um']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Há quantos dias você joga?')
    .setChoiceValues(['1 dia', '2 a 3 dias', '4 a 7 dias', 'Mais de uma semana']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Quantas lojas você já vendeu?')
    .setChoiceValues(['Nenhuma ainda', '1', '2 a 3', '4 a 6', '7 ou mais']).setRequired(true);

  // ---------- O jogo ----------
  f.addPageBreakItem().setTitle('O jogo');
  f.addScaleItem().setTitle('O quanto você está se divertindo?').setBounds(1, 5)
    .setLabels('Nada', 'Muito').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Como está a dificuldade?')
    .setChoiceValues(['Fácil demais', 'Um pouco fácil', 'No ponto', 'Um pouco difícil', 'Difícil demais']).setRequired(true);
  f.addParagraphTextItem().setTitle('Teve algum momento em que você empacou ou achou chato? Qual?');
  f.addCheckboxItem().setTitle('Do que você mais gosta?')
    .setChoiceValues(['Ver a loja e os bonecos', 'Frenesi', 'Encomendas', 'Minigames dos problemas',
      'Crise e as escolhas', 'Árvore de talentos', 'Trocar de ramo', 'Funcionários e prateleira', 'Missões do dia'])
    .showOtherOption(true);
  f.addParagraphTextItem().setTitle('O que você mudaria ou tiraria?');

  // ---------- Problemas e ideias ----------
  f.addPageBreakItem().setTitle('Problemas e ideias');
  f.addParagraphTextItem().setTitle('Achou algum erro ou coisa estranha na tela?')
    .setHelpText('Conte o que aconteceu e o que você estava fazendo. Se tiver print, mande no grupo.');
  f.addCheckboxItem().setTitle('Qual destas novidades você mais quer?')
    .setChoiceValues(['Ramos novos (Mercadinho, Loja de roupas, Shopping)', 'Missões semanais',
      'Empréstimo, agiota e dívidas', 'Jogar com amigos', 'Mais conquistas', 'Modo escuro / letra maior']);
  f.addParagraphTextItem().setTitle('Alguma ideia sua para o jogo?');
  f.addScaleItem().setTitle('De 0 a 10, quanto você recomendaria o jogo para um amigo?').setBounds(0, 10).setRequired(true);

  // ---------- Save ----------
  f.addPageBreakItem().setTitle('Seu save (opcional)')
    .setHelpText('O save ajuda a ver exatamente onde você está no jogo. Para pegar: ⚙︎ no topo do jogo → Backup → ' +
      '"Copiar" (código) ou "Salvar arquivo". O save não tem dados pessoais, só o progresso do jogo.');
  f.addParagraphTextItem().setTitle('Cole aqui o código do save')
    .setHelpText('Começa com EMPREENDEDOR1: … É só colar tudo.');

  Logger.log('Para editar (e adicionar o anexo do save): ' + f.getEditUrl());
  Logger.log('Para mandar aos jogadores: ' + f.getPublishedUrl());
}
