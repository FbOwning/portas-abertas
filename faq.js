// Perguntas frequentes (aba ⚙︎ Ajustes → ❓ Dúvidas).
// Os números vêm do config.js: calibrou o jogo, o FAQ acompanha sozinho.
(function (root) {
  'use strict';

  // O que o toque da peça faz (FAQ e explicação da 1ª vez usam o mesmo texto)
  function textoToque(b, peca) {
    const pct = (x) => `${Math.round(x * 100)}%`;
    const quem = b.restam > 1 ? `os próximos ${b.restam} clientes` : 'o próximo cliente';
    if (b.clientesNovos) return b.clientesNovos > 1 ? `entram ${b.clientesNovos} clientes na hora` : 'entra um cliente na hora';
    if (b.vendaDireta) return `${(peca && peca.toque && peca.toque.textoVenda) || 'a venda sai'} e o valor de ${b.vendaDireta > 1 ? b.vendaDireta + ' pedidos' : 'um pedido'} entra no caixa na hora, sem cliente na loja`;
    if (b.vip) return `${quem} ${b.restam > 1 ? 'viram' : 'vira'} VIP`;
    if (b.itens > 1) return `${quem} ${b.restam > 1 ? 'levam' : 'leva'} ${b.itens} itens${b.restam > 1 ? ' cada' : ''}`;
    return `${quem} ${b.restam > 1 ? 'gastam' : 'gasta'} ${pct(b.gasto - 1)} a mais`;
  }

  function faq(C) {
    const pct = (x) => `${Math.round(x * 100)}%`;
    const R$ = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
    const tempo = (seg) => {
      const m = Math.floor(seg / 60), s = Math.round(seg % 60);
      return m && s ? `${m} min ${s} s` : m ? `${m} min` : `${s} s`;
    };
    const M = C.melhorias, F = C.funcionarios, E = C.encomendas, cr = C.crise, A = cr.acoes;
    const ramos = Object.values(C.ramos).sort((a, b) => a.lojasVendidasParaLiberar - b.lojasVendidasParaLiberar);
    const comPeca = ramos.filter((r) => r.peca);
    const DE = C.eventos.tipos.dataEspecial;
    const efeitoToque = textoToque;
    const efeitoPoder = (p) => [p.clientes > 1 ? `${pct(p.clientes - 1)} mais clientes` : '',
      p.gasto && p.gasto < 1 ? `cada um gastando ${pct(1 - p.gasto)} menos` : p.gasto > 1 ? `gasto ${pct(p.gasto - 1)} maior` : '',
      p.itens > 1 ? `cada cliente leva ${p.itens} itens` : '',
      p.vip > 1 ? `${String(p.vip).replace('.', ',')}x mais VIP` : ''].filter(Boolean).join(', ');
    const conquistas = Object.keys(C.conquistas).length;

    return [
      {
        icone: '🚀', titulo: 'Começando',
        perguntas: [
          { p: 'Qual é o objetivo do jogo?',
            r: `Fazer sua loja crescer. Cada loja tem uma <b>meta de faturamento</b> (a 1ª é ${R$(C.metas.faturamentoInicial)}). Batida a meta, você vende a loja, ganha estrelas ⭐ e abre uma loja nova, maior.` },
          { p: 'A loja vende sozinha?',
            r: `Sim. Ela vende e paga as despesas sozinha, até com o jogo fechado (por até ${C.horasMaximasFora} horas). Com o jogo aberto, entram clientes de verdade na cena, e cada um paga a mais.` },
          { p: 'O que eu faço quando abro o jogo?',
            r: 'Resolva os problemas pendentes, compre evoluções, use o Frenesi ⚡, aceite encomendas e pegue as missões cumpridas. Poucos minutos já fazem diferença.' },
          { p: 'O que são os Primeiros passos?',
            r: 'São 7 metas curtas para quem está na primeira loja. Elas aparecem na aba Loja, uma por vez, e o prêmio cai sozinho no caixa. Ele não conta para a meta da loja. Depois da última, o cartão some.' },
          { p: 'Como vejo o tutorial de novo?',
            r: 'Na aba <b>⚙︎ Ajustes</b>, toque em <b>🎓 Ver tutorial</b>.' },
        ],
      },
      {
        icone: '💰', titulo: 'Dinheiro e despesas',
        perguntas: [
          { p: 'Para que serve o botão verde embaixo do Frenesi?',
            r: `É o <b>botão rápido de evolução</b>: compra com 1 toque a evolução que mais aumenta o seu lucro pelo preço, sem precisar descer a tela. Sem dinheiro, ele mostra quanto falta. O <b>Megafone</b> e a melhoria da peça ajudam o Frenesi e a peça, que ficam fora dessa conta: ele sugere os dois quando custam até ${pct(C.rapidoApoio)} da próxima evolução. O botãozinho ao lado troca o modo: <b>⭐ melhor</b> (o que mais rende) ou <b>💲 barato</b> (o mais barato primeiro).` },
          { p: 'Como funcionam as conquistas em séries?',
            r: `Cada série tem 3 níveis: 🥉 bronze dá dinheiro na hora (${C.seriesPremios.bronzeMinutos} minutos de vendas da loja), 🥈 prata dá ${C.seriesPremios.prataEstrelas} ⭐ para os talentos e 🥇 ouro dá um título. Veja o progresso de cada uma na aba ⭐ Progresso. Também há ${Object.values(C.secretas).filter((c) => !c.exclusiva).length} conquistas secretas: a descrição só aparece quando você ganha. As <b>exclusivas</b> são de datas marcadas, como o Natal: quem jogou nesses dias fica com ela para sempre.` },
          { p: 'Como escolho um título?',
            r: 'Na aba ⭐ Progresso, toque em <b>🏷️ Título</b>. Os títulos vêm do 🥇 ouro das séries e das conquistas secretas ou exclusivas, e o escolhido aparece no topo, ao lado do nome da loja.' },
          { p: 'O que são os pets especiais?',
            r: `São pets com bônus, ganhos com o 🥇 ouro de algumas séries: ${Object.values(C.pets.tipos).filter((t) => t.especial).map((t) => `${t.icone} ${t.nome} (${t.efeito})`).join(', ')}. O bônus vale só enquanto o pet está na loja. Escolha em ⚙︎ Ajustes → Pet da loja.` },
          { p: 'Como personalizo o dono e a loja?',
            r: `Em ⚙︎ Ajustes → <b>🎨 Personalizar</b>. Na aba 👤 Dono você escolhe pele, cabelo, corte, camisa, chapéu, óculos, roupa e acessório; na aba 🏪 Loja, letreiro, tapete, planta, quadro e o enfeite do balcão. Vale para todas as lojas, e o piso, a parede e o toldo continuam sendo do ramo. O básico é de graça. Os itens especiais saem das conquistas e dão bônus só enquanto estão em uso: ${(() => { const l = []; for (const lado of ['dono', 'loja']) for (const d of Object.values(C.visual[lado])) for (const it of Object.values(d.itens || {})) if (!it.basico) l.push(`${it.icone} ${it.nome} (${it.efeito}; ${it.libera.secreta ? 'conquista secreta' : `${it.libera.nivel === 3 ? '🥇 ouro' : '🥈 prata'} em ${C.series[it.libera.serie].nome}`})`); return l.join(', '); })()}.` },
          { p: 'Onde fica cada coisa?',
            r: 'Nas abas embaixo: <b>🏪 Loja</b> (loja, poderes, meta e pendências), <b>⬆️ Crescer</b> (evoluções), <b>👥 Equipe</b>, <b>⭐ Progresso</b> (missões, talentos, conquistas, resistências, rede e estatísticas) e <b>⚙︎ Ajustes</b> (som, aparência, pet, nome, novidades, dúvidas e backup). A bolinha vermelha avisa quando tem algo para ver.' },
          { p: 'O que são as despesas por minuto?',
            r: `Aluguel, luz e salários. Elas crescem junto com o tamanho do ponto. Da ${C.despesa.impostoAPartirDeWins + 1}ª loja em diante, entra também um imposto de <b>${pct(C.despesa.imposto)}</b> sobre as vendas da loja (a rede não paga imposto).` },
          { p: 'Como faço as despesas caírem?',
            r: `Com o <b>Contador</b> (−${pct(M.contador.menosDespesas)} de despesas por nível, imposto incluído) e com o talento Pão-duro.` },
          { p: 'Quanto a loja rende com o jogo fechado?',
            r: `Vende e gasta normalmente por até ${C.horasMaximasFora} horas. Cada nível da <b>Loja online</b> soma +${M.lojaOnline.horasForaExtra}h, e o boost 🌙 Turno da noite soma +${C.boosts.turno.horas}h na próxima vez que você passar desse limite (saída curta não gasta). Depois disso, a loja espera você voltar.` },
          { p: 'O que são as evoluções?',
            r: Object.values(M).map((m) => `<b>${m.nome}</b>: ${m.descricao}.`).join('<br>') },
          { p: 'O que o gerente faz?',
            r: `Libera depois de vender a 1ª loja, na aba 👥 Equipe. Ele só trabalha com o jogo fechado: cada problema pendente espera ${C.gerente.esperaMin} min e ele resolve. Ele começa com ${Math.round(C.gerente.chanceBase * 100)}% de chance de negociar (−${Math.round(C.gerente.desconto * 100)}%); senão paga cheio. Boleto nunca chega a protestar. Ele só paga se o caixa der. O botão 🎓 treina o gerente (+${Math.round(C.gerente.chancePorNivel * 100)}% por nível, até ${Math.round((C.gerente.chanceBase + C.gerente.chancePorNivel * C.gerente.treinoMinutos.length) * 100)}%), e o treino vale só na loja atual: como os outros funcionários e as evoluções, zera quando você vende a loja. Com o jogo aberto, quem resolve é você.` },
          { p: 'O que são os níveis ⭐?',
            r: `Depois do nível máximo, a evolução continua: ⭐1, ⭐2, ⭐3... Cada nível ⭐ dá ${pct(C.melhoriasEstrela.fator)} do efeito de um nível normal e custa ${String(C.melhoriasEstrela.multiplicadorCusto).replace('.', ',')}× o anterior. Zeram ao vender a loja.` },
          { p: 'O que são os boosts?',
            r: `Compras de efeito passageiro, no fim da aba ⬆️ Crescer: ${Object.values(C.boosts).map((b) => `${b.icone} ${b.nome}`).join(', ')}. O preço acompanha as vendas da loja, e cada compra do mesmo boost deixa o próximo ${String(C.boostPrecoSobe).replace('.', ',')}× mais caro até você vender a loja. Panfletagem e Noite VIP valem só com o jogo aberto.` },
        ],
      },
      {
        icone: '⚠️', titulo: 'Problemas',
        perguntas: [
          { p: 'De onde vêm os problemas?',
            r: `A cada ${C.problemas.intervaloMinimo} a ${C.problemas.intervaloMaximo} minutos chega um: ${Object.values(C.problemas.tipos).map((t) => t.nome.toLowerCase()).join(', ')}. Cada problema pendente corta <b>${pct(C.problemas.quedaVendasPorPendente)}</b> das vendas.` },
          { p: 'O que acontece se eu deixar acumular?',
            r: `Fora do jogo acumulam até ${C.problemas.maximoPendentes}. Com o jogo aberto e ${C.problemas.maximoPendentes} pendentes, o próximo faz o mais antigo ser cobrado sozinho, com punição cheia.` },
          { p: 'Pagar ou jogar o minigame?',
            r: 'Pagar resolve na hora pelo valor cheio, que aparece no botão. Se ele for zerar o caixa, o jogo avisa antes. O minigame dá desconto: negociar o boleto (toque quando o ponteiro estiver no centro), cobrar o cliente (toques rápidos) e mostrar os papéis ao fiscal. Quanto melhor você joga, menos paga.' },
          { p: 'Quanto desconto cada minigame dá?',
            r: `🧾 <b>Boleto</b>: parar o ponteiro no centro tira os juros. Só a parada <b>perfeita</b> tira 100%; as outras, com Lábia e bônus, tiram até ${pct(C.minigame.tetoSemPerfeito)}.<br>🕵️ <b>Fiscal</b>: cada papel certo tira ${pct(C.minigames.papelada.descontoMaximo / C.minigames.papelada.rodadas)} da multa; com Lábia e bônus, até ${pct(C.minigames.papelada.tetoComBonus)}.<br>🙅 <b>Caloteiro</b>: toques rápidos tiram até ${pct(C.minigames.cobranca.descontoMaximo)}; com Lábia e bônus, até ${pct(C.minigames.cobranca.tetoComBonus)}.${C.ramos.bar ? `<br>📒 <b>Conta pendurada</b> (só no Bar): cada nome achado no caderninho tira ${pct(C.minigames.caderninho.descontoMaximo / C.minigames.caderninho.rodadas)}; com Lábia e bônus, até ${pct(C.minigames.caderninho.tetoComBonus)}.` : ''}<br>A 🤝 Lábia dá +${pct(Object.values(C.talentos).find((r) => r.itens.labia).itens.labia.descontoExtra)} por nível e o 🎯 Negociador nato, +${pct(C.conquistas.negociador.descontoExtra)}.` },
          { p: 'Quais são os jeitos de cobrar o cliente que não paga?',
            r: `🙋 <b>Você mesmo</b>: toques rápidos dão até ${pct(C.minigames.cobranca.descontoMaximo)} de desconto (com Lábia e bônus, até ${pct(C.minigames.cobranca.tetoComBonus)}).<br>🧑‍💼 <b>Cobrador</b>: volta em ${C.calote.cobrador.minutos} min (também com o jogo fechado), recupera ${pct(C.calote.cobrador.recupera[0])} a ${pct(C.calote.cobrador.recupera[1])} e fica com ${pct(C.calote.cobrador.comissao)}. Enquanto ele não volta, a pendência continua.<br>😤 <b>Tirar satisfação</b>: ${pct(C.calote.satisfacao.chance)} de chance de receber tudo + ${pct(C.calote.satisfacao.ganho)}; se der ruim, paga o calote cheio + multa de ${pct(C.calote.satisfacao.multa)} e os clientes ficam com medo por ${C.calote.satisfacao.penalidade.minutos} min.` },
          { p: 'Por que o boleto ficou mais caro?',
            r: `Os juros do boleto crescem ${pct(C.boleto.taxaPorHora)} a cada hora parado (até ${C.boleto.jurosMaxHoras} h), também com o jogo fechado. Boleto que chega com o jogo fechado só começa a contar quando você volta. Depois de <b>${C.boleto.protestoHoras} h</b> ele é <b>protestado</b>: multa de ${pct(C.boleto.multaProtesto)} do valor, o score cai e o banco não empresta até você pagar.` },
          { p: 'O que é o concorrente?',
            r: `Da ${C.concorrente.aPartirDaLoja}ª loja em diante, quando a loja chega a ${pct(C.concorrente.metaPct)} da meta, abre uma loja rival do outro lado da rua. Enquanto ela estiver aberta, você vende <b>${pct(C.concorrente.roubaClientes)} menos</b>, também com o jogo fechado. Toque em <b>🥊 Disputar</b>: clientes passam na calçada e você toca para trazê-los à sua porta em ${C.concorrente.disputa.segundos} segundos. Levou mais que o rival? Ele fecha e você ganha ${C.concorrente.premioMinutos} min de vendas. Perdeu? Dá para tentar de novo em ${C.concorrente.tentarDeNovoMin} min. Se ninguém disputar, ele desiste sozinho em ${C.concorrente.desisteHoras} h, sem prêmio.` },
          { p: 'O que é a resistência?',
            r: `Cada punição que você sofre deixa a loja mais resistente àquele tipo de problema, até ${pct(C.resistenciaMaxima)}. As primeiras sobem rápido e, perto do máximo, cada vez mais devagar: uns ${pct(C.resistenciaMaxima * (1 - Math.pow(C.resistenciaCurva, 10)))} com 10 punições, ${pct(C.resistenciaMaxima * (1 - Math.pow(C.resistenciaCurva, 30)))} com 30 e ${pct(C.resistenciaMaxima * (1 - Math.pow(C.resistenciaCurva, 60)))} com 60. Vale para sempre, inclusive nas lojas novas.` },
        ],
      },
      {
        icone: '🚨', titulo: 'Crise e dívida',
        perguntas: [
          { p: 'Quando a loja entra em crise?',
            r: 'Quando o caixa chega a zero ou menos. A loja para de vender (a rede também) até você escolher uma saída. Fora do jogo ela só espera; a falência só acontece com você presente.' },
          { p: 'Quais são as saídas da crise?',
            r: `Você escolhe até ${cr.maximoAcoes}, cada uma uma vez por crise:<br>${Object.values(A).map((a) => `${a.icone} <b>${a.nome}</b>: ${a.descricao}`).join('<br>')}` },
          { p: 'Como funciona a dívida do empréstimo?',
            r: `Você recebe o dinheiro e passa a dever <b>${String(A.emprestimo.divida.fator).replace('.', ',')}×</b> o valor. <b>${pct(A.emprestimo.divida.parteDasVendas)}</b> das vendas vão para a dívida até quitar. Com dívida aberta o banco não empresta de novo, e vender a loja não apaga a dívida.` },
          { p: 'O que é o score de crédito?',
            r: `É o nome do dono, de 0 a 1000 (começa em ${C.credito.inicial}) e continua de uma loja para outra. 🟢 <b>Nome limpo</b> a partir de ${C.credito.faixas.limpo}, 🟡 <b>Atenção</b> de ${C.credito.faixas.sujo} a ${C.credito.faixas.limpo - 1} e 🔴 <b>Nome sujo</b> abaixo de ${C.credito.faixas.sujo}. Sobe pagando boleto (mais se for logo), quitando empréstimo e a cada hora jogada sem nada protestado. Cai com boleto protestado e com empréstimo à vista fora do prazo. Veja em ⭐ Progresso.` },
          { p: 'Como funciona o banco?',
            r: `Na aba 🏪 Loja, o 🏦 Banco empresta a qualquer hora (fora da crise). O limite cresce com o faturamento e com o score; score melhor também dá juros menores. <b>Parcelado</b>: juros de ~${pct(C.banco.jurosParcelado)}, pago com parte das vendas. <b>À vista</b>: juros de ~${pct(C.banco.jurosAVista)}, mas tem ${C.banco.prazoHoras} h para pagar tudo; se estourar, o score cai muito e vira parcelado com multa de ${pct(C.banco.multaEstouro)}. Dá para <b>quitar</b> a dívida antes com ${pct(C.banco.quitarDescontoJuros)} de desconto nos juros. Com nome sujo ou boleto protestado o banco nega, inclusive o empréstimo da crise.` },
          ...(C.agiota ? [{ p: 'Como funciona o agiota?',
            r: `Fica na aba 🏪 Loja, junto do Banco, e aparece também na crise. Ele é para <b>dinheiro grande e rápido</b>: empresta até ${Math.round(C.agiota.limiteMinutos / 60)} h de vendas, bem mais que o banco, mesmo com <b>nome sujo</b>, e na crise tira você dela sem gastar ação. O preço: ${pct(C.agiota.jurosInicial)} de juros na hora e mais ${pct(C.agiota.jurosPorHora)} por hora (até ${C.agiota.jurosMaxHoras} h), também com o jogo fechado, e o score cai ${C.agiota.scorePerda}. Se não pagar em <b>${C.agiota.visitaHoras} h</b>, ele visita a loja: <b>leva 1 nível da sua maior evolução</b> e espanta ${pct(1 - C.agiota.penalidade.clientes)} dos clientes por ${C.agiota.penalidade.minutos} min. Enquanto você deve, ele volta a cada ${C.agiota.repeteHoras} h e passa a levar <b>${C.agiota.niveisVisita[C.agiota.niveisVisita.length - 1]} níveis</b> por vez. A dívida com ele não some nem vendendo a loja nem falindo: só pagando tudo de uma vez.` },
          { p: 'Banco ou agiota: qual usar?',
            r: `<b>Banco</b>: mais barato e mais tranquilo, para quando falta pouco. <b>Agiota</b>: para dar um salto. Pegue no começo de uma loja, gaste tudo em evoluções e junte para pagar antes de ${C.agiota.visitaHoras} h. Pegar um empréstimo atrás do outro não compensa: os juros comem o lucro.` }] : []),
          { p: 'Por que a família não ajudou?',
            r: `A família ajuda uma vez por dia, e só dá certo em ${pct(A.familia.chanceSucesso)} das vezes. Mesmo quando não dá certo, o pedido do dia já foi usado.` },
          { p: 'O que são crises seguidas?',
            r: `Se a nova crise começa menos de ${cr.seguidas.esqueceHoras} horas depois da anterior, as saídas rendem ${pct(cr.seguidas.perda)} menos a cada vez, e cortar custos corta mais (${A.cortarCustos.penalidade.gasto.map((g) => pct(1 - g)).join(', ')}).` },
          { p: 'E se eu falir?',
            r: 'Você abre uma loja nova do zero, sem dívida, e leva nome, estrelas, talentos, resistências e conquistas.' },
        ],
      },
      {
        icone: '📋', titulo: 'Encomendas',
        perguntas: [
          { p: 'Como funcionam as encomendas?',
            r: `Com o jogo aberto, de vez em quando um cliente pede uma encomenda. Você tem ${tempo(E.ofertaSeg)} para aceitar e, depois, <b>${tempo(E.prazoSeg)}</b> para atender a quantidade pedida. Cada cliente que compra conta 1, e o VIP conta ${E.vipVale}.` },
          { p: 'Quanto ganho entregando?',
            r: `Um prêmio igual a ${E.minutosDeVenda} minutos de vendas da sua loja. Não deu tempo? Você não perde nada.` },
          { p: 'Por que o pedido diminuiu?',
            r: 'Chuva durante o prazo tira clientes da rua, e o pedido diminui na mesma medida. Se ele cair até o que você já entregou, a encomenda é concluída.' },
          { p: 'Como faço para não perder o prazo?',
            r: 'Use o Frenesi ⚡ durante a encomenda, mantenha a prateleira cheia e não feche o jogo no meio: com o jogo fechado, as vendas não contam.' },
        ],
      },
      {
        icone: '⚡', titulo: 'Frenesi, eventos e clientes',
        perguntas: [
          { p: 'O que é o Frenesi?',
            r: `Por ${C.frenesi.duracaoSeg} s entram ${String(C.frenesi.multiplicadorClientes).replace('.', ',')}× mais clientes, gastando +${pct(C.frenesi.multiplicadorGasto - 1)}. Depois ele recarrega em ${tempo(C.frenesi.recargaSeg)}. O Megafone faz durar mais e recarregar mais rápido.` },
          { p: 'O que é o cliente VIP?',
            r: `Um cliente raro (${pct(C.clientes.chanceVip)} de chance no começo) que gasta ${C.clientes.vipMultiplicadorMin}× a ${C.clientes.vipMultiplicadorMax}× uma compra normal. Atendimento e alguns talentos deixam o VIP mais comum.` },
          { p: 'Que eventos podem acontecer?',
            r: Object.values(C.eventos.tipos).map((e) => `${e.icone} <b>${e.nome}</b>: ${e.descricao}.`).join('<br>') + '<br>Eventos só acontecem com o jogo aberto.' },
        ],
      },
      {
        icone: '🧑‍🤝‍🧑', titulo: 'Funcionários e prateleira',
        perguntas: [
          { p: 'O que cada funcionário faz?',
            r: Object.values(F).map((f) => `${f.icone} <b>${f.nome}</b>: ${f.descricao}.`).join('<br>') + '<br>Eles custam para contratar e têm salário, que entra nas despesas. Na cena, o Caixa cobra, a Vendedora recebe na porta e o Estoquista repõe.' },
          { p: 'Como a equipe sobe de nível?',
            r: `Trabalhando. O Caixa aprende cobrando, a Vendedora atendendo (cliente VIP vale ${C.equipe.vipVale}) e o Estoquista repondo. São 5 níveis: o 2 vem com uns ${C.equipe.niveisMin[0]} min de trabalho e o 5 com umas ${C.equipe.niveisMin[3] / 60} horas. Com o jogo fechado eles também aprendem, a 1/4 da velocidade. Cada nível aumenta o bônus da pessoa em ${Math.round(C.equipe.bonusPorNivel * 100)}%, e o Estoquista ainda repõe ${Math.round(C.equipe.reporPorNivel * 100)}% mais rápido por nível. O salário não muda. O nível vale só nesta loja e se perde se você dispensar a pessoa.` },
          { p: 'Por que meu funcionário está bocejando?',
            r: `Ele está cansado (energia abaixo de ${C.equipe.cansadoAbaixo * 100}%) e rende metade. Isso só acontece com o jogo aberto: de cheio a vazio dá uns ${C.equipe.energiaMin} min de movimento, e o Frenesi cansa ${C.equipe.frenesiCansa} vezes mais. Toque nele na loja, ou no ☕ da aba 👥 Equipe: o cafezinho é de graça e devolve ${C.equipe.cafe * 100}% da energia (um a cada ${C.equipe.cafeEsperaMin} min por pessoa). Com o jogo fechado, todos descansam em ${C.equipe.descansoForaMin} min.` },
          { p: 'Por que o cliente foi embora sem comprar?',
            r: 'A prateleira estava vazia (ou quase). Cada venda tira um item. Toque na prateleira para repor um item na hora.' },
          { p: 'Quem repõe a prateleira?',
            r: `O Estoquista repõe a partir da metade. Sem ele, o dono só repõe quando sobram ${C.prateleira.donoApartirDe} itens. Cada nível de Estoque aumenta a prateleira em ${C.prateleira.porNivelEstoque} itens. Com o jogo fechado, ela conta como cheia.` },
        ],
      },
      {
        icone: '🏆', titulo: 'Vender a loja e a rede',
        perguntas: [
          { p: 'Quando posso vender a loja?',
            r: `Quando bater a meta de faturamento da loja. A meta cresce a cada loja vendida, e cada loja nova pede um pouco mais de tempo que a anterior (as grandes levam uns 4 dias). Vender rende +${C.metas.estrelasPorVenda} ⭐.` },
          { p: 'O que eu levo para a loja nova?',
            r: 'Nome (dá para trocar na hora), estrelas, talentos, resistências, conquistas e a rede. Dinheiro, evoluções e funcionários ficam na loja vendida.' },
          { p: 'O que é o ponto maior?',
            r: 'Cada loja nova abre num ponto maior: vende mais e os clientes gastam mais. Os custos, o aluguel e as evoluções também ficam mais caros. O número de clientes não muda.' },
          { p: 'O que é a rede de lojas?',
            r: `A loja vendida vira filial e rende ${pct(C.rede.fracao)} do que vendia, com o jogo aberto ou fechado. A rede para junto com a loja na crise. Veja suas filiais na aba ⭐ Progresso.` },
        ],
      },
      {
        icone: '🏬', titulo: 'Ramos de negócio',
        perguntas: [
          { p: 'Quais ramos existem e quando liberam?',
            r: ramos.map((r) => `${r.icone} <b>${r.nome}</b>: ${r.descricao}${r.lojasVendidasParaLiberar ? ` (libera com ${r.lojasVendidasParaLiberar} loja${r.lojasVendidasParaLiberar > 1 ? 's' : ''} vendida${r.lojasVendidasParaLiberar > 1 ? 's' : ''})` : ' (desde o começo)'}.`).join('<br>') },
          { p: 'Como funciona o horário de pico da Pizzaria?',
            r: 'Segue a hora do seu celular, com o jogo aberto. À noite lota; de manhã e de madrugada o movimento é fraco.' },
          { p: 'Quando a Sorveteria vende mais?',
            r: `À tarde, pela hora do seu celular: das ${C.ramos.sorveteria.picoPorHora[0].de}h às ${C.ramos.sorveteria.picoPorHora[0].ate}h chegam ${String(C.ramos.sorveteria.picoPorHora[0].x).replace('.', ',')}× clientes. De noite e de madrugada o movimento cai. Na Chuva ela perde ${pct(1 - C.ramos.sorveteria.chuvaClientes)} dos clientes, mais que os outros ramos.` },
          { p: 'O que tem de diferente no Mercadinho?',
            r: `Prateleira com o dobro do tamanho, mas cada cliente enche o carrinho e tira ${C.ramos.mercadinho.itensPorCliente} itens. Ela esvazia rápido: sem o Estoquista, você perde mais clientes que nos outros ramos.` },
          ...(C.ramos.cafeteria ? [{ p: 'Quando a Cafeteria vende mais?',
            r: `De manhã, pela hora do seu celular: das ${C.ramos.cafeteria.picoPorHora[0].de}h às ${C.ramos.cafeteria.picoPorHora[0].ate}h chegam ${String(C.ramos.cafeteria.picoPorHora[0].x).replace('.', ',')}× clientes; de noite o movimento cai. É o único ramo em que a Chuva <b>traz</b> clientes: ${pct(C.ramos.cafeteria.chuvaClientes - 1)} a mais (café quente!).` }] : []),
          ...(C.ramos.games ? [{ p: 'O que tem de diferente na Loja de games?',
            r: `Poucos clientes, mas o VIP aparece ${String(C.ramos.games.vip).replace('.', ',')}× mais (são os colecionadores). Ela tem um evento só dela, o 🎮 <b>Lançamento</b>, que dura ${tempo(C.eventos.tipos.lancamento.duracaoSeg)} e traz ${pct(C.eventos.tipos.lancamento.clientes - 1)} mais clientes.` }] : []),
          ...(C.ramos.academia ? [{ p: 'O que tem de diferente na Academia?',
            r: `Mensalidades: ${pct(C.ramos.academia.mensalidades)} das vendas automáticas não caem com as pendências (o aluno paga de qualquer jeito). Lota das 6h às 9h e das 18h às 21h, pela hora do seu celular.` }] : []),
          ...(C.ramos.floricultura ? [{ p: 'Quando a Floricultura lota?',
            r: `Nas 💐 <b>Datas das flores</b>, um evento só dela. Nas datas reais (Dia da Mulher, Dia das Mães, Dia dos Namorados e Finados) ele aparece bem mais vezes. A peça dela, a Mesa de buquês, vende na hora quando você toca.` }] : []),
          ...(C.ramos.japones ? [{ p: 'Quando o Restaurante japonês vende mais?',
            r: `No almoço (11h às 14h) e no jantar (19h às 23h), pela hora do seu celular. Cada cliente gasta bem mais que nos outros ramos.` }] : []),
          ...(C.ramos.pousada ? [{ p: 'O que tem de diferente na Pousada?',
            r: `Poucos hóspedes, mas as diárias são caras. E ela rende <b>${C.ramos.pousada.horasForaExtra} h a mais com o jogo fechado</b>: é o ramo de quem joga pouco. Tocar na Recepção traz um hóspede VIP.` }] : []),
          ...(C.ramos.shopping ? [{ p: 'O que tem de diferente no Shopping?',
            r: `Um dos que mais vendem: muito movimento e um 🛍️ <b>Feirão</b> só nos fins de semana. Em troca, o aluguel é caro: as despesas são ${String(C.ramos.shopping.despesas).replace('.', ',')}× as dos outros ramos.` }] : []),
          ...(C.ramos.bar ? [{ p: 'Quando o Bar lota?',
              r: `De noite, das 18h às 2h, e mais ainda na <b>sexta e no sábado</b> (+${pct((C.ramos.bar.porDiaDaSemana[5] || 1) - 1)} de clientes); domingo e segunda são mais fracos. Das 16h às 23h pode rolar o ⚽ <b>Jogo do Brasil na TV</b>, que lota o bar. Tudo pela hora do seu celular.` },
            { p: 'O que é a conta pendurada?',
              r: `Problema que só aparece no Bar: o freguês pendurou e sumiu. Toque em <b>Caderninho</b> e ache o nome de cada freguês que chega antes do tempo acabar (${C.minigames.caderninho.rodadas} rodadas, cada vez mais rápidas). Cada nome achado traz ${pct(C.minigames.caderninho.descontoMaximo / C.minigames.caderninho.rodadas)} do fiado de volta. Deixar de lado perde tudo, mas cada vez cria a resistência <b>${C.problemas.tipos.fiado.resistencia}</b>.` }] : []),
          { p: 'O que são as datas especiais da Loja de roupas?',
            r: `Eventos só dela (${DE.nomes.slice(0, 3).join(', ')}…) que duram ${tempo(DE.duracaoSeg)} e trazem ${pct(DE.clientes - 1)} mais clientes. Nas datas reais (Dia das Mães, dos Namorados, dos Pais, Black Friday e a semana antes do Natal) elas vêm ${DE.dataReal.peso}× mais vezes e trazem ${pct(DE.dataReal.clientes - 1)} mais clientes.` },
        ],
      },
      {
        icone: '🪄', titulo: 'Peças dos ramos',
        perguntas: [
          { p: 'O que é a peça do ramo?',
            r: `Alguns ramos têm uma peça que funciona: ${comPeca.map((r) => `${r.peca.icone} ${r.peca.nome} (${r.nome})`).join(', ')}. Ela pede um toque de vez em quando e tem um poder para ligar no botão verde, ao lado do Frenesi. Tocar é opcional: quem não toca vende igual, quem toca ganha mais.` },
          ...comPeca.map((r) => ({ p: `Como funciona ${/^(Vitrine|Ilha|Cadeira|Moto|Banheira|Máquina)/.test(r.peca.nome) ? 'a' : 'o'} ${r.peca.nome}?`,
            r: `Quando aparecer "${r.peca.frasePedido}", toque na peça: ${efeitoToque(r.peca.toque.bonus, r.peca)}. O poder <b>${r.peca.poder.nome}</b> dura ${tempo(r.peca.poder.duracaoSeg)} (${efeitoPoder(r.peca.poder)}) e recarrega em ${tempo(r.peca.poder.recargaSeg)}.` })),
          { p: 'A peça funciona com o jogo fechado?',
            r: 'Não. Ela só funciona com o jogo aberto; fechado, a loja vende normalmente, como se a peça não existisse. A recarga do poder continua contando com o jogo fechado.' },
        ],
      },
      {
        icone: '⭐', titulo: 'Talentos e conquistas',
        perguntas: [
          { p: 'Para que servem as estrelas?',
            r: 'Elas compram talentos na árvore (aba ⭐ Progresso), que valem para sempre, em todas as lojas.' },
          { p: 'Escolhi errado. Dá para trocar os talentos?',
            r: 'Sim. Na árvore de talentos, toque em <b>↺ Refazer</b>: as estrelas voltam, de graça. Os talentos de começo de loja (caixa e estoque) valem quando você compra, uma vez por loja.' },
          { p: 'Que talentos ajudam a vender a loja mais rápido?',
            r: 'Os do ramo Vendas (vitrine, simpatia, fama, boca a boca), porque aumentam o faturamento em todas as lojas. Talentos de começo ajudam só no início de cada loja.' },
          { p: 'O que fazem os talentos de Equipe e Ofício?',
            r: `<b>👥 Equipe</b> deixa os funcionários mais baratos e melhores: contratação e salário menores, Estoquista mais rápido e Caixa ágil mais forte. <b>🛠️ Ofício</b> reforça o resto: encomendas pagam mais, o toque da peça rende mais, o poder da peça recarrega mais rápido e a dívida é paga mais rápido.` },
          ...(C.maestria ? [{ p: 'O que é a Maestria ♾️?',
            r: `É o talento sem fim: abre quando <b>todos</b> os outros talentos estão completos. Cada nível dá ${pct(C.maestria.bonusVendas)} de vendas e custa uma estrela a mais que o anterior (⭐1, ⭐2, ⭐3…). Assim sempre há onde gastar estrela.` }] : []),
          { p: 'O que as conquistas dão?',
            r: `Há ${conquistas} conquistas, e cada uma dá um bônus permanente. A lista, com o bônus de cada uma, fica na seção Conquistas, mais abaixo na tela.` },
        ],
      },
      {
        icone: '✅', titulo: 'Missões e presente diário',
        perguntas: [
          { p: 'Como funcionam as missões?',
            r: `Você recebe ${C.missoes.porDia} missões, e uma rodada nova chega a cada <b>${C.missoes.renovaHoras} horas</b>. A rodada nova substitui a anterior, terminada ou não. Cumpriu? Toque em Pegar.` },
          { p: 'E as missões da semana?',
            r: `Na aba <b>Semana</b> das missões: ${C.missoesSemana.porSemana} missões maiores, que valem a semana toda e viram na <b>segunda-feira</b>. São para fazer aos poucos, ao longo da semana. Cada uma paga em dinheiro, e o prêmio cresce junto com a loja até você pegar. Fechar as ${C.missoesSemana.porSemana} dá <b>+${C.missoesSemana.estrelas} ⭐</b> para os talentos.` },
          { p: 'O que é o presente diário?',
            r: `Um bônus por abrir o jogo em dias seguidos. Ele cresce até o ${C.bonusDiario.length}º dia seguido; depois disso continua crescendo: cada dia seguido soma mais ${C.bonusDiarioPorDia} minutos de vendas. Se pular um dia, recomeça do zero.` },
        ],
      },
      {
        icone: '🐾', titulo: 'Pets, sons e aparência',
        perguntas: [
          { p: 'Tem música? Como ligo e desligo o som?',
            r: 'Na aba ⚙︎ Ajustes: <b>🔊 Som</b> liga e desliga todos os sons (efeitos, sino da porta, burburinho e chuva) e <b>🎵 Música</b> liga uma musiquinha calma, que começa desligada. No iPhone, o som só toca depois do primeiro toque na tela e respeita a chave de silencioso.' },
          { p: 'Como troco o pet da loja?',
            r: 'Na aba ⚙︎ Ajustes → Pet da loja. Tem gato, cachorro, papagaio, coelho, aquário ou nenhum. Vale para todas as lojas, e dá para dar um nome (ou sortear no 🎲). Os pets são só para enfeitar.' },
          { p: 'O que é o Faísca?',
            r: `Um dragãozinho exclusivo de quem jogou o alfa (o teste com amigos). A cada ${C.faisca.intervaloSeg[0] / 60} a ${C.faisca.intervaloSeg[1] / 60} min (e logo no primeiro minuto, se você ficou ${C.eventos.voltaRapidaMin} min ou mais fora) ele brilha: toque nele e chega um <b>cliente dourado</b>, que paga uns ${C.faisca.douradoMinutos} minutos de vendas (nunca menos que um VIP). E, <b>1 vez por dia</b>, ele espanta um problema antes de chegar. Só funciona com ele escolhido como pet.` },
          { p: 'Tem modo escuro?',
            r: 'Sim! Na aba ⚙︎ Ajustes: <b>Modo escuro</b> escurece o painel e os menus (a loja continua igual). Também tem <b>Letra maior</b> e <b>Menos animação</b>, que tira balanços, piscadas e confetes.' },
        ],
      },
      {
        icone: '💾', titulo: 'Salvar e trocar de celular',
        perguntas: [
          { p: 'O jogo salva sozinho?',
            r: C.nuvem && C.nuvem.url
              ? 'Sim, neste aparelho. Se limpar os dados do navegador, o jogo some junto. Por isso, salve na nuvem ou guarde um backup.'
              : 'Sim, neste aparelho. Se limpar os dados do navegador, o jogo some junto. Por isso, guarde um backup.' },
          ...(C.nuvem && C.nuvem.url ? [
            { p: 'Como salvo na nuvem?',
              r: 'Em ⚙︎ Ajustes → <b>Salvar na nuvem</b>, digite seu e-mail, marque a caixa da política e toque em <b>Enviar código</b>. Chega um código de 6 números no e-mail (veja o spam): digite no jogo e pronto. Daí em diante o jogo salva sozinho a cada poucos minutos, ao fechar e ao vender uma loja. Em outro aparelho, entre com o mesmo e-mail e o progresso volta.' },
            { p: 'Preciso entrar toda vez?',
              r: 'Não. Você entra uma vez só em cada aparelho e depois o jogo entra sozinho. Só pede o código de novo se você tocar em <b>Sair</b> ou se o jogo for apagado do aparelho.' },
            { p: 'E se o aparelho e a nuvem tiverem jogos diferentes?',
              r: 'O jogo mostra os dois lado a lado e você escolhe qual fica. O outro não some: vira uma reserva, que dá para recuperar em ⚙︎ Ajustes → Backup.' },
            { p: 'Como apago minha conta?',
              r: 'Em ⚙︎ Ajustes → Salvar na nuvem, toque em <b>Apagar minha conta</b> e digite APAGAR. Isso apaga seu e-mail, o save da nuvem, o @nome e os amigos. O jogo continua neste aparelho.' },
          ] : []),
          ...(C.nuvem && C.nuvem.url && C.amigos ? [
            { p: 'Como jogo com amigos?',
              r: `Entre na nuvem e escolha seu <b>@nome</b> (3 a 15 letras sem acento, números ou _; errou? a 1ª troca é livre, depois 1 vez a cada 30 dias). Em ⭐ Progresso → 🤝 Amigos, digite o @nome de quem você conhece e toque em <b>Adicionar</b>. Quando a pessoa aceitar, vocês veem a loja um do outro e entram no ranking (lojas vendidas e faturamento).` },
            { p: 'Como funciona o presente dos amigos?',
              r: `Toque em 🎁 ao lado de um amigo: dá para mandar 1 presente por dia para cada amigo. Cada presente que você recebe vale <b>${C.amigos.presenteMin} minutos de vendas</b> da sua loja de agora e entra no caixa quando você abre o jogo. Contam até <b>${C.amigos.presentesPorDia} por dia</b>; os outros chegam como abraço. O presente não conta para a meta da loja.` },
            { p: 'Os amigos veem meu e-mail?',
              r: 'Não. Os amigos veem só o seu @nome e a vitrine da loja (ramo, nome da loja, lojas vendidas, faturamento, título e o visual do dono). Quem não é seu amigo não vê nada. Para tirar alguém, abra a loja da pessoa e toque em <b>Desfazer amizade</b>.' },
          ] : []),
          { p: 'Posso remover o jogo da tela inicial e adicionar de novo?',
            r: '<b>No iPhone, não sem backup:</b> o jogo da tela inicial guarda o progresso só nele, e o iPhone apaga tudo quando você remove o ícone. Antes, vá em ⚙︎ Ajustes → Backup e toque em <b>Copiar</b>. Depois de adicionar de novo, cole em <b>Importar código</b>.' },
          { p: 'Como passo o jogo para outro celular?',
            r: 'Na aba ⚙︎ Ajustes → Backup, toque em <b>Copiar</b> e guarde o código (no WhatsApp, por exemplo). No outro aparelho, cole em <b>Importar código</b>. Também dá para salvar e abrir como arquivo.' },
          { p: 'O jogo não atualizou. E agora?',
            r: 'Feche o jogo e abra de novo. No computador, recarregue com Ctrl+F5.' },
        ],
      },
    ];
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { faq, efeitoToque: textoToque };
  else root.FAQ = { faq, efeitoToque: textoToque };
})(typeof window !== 'undefined' ? window : globalThis);
