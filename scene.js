// Cena animada da loja: só visual, não mexe nas regras do jogo.
// A tela (ui.js) chama cena.atualizar(...) a cada instante e
// cena.evento(...) quando o jogador faz algo.
(function (root) {
  const PELES = ['#f2c9a0', '#e0a979', '#c68a5e', '#8d5a3b', '#f5d6b8', '#6b4430'];
  const LIMITE_GRUPO = 12; // cena lotada: no máximo 1 boneco por 12 clientes
  const CABELOS = ['#3a2a20', '#1f1b18', '#a0522d', '#d9a441', '#6b4a3a', '#9a9a9a', '#c0392b'];
  const ROUPAS = ['#4f7cac', '#c8452f', '#8a6bbf', '#3c9d77', '#e0a03a', '#d86a9a', '#5a5f6e', '#2f8f9d'];
  const ITENS = ['#e8833a', '#4f7cac', '#7fd1a3', '#d8a937', '#c8452f', '#8a6bbf'];
  const PENTEADOS = ['curto', 'franja', 'coque', 'longo', 'cacheado', 'careca'];
  const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
  const CONTORNO = 'rgba(40,28,20,.35)';
  // Produtos na prateleira de cada ramo (a lojinha usa caixinhas e potes)
  const PRODUTOS = {
    loja: null,
    padaria: ['🥖', '🥐', '🍞', '🧁', '🍩', '🥨'],
    oficina: ['🔧', '🔩', '🛞', '⚙️', '🪛', '🛢️'],
    salao: ['💅', '🧴', '💄', '✂️', '🪮', '🧼'],
    pizzaria: ['🍕', '🧀', '🍅', '🌿', '🥤', '🍷'],
    farmacia: ['💊', '🧴', '🩹', '🌡️', '🧼', '🪥'],
    mercadinho: ['🥫', '🧃', '🍎', '🧻', '🥛', '🍫'],
    roupas: ['👕', '👗', '👖', '👟', '🧣', '👜'],
    sorveteria: ['🍦', '🍨', '🧁', '🍫', '🍓', '🥤'],
    petshop: ['🦴', '🥫', '🧸', '🐾', '🧴', '🦮'],
    cafeteria: ['☕', '🥐', '🍰', '🍪', '🧁', '🥤'],
    games: ['🎮', '🕹️', '💿', '🎧', '👾', '🃏'],
    academia: ['🏋️', '🥤', '🧴', '🥊', '🎽', '⏱️'],
    floricultura: ['🌹', '🌻', '🌷', '💐', '🪴', '🌵'],
    japones: ['🍣', '🍙', '🍤', '🍜', '🥢', '🍵'],
    pousada: ['🛏️', '🧳', '🗝️', '🧺', '☕', '🛎️'],
    shopping: ['🛍️', '👟', '📱', '⌚', '🧸', '💍'],
    bar: ['🍺', '🥟', '🍗', '🧀', '🥤', '🍢'],
  };

  // Falas de cada função (balõezinhos)
  const FALAS = {
    recebe: ['Posso ajudar?', 'Fique à vontade!', 'Opa, tudo bem?', 'Seja bem-vindo!'],
    recebeVip: ['Seja muito bem-vindo!', 'Que honra!', 'Por aqui, por favor!'],
    promo: ['Esse tá em promoção!', 'Leva dois!', 'Chegou hoje!'],
    cobra: ['Débito ou crédito?', 'Vai querer sacola?', 'Obrigado, volte sempre!', 'CPF na nota?'],
    repoe: ['Repondo!', 'Chegou mercadoria!', 'Já vai!'],
    acabou: ['Acabou! Já vai!', 'Tá acabando!'],
    desiste: ['Não tem o que eu queria…', 'Hmm, depois eu volto.'],
    vazia: ['Ih, acabou!', 'Cadê as coisas?'],
    frenesi: ['Calma, gente!', 'Um de cada vez!', 'Que movimento!'],
    cheia: ['Tá cheia!', 'Já tá lotada!'],
  };
  // Frases a mais em alguns ramos (somadas às de cima quando a loja é daquele ramo)
  const FALAS_RAMO = {
    mercadinho: { promo: ['Leve 3, pague 2!', 'Tudo fresquinho!'], cobra: ['Quer sacolinha?', 'Vai no débito?'], repoe: ['Chegou o caminhão!'] },
    roupas: { promo: ['Ficou lindo!', 'Tem no seu tamanho!'], recebe: ['Quer provar alguma peça?'], cobra: ['Quer embrulhar pra presente?'] },
    sorveteria: { promo: ['Prova esse sabor!', 'Hoje tem cobertura dupla!'], recebe: ['Casquinha ou copinho?'], cobra: ['Quer mais uma bola?'] },
    petshop: { promo: ['Ração nova chegou!', 'Banho com perfume!'], recebe: ['Que fofura!', 'Como ele se chama?'], cobra: ['Ele vai sair cheiroso!'] },
    cafeteria: { promo: ['Pão de queijo saindo!', 'Prova o bolo de hoje!'], recebe: ['Bom dia! Cafezinho?', 'Pingado ou espresso?'], cobra: ['Vai querer pra viagem?'] },
    games: { promo: ['Lançamento chegou!', 'Edição de colecionador!'], recebe: ['Fala, gamer!', 'Procurando algum jogo?'], cobra: ['Quer a garantia estendida?'] },
    academia: { promo: ['Plano anual com desconto!', 'Aula de spinning às 19h!'], recebe: ['Bora treinar!', 'Hoje é dia de perna!'], cobra: ['Mensalidade em dia!', 'Débito automático?'] },
    floricultura: { promo: ['Rosas fresquinhas!', 'Monto um buquê pra você!'], recebe: ['É pra presente?', 'Qual a ocasião?'], cobra: ['Quer cartãozinho?', 'Entrego hoje mesmo!'] },
    japones: { promo: ['Rodízio liberado!', 'Temaki saindo!'], recebe: ['Irasshaimase!', 'Mesa pra quantos?'], cobra: ['Mais um shoyu?', 'Volte sempre!'] },
    pousada: { promo: ['Café da manhã incluso!', 'Quarto com vista pro mar!'], recebe: ['Fez reserva?', 'Bem-vindo à pousada!'], cobra: ['Check-out até meio-dia!', 'Boa estadia!'] },
    bar: { promo: ['Desce mais uma?', 'Vai uma porção?', 'Tá saindo o pastel!'], recebe: ['Mesa pra quantos?', 'Chegou gelada!'], cobra: ['Pendura aí, Zé?', 'Volte sempre, freguês!'] },
    shopping: { promo: ['Liquidação no 2º piso!', 'Tudo com 50% off!'], recebe: ['Bem-vindo ao shopping!', 'Procura alguma loja?'], cobra: ['Ticket do estacionamento?', 'Parcela em 10x!'] },
  };
  const FALAS_BASE = JSON.parse(JSON.stringify(FALAS));
  function falasDoRamo(ramo) {
    const extra = FALAS_RAMO[ramo] || {};
    for (const k of Object.keys(FALAS_BASE)) FALAS[k] = FALAS_BASE[k].concat(extra[k] || []);
  }
  // Peça de cada ramo: o desenho dentro da caixinha .peca (o motor decide quando ela pede toque)
  const PECAS_ARTE = {
    vitrine: '<div class="olhando">🧍</div><div class="estrado"></div><div class="manequim"><span>👗</span><i class="haste"></i><i class="pe"></i></div>',
    forno: '<div class="boca"><i class="fogo"></i><span class="paes">🍞🍞</span></div><div class="chamine"></div>',
    ilha: '<div class="cestos"><span>🏷️</span><span>🍎</span><span>🥫</span><span>🧃</span></div><div class="base"></div><i class="pezinho p1"></i><i class="pezinho p2"></i>',
    provador: '<div class="cortina c1"></div><div class="cortina c2"></div><div class="pes">👟</div><div class="placa-prov">PROVADOR</div>',
    elevador: '<div class="coluna k1"></div><div class="coluna k2"></div><div class="plataforma"></div><div class="carro">🚗</div><div class="brilho">✨</div>',
    cadeira: '<div class="espelho"><span class="brilho">✨</span></div><div class="bancada"></div><div class="cadeira-salao"><i class="encosto"></i><i class="assento"></i><i class="braco"></i><i class="haste"></i><i class="base"></i></div>',
    moto: '<div class="moto-corpo">🛵</div><div class="caixa-pizza">🍕</div>',
    sabores: '<div class="vitrine-sorvete"><span class="pote p1"></span><span class="pote p2"></span><span class="pote p3"></span><span class="pote p4"></span></div><div class="cobertura"></div><div class="casquinha">🍦</div><div class="placa-sab">SABORES</div>',
    banheira: '<div class="espuma"><i></i><i></i><i></i></div><div class="cao">🐕</div><div class="banheira-corpo"></div><i class="pe-b b1"></i><i class="pe-b b2"></i><div class="limpo">✨🐕✨</div>',
    espresso: '<div class="placa-cafe">CAFÉ</div><div class="maquina"><i class="bico"></i><i class="xicara"></i><i class="botao b1"></i><i class="botao b2"></i></div><div class="vapor"><i></i><i></i><i></i></div><div class="balcao-cafe"></div>',
    fliperama: '<div class="arcade"><div class="tela"><span class="nave">👾</span><span class="recorde">RECORDE!</span></div><div class="painel"><i class="manche"></i><i class="bt b1"></i><i class="bt b2"></i></div><div class="base-arc"></div></div>',
    esteira: '<div class="painel-est"><span class="km">0 km</span><span class="forte">💪</span></div><div class="corrimao"></div><div class="corredor">🏃</div><div class="lona"></div>',
    buque: '<div class="mesa-flor"></div><div class="vaso">🪴</div><div class="buque-pronto">💐</div><div class="laco"></div>',
    sushi: '<div class="placa-sushi">寿司</div><div class="trilha"><span>🍣</span><span>🍙</span><span>🍤</span><span>🍣</span></div><div class="balcao-jp"></div>',
    recepcao: '<div class="placa-rec2">RECEPÇÃO</div><div class="chaves"><i></i><i></i><i></i></div><div class="balcao-pou"><span class="sino">🛎️</span></div><div class="mala">🧳</div>',
    telao: '<div class="painel-telao"><div class="tela-telao"><span class="anuncio">🛍️ NOVIDADES</span><span class="liquida">LIQUIDAÇÃO<b>−50%</b></span></div></div><i class="poste"></i><i class="pe-telao"></i>',
    chopeira: '<div class="torre"><i class="cabeca"></i><i class="bica b1"></i><i class="bica b2"></i><i class="alavanca a1"></i><i class="alavanca a2"></i></div><div class="tulipa"><i class="espuma"></i></div><div class="transborda"><i></i><i></i><i></i></div><div class="balcao-chope"><i class="azulejo-chope"></i></div>',
    balcao: '<div class="tampo"></div><div class="frascos">💊🧴💊</div><div class="receita">📄</div><div class="placa-rec">RECEITAS</div>',
  };

  // TV do Bar fora do dia de jogo: programas sorteados (nada de canal ou programa de verdade)
  const PROGRAMAS_TV = [
    ['💔', 'NOVELA', '#d86a9a', '#8a3b6b'], ['📰', 'PLANTÃO', '#1f4f9c', '#0d2a5c'], ['⛅', 'TEMPO', '#4fa3d9', '#2b6ea3'],
    ['🦖', 'DESENHO', '#7cc46a', '#3a8a3e'], ['🍳', 'CULINÁRIA', '#f0a35a', '#b8612a'], ['🏎️', 'CORRIDA', '#5a5f6e', '#2a2d36'],
    ['🎶', 'PAGODE', '#e0a03a', '#a0601a'], ['🏐', 'VÔLEI', '#2f8f9d', '#1a5a66'], ['🎤', 'AUDITÓRIO', '#8a6bbf', '#4f3a80'],
    ['🐟', 'PESCARIA', '#3c9d77', '#1f5f47'],
  ];

  // Cumprimento conforme a hora do relógio
  function saudacao() {
    const h = new Date().getHours();
    if (document.querySelector('.cena.natal') && Math.random() < 0.6) return new Date().getDate() <= 25 ? 'Feliz Natal!' : 'Boas festas!';
    return h >= 5 && h < 12 ? 'Bom dia!' : h >= 12 && h < 18 ? 'Boa tarde!' : 'Boa noite!';
  }

  // Cabelo: o que fica atrás da cabeça e o que fica por cima
  function cabelo(c) {
    const k = c.cabelo;
    switch (c.penteado) {
      case 'longo': return {
        atras: `<path d="M8.5 15 q0 -12 11.5 -12 t11.5 12 v16 q-3 3 -6 0 v-12 h-11 v12 q-3 3 -6 0z" fill="${k}"/>`,
        frente: `<path d="M9.5 14 a10.5 10.5 0 0 1 21 0 q-5 -6 -12 -3 q-5 2 -9 3z" fill="${k}"/>`,
      };
      case 'coque': return {
        atras: `<circle cx="13" cy="5.5" r="5" fill="${k}"/>`,
        frente: `<path d="M9.5 14 a10.5 10.5 0 0 1 21 0 q-3 -4 -10.5 -4 t-10.5 4z" fill="${k}"/>`,
      };
      case 'cacheado': return {
        atras: '',
        frente: `<g fill="${k}"><circle cx="12" cy="9" r="4.6"/><circle cx="17" cy="5.6" r="4.6"/><circle cx="23" cy="5.4" r="4.6"/><circle cx="28" cy="8.6" r="4.4"/><circle cx="10" cy="14" r="3.6"/></g>`,
      };
      case 'franja': return {
        atras: '',
        frente: `<path d="M9.5 15 a10.5 10.5 0 0 1 21 -2 q-6 -5 -13 -1 q-4 1 -8 3z" fill="${k}"/>`,
      };
      case 'careca': return { atras: '', frente: `<path d="M9.6 13 q1 -3 3.5 -4.4 q-1.6 3 -1.2 6z" fill="${k}"/>` };
      default: return {
        atras: '',
        frente: `<path d="M9.5 14 a10.5 10.5 0 0 1 21 0 q-3 -4 -10.5 -4 t-10.5 4z" fill="${k}"/>`,
      };
    }
  }

  // Gorro de Natal: faixa e pompom de algodão, ponta caída para trás. (x, y) = meio da faixa; e = escala
  const gorro = (x, y, e, giro) => `<g class="gorro-natal" transform="translate(${x} ${y}) rotate(${giro || 0}) scale(${e})">
    <path d="M-9.5 0 q1 -11 10 -11.5 q8 0 9 11.5z" fill="#d3312b" stroke="${CONTORNO}" stroke-width=".7"/>
    <path d="M3 -11.3 q-11 -4 -16 5 q4 -1.6 7 -1 q2 -3 9 -4z" fill="#b92620" stroke="${CONTORNO}" stroke-width=".6"/>
    <circle cx="-13.2" cy="-5.2" r="2.7" fill="#fff" stroke="${CONTORNO}" stroke-width=".5"/>
    <rect x="-11.3" y="-2.3" width="22.6" height="4.8" rx="2.4" fill="#fff" stroke="${CONTORNO}" stroke-width=".5"/></g>`;
  // Onde o gorro fica na cabeça de cada pet (o peixe e o Faísca ficam sem)
  const GORRO_PET = { gato: [35, 7, .52], cachorro: [35, 6.5, .58], papagaio: [15.5, 4.8, .5, -6], coelho: [22, 8.6, .42], raposa: [36.8, 8, .5],
    astronauta: [35, 5, .62], coruja: [15, 5.2, .68], tartaruga: [37, 11.3, .34, 8] };
  const comGorro = (svg, tipo) => (GORRO_PET[tipo] ? svg.replace(/(<g class="cabeca">[\s\S]*)(<\/svg>)/, (_, a, b) => {
    // entra no fim da cabeça, para acompanhar a animação dela
    let n = 0, i = 0; const re = /<g[ >]|<\/g>/g; let m;
    while ((m = re.exec(a))) { n += m[0] === '</g>' ? -1 : 1; if (!n) { i = m.index; break; } }
    return a.slice(0, i) + gorro(...GORRO_PET[tipo]) + a.slice(i) + b;
  }) : svg);

  const ARVORE = `<svg viewBox="0 0 46 72" width="46" height="72" aria-hidden="true">
    <rect x="20" y="58" width="6" height="8" fill="#7a4c2c"/><path d="M14 63 h18 l-2 8 h-14z" fill="#c8452f" stroke="${CONTORNO}" stroke-width=".6"/>
    <path d="M23 34 l19 25 q-19 6 -38 0z" fill="#1f6b3f" stroke="${CONTORNO}" stroke-width=".6"/>
    <path d="M23 21 l15 21 q-15 5 -30 0z" fill="#27804c" stroke="${CONTORNO}" stroke-width=".6"/>
    <path d="M23 9 l11 17 q-11 4 -22 0z" fill="#309459" stroke="${CONTORNO}" stroke-width=".6"/>
    <path d="M13 25 q9 5 19 -1 M10 41 q12 6 26 -1 M7 57 q15 6 32 -1" fill="none" stroke="#f2c230" stroke-width="1.3"/>
    <g class="bolas a"><circle cx="17" cy="33" r="2.2" fill="#e2453c"/><circle cx="30" cy="48" r="2.4" fill="#ffd54a"/><circle cx="24" cy="18" r="1.8" fill="#5bc0eb"/><circle cx="12" cy="52" r="2.2" fill="#5bc0eb"/></g>
    <g class="bolas b"><circle cx="29" cy="35" r="2.2" fill="#5bc0eb"/><circle cx="19" cy="48" r="2.4" fill="#e2453c"/><circle cx="27" cy="26" r="1.7" fill="#ffd54a"/><circle cx="35" cy="55" r="2.2" fill="#e2453c"/></g>
    <path class="estrela-topo" d="M23 1 l2.3 5 5.4 .6 -4 3.7 1.1 5.4 -4.8 -2.7 -4.8 2.7 1.1 -5.4 -4 -3.7 5.4 -.6z" fill="#ffd54a" stroke="#c9930f" stroke-width=".6"/></svg>`;
  const PRESENTES = `<svg viewBox="0 0 30 16" width="30" height="16" aria-hidden="true">
    <rect x="1" y="6" width="12" height="9.5" rx="1" fill="#4f7cac" stroke="${CONTORNO}" stroke-width=".6"/><path d="M7 6 v9.5 M1 10.4 h12" stroke="#fff3c4" stroke-width="1.6"/><path d="M7 6 q-4 -4 -3 -1 q1 1.4 3 1 q4 -4 3 -1 q-1 1.4 -3 1z" fill="#fff3c4"/>
    <rect x="15" y="8" width="14" height="7.5" rx="1" fill="#d3312b" stroke="${CONTORNO}" stroke-width=".6"/><path d="M22 8 v7.5" stroke="#8fe0a8" stroke-width="1.8"/><path d="M22 8 q-4 -4 -3 -1 q1 1.4 3 1 q4 -4 3 -1 q-1 1.4 -3 1z" fill="#8fe0a8"/></svg>`;
  const GUIRLANDA = `<svg viewBox="0 0 30 34" width="28" height="32" aria-hidden="true"><circle cx="15" cy="15" r="10" fill="none" stroke="#1f6b3f" stroke-width="6.5"/>
    <circle cx="15" cy="15" r="10" fill="none" stroke="#3aa564" stroke-width="5" stroke-dasharray="2.4 2"/>
    <g fill="#e2453c"><circle cx="7" cy="9" r="1.7"/><circle cx="23" cy="9" r="1.7"/><circle cx="5.5" cy="18" r="1.7"/><circle cx="24.5" cy="18" r="1.7"/><circle cx="15" cy="5" r="1.7"/></g>
    <path d="M15 25 l-7 -4.5 v8z M15 25 l7 -4.5 v8z M14 26 l-3.5 7 l3 -.6z M16 26 l3.5 7 l-3 -.6z" fill="#d3312b" stroke="${CONTORNO}" stroke-width=".5"/><circle cx="15" cy="25" r="2" fill="#b92620"/></svg>`;

  function svgBoneco(c) {
    const h = cabelo(c);
    return `<svg viewBox="0 0 40 72" width="40" height="72" aria-hidden="true">
      <g class="perna p1"><rect x="14" y="47" width="5.5" height="19" rx="2.7" fill="${c.calca}" stroke="${CONTORNO}" stroke-width=".6"/><rect x="13" y="63" width="8.5" height="4.2" rx="2.1" fill="#2a2522"/></g>
      <g class="perna p2"><rect x="20.5" y="47" width="5.5" height="19" rx="2.7" fill="${c.calca}" stroke="${CONTORNO}" stroke-width=".6"/><rect x="20" y="63" width="8.5" height="4.2" rx="2.1" fill="#2a2522"/></g>
      ${h.atras}
      <path d="M10 33 q0 -7 7 -7 h6 q7 0 7 7 v13 q0 5 -5 5 h-10 q-5 0 -5 -5z" fill="${c.roupa}" stroke="${CONTORNO}" stroke-width=".7"/>
      <path d="M16 26.4 l4 4 l4 -4" fill="none" stroke="${c.gola || 'rgba(255,255,255,.55)'}" stroke-width="${c.gola ? 2 : 1.2}" stroke-linecap="round"/>
      ${c.terno ? `<path d="M16 26.4 l4 7 l4 -7z" fill="#fffdf8"/><path d="M19.1 28.4 h1.8 l.9 9.5 l-1.8 2.2 l-1.8 -2.2z" fill="#b3262c"/><path d="M14.6 27 l5.4 9 M25.4 27 l-5.4 9" stroke="#1d2029" stroke-width="1.6" stroke-linecap="round"/>` : ''}
      ${c.florida ? `<g class="flores">${[[13.5, 31], [22, 30], [26.5, 37.5], [16, 39], [23, 45], [12.5, 45.5]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="1.4" cx="0" cy="-1.5" fill="#fff6e0"/><circle r="1.4" cx="1.5" cy="0" fill="#fff6e0"/><circle r="1.4" cx="0" cy="1.5" fill="#fff6e0"/><circle r="1.4" cx="-1.5" cy="0" fill="#fff6e0"/><circle r="1" fill="#f2b632"/></g>`).join('')}<path d="M10.5 36 q3 -2 4 1 M27 31 q2 2 1 4" stroke="#3c9d57" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>` : ''}
      ${c.avental ? `<path d="M13 33 h14 v13 a4 4 0 0 1 -4 4 h-6 a4 4 0 0 1 -4 -4z" fill="#fffdf8" stroke="${CONTORNO}" stroke-width=".5"/><rect x="16" y="39" width="8" height="5" rx="1.5" fill="none" stroke="${c.roupa}" stroke-width=".9"/><g class="pano"><path d="M25 26.5 q4 .5 5 4 l-1.5 7 l-3.2 -.6z" fill="#fffdf8" stroke="${CONTORNO}" stroke-width=".4"/><path d="M26.6 28.5 l3 .9 M26 31.5 l3 .9" stroke="#2c5fb3" stroke-width=".8"/></g>` : ''}
      <g class="sacola"><rect x="27" y="40" width="10" height="11" rx="2" fill="#d8a937" stroke="#a37b1f" stroke-width=".7"/><path d="M29.5 40 v-3 a2.5 2.5 0 0 1 5 0 v3" stroke="#a37b1f" stroke-width="1.4" fill="none"/></g>
      <g class="braco"><rect x="26" y="28" width="5.5" height="16" rx="2.7" fill="${c.roupa}" stroke="${CONTORNO}" stroke-width=".6"/><circle cx="28.7" cy="44" r="3" fill="${c.pele}"/></g>
      <rect x="17.5" y="22" width="5" height="5" fill="${c.pele}"/>
      <circle cx="20" cy="15" r="10.5" fill="${c.pele}" stroke="${CONTORNO}" stroke-width=".7"/>
      <ellipse cx="10.4" cy="16" rx="1.8" ry="2.4" fill="${c.pele}" stroke="${CONTORNO}" stroke-width=".5"/>
      ${h.frente}
      ${c.chapeu === 'palha' ? `<g class="chapeu-palha"><ellipse cx="20" cy="8.6" rx="15" ry="3.2" fill="#e8c56a" stroke="#a9832f" stroke-width=".6"/><path d="M12.5 8.6 q0 -7.2 7.5 -7.2 q7.5 0 7.5 7.2z" fill="#efcf7a" stroke="#a9832f" stroke-width=".6"/><path d="M12.7 7 h14.6" stroke="#c8452f" stroke-width="1.8"/><path d="M8 9.5 l3 .6 M32 9.5 l-3 .6 M15 4.5 l1.5 1 M24 4 l-1 1.3" stroke="#a9832f" stroke-width=".5"/></g>` : ''}
      ${c.chapeu === 'coroa' ? `<g class="coroa-dono"><path d="M11 10.5 l1.2 -8 l4.2 4.4 l3.6 -6.4 l3.6 6.4 l4.2 -4.4 l1.2 8z" fill="#f2c230" stroke="#a37b1f" stroke-width=".7" stroke-linejoin="round"/><rect x="11" y="8.6" width="18" height="2.6" rx="1" fill="#e0a91f" stroke="#a37b1f" stroke-width=".5"/><circle cx="20" cy="4.4" r="1.2" fill="#d9443b"/><circle cx="14.2" cy="9.9" r=".9" fill="#2f8f9d"/><circle cx="20" cy="9.9" r=".9" fill="#d9443b"/><circle cx="25.8" cy="9.9" r=".9" fill="#2f8f9d"/></g>` : ''}
      ${c.natal && !['palha', 'coroa'].includes(c.chapeu) ? gorro(20.2, 9, 1) : c.bone ? `<path d="M9 11 a11 9 0 0 1 22 0z" fill="${c.bone}" stroke="${CONTORNO}" stroke-width=".6"/><rect x="24" y="9.5" width="10" height="3" rx="1.5" fill="${c.bone}"/>` : ''}
      ${c.oculos ? `<g fill="none" stroke="#2a2522" stroke-width=".9"><circle cx="21.5" cy="15.5" r="2.6"/><circle cx="27.4" cy="15.5" r="2.6"/><path d="M24.1 15.5 h0.7"/></g>` : ''}
      ${c.escuros ? `<g class="escuros"><path d="M17.6 13.6 h7.4 v2.2 q0 2.4 -3.7 2.4 q-3.7 0 -3.7 -2.4z M24.4 13.6 h6.2 v2.2 q0 2.4 -3.1 2.4 q-3.1 0 -3.1 -2.4z" fill="#111"/><path d="M11 14.6 h6.8 M24.6 14 h.4" stroke="#111" stroke-width="1"/><path d="M19 14.6 l1.6 0" stroke="rgba(255,255,255,.6)" stroke-width=".7" stroke-linecap="round"/></g>` : ''}
      ${c.colete ? `<path d="M11.5 32 q0 -5 5 -5.6 l3.5 6 l3.5 -6 q5 .6 5 5.6 v13 q0 4 -4 4 h-9 q-4 0 -4 -4z" fill="${c.colete}" stroke="${CONTORNO}" stroke-width=".6"/><path d="M12.5 41 h15" stroke="#fff3a0" stroke-width="1.6"/>` : ''}
      ${c.panfletos ? `<g class="panfletos"><rect x="27" y="38" width="9" height="11" rx="1" fill="#fff" stroke="#c9c2b4" stroke-width=".6" transform="rotate(-12 31 43)"/><rect x="28.5" y="40.5" width="6" height="2" fill="#d9443b" transform="rotate(-12 31 43)"/></g>` : ''}
      ${c.corrente ? `<path d="M15.5 27 q4.5 6.5 9 0" fill="none" stroke="#f2c230" stroke-width="1.4"/><circle cx="20" cy="31.6" r="1.6" fill="#f2c230"/>` : ''}
      <g class="olhos"><ellipse cx="21.5" cy="15.6" rx="1.3" ry="1.7" fill="#2a2522"/><ellipse cx="27.2" cy="15.6" rx="1.3" ry="1.7" fill="#2a2522"/>
        <circle cx="21.9" cy="15" r=".45" fill="#fff"/><circle cx="27.6" cy="15" r=".45" fill="#fff"/></g>
      <path class="sobrancelha" d="M20 12.2 q1.6 -1 3 -.2 M25.8 12 q1.6 -.8 3 .2" stroke="${c.cabelo}" stroke-width=".9" fill="none" stroke-linecap="round"/>
      <path class="boca feliz" d="M21.5 20 q3 2.6 5.5 0" stroke="#2a2522" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path class="boca triste" d="M21.5 21.5 q3 -2.4 5.5 0" stroke="#2a2522" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="29" cy="19" r="1.8" fill="#f08a8a" opacity=".45"/><circle cx="18.6" cy="19" r="1.5" fill="#f08a8a" opacity=".35"/>
    </svg>`;
  }

  // Itens da loja personalizada (6.10), no traço da cena
  const SVG_LOJA = {
    samambaia: `<svg viewBox="0 0 28 26" width="28" height="26" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M14 15 q-9 -2 -12 4" stroke="#3c8f4a" stroke-width="2"/><path d="M14 15 q9 -2 12 4" stroke="#3c8f4a" stroke-width="2"/><path d="M14 15 q-6 -8 -11 -7" stroke="#4fa85a" stroke-width="2"/><path d="M14 15 q6 -8 11 -7" stroke="#4fa85a" stroke-width="2"/><path d="M14 15 v-12" stroke="#5bb865" stroke-width="2"/><path d="M14 15 q-3 -9 -6 -11 M14 15 q3 -9 6 -11" stroke="#3c8f4a" stroke-width="1.6"/></g><path d="M8 15 h12 l-1.6 9 a1.5 1.5 0 0 1 -1.5 1.2 h-5.8 a1.5 1.5 0 0 1 -1.5 -1.2z" fill="#c9673a" stroke="#7a3c1f" stroke-width=".6"/><rect x="7.4" y="14" width="13.2" height="2.6" rx="1" fill="#d97a48" stroke="#7a3c1f" stroke-width=".5"/></svg>`,
    sorte: `<svg viewBox="0 0 22 24" width="22" height="24" aria-hidden="true"><ellipse cx="11" cy="17" rx="7.5" ry="6.5" fill="#fffdf8" stroke="#3a2a20" stroke-width=".7"/><circle cx="11" cy="9" r="6.5" fill="#fffdf8" stroke="#3a2a20" stroke-width=".7"/><path d="M5.6 6 l.6 -5 l3.6 3.4 M16.4 6 l-.6 -5 l-3.6 3.4" fill="#fffdf8" stroke="#3a2a20" stroke-width=".7" stroke-linejoin="round"/><path d="M6.6 3 l.3 -1.6 l1.5 1.4z M15.4 3 l-.3 -1.6 l-1.5 1.4z" fill="#f08a8a"/><path d="M8 8.6 q1 1 2 0 M12 8.6 q1 1 2 0" stroke="#2a2522" stroke-width=".7" fill="none" stroke-linecap="round"/><path d="M10.3 11 q.7 .7 1.4 0" stroke="#2a2522" stroke-width=".6" fill="none"/><circle cx="7" cy="10.5" r=".9" fill="#f08a8a" opacity=".6"/><circle cx="15" cy="10.5" r=".9" fill="#f08a8a" opacity=".6"/><path d="M5 14.5 h12" stroke="#c8452f" stroke-width="1.6"/><circle cx="11" cy="16.4" r="1.4" fill="#f2c230" stroke="#a37b1f" stroke-width=".4"/><ellipse cx="11" cy="20.5" rx="3" ry="2.2" fill="#f2c230" stroke="#a37b1f" stroke-width=".5"/><g class="patinha"><path d="M16.5 15 q3.5 -1 3.6 -6" stroke="#3a2a20" stroke-width="3.6" stroke-linecap="round" fill="none"/><path d="M16.5 15 q3.5 -1 3.6 -6" stroke="#fffdf8" stroke-width="2.4" stroke-linecap="round" fill="none"/></g></svg>`,
    trofeu: `<svg viewBox="0 0 20 24" width="20" height="24" aria-hidden="true"><path d="M5 3 h10 v5 a5 5 0 0 1 -10 0z" fill="#f2c230" stroke="#a37b1f" stroke-width=".7"/><path d="M5 4.5 h-2.6 q-.4 5 3.2 5.6 M15 4.5 h2.6 q.4 5 -3.2 5.6" fill="none" stroke="#a37b1f" stroke-width="1.1"/><path d="M8.6 12.6 h2.8 v4.2 h-2.8z" fill="#e0a91f" stroke="#a37b1f" stroke-width=".5"/><rect x="5.5" y="16.6" width="9" height="3" rx=".8" fill="#e0a91f" stroke="#a37b1f" stroke-width=".5"/><rect x="4.5" y="19.4" width="11" height="3.4" rx="1" fill="#6b4430" stroke="#3a2a20" stroke-width=".5"/><path d="M7 5 v3" stroke="#fff6c8" stroke-width="1.2" stroke-linecap="round"/><path d="M10 6.2 l.8 1.6 l1.7 .2 l-1.3 1.1 l.4 1.7 l-1.6 -.9 l-1.6 .9 l.4 -1.7 l-1.3 -1.1 l1.7 -.2z" fill="#fff6c8"/></svg>`,
    paisagem: `<svg viewBox="0 0 26 20" width="26" height="20" aria-hidden="true"><rect x=".8" y=".8" width="24.4" height="18.4" rx="1.2" fill="#8a5a36" stroke="#5b3a22" stroke-width=".6"/><rect x="3" y="3" width="20" height="14" fill="#bfe3f2"/><circle cx="18" cy="6.6" r="2" fill="#f2c230"/><path d="M3 17 l6 -8 l4 5 l3 -3 l7 6z" fill="#4f8f5a"/><path d="M3 17 l6 -8 l2 2.6 l-3 4.4z" fill="#3c7a48"/></svg>`,
    dourado: `<svg viewBox="0 0 26 22" width="26" height="22" aria-hidden="true"><rect x=".6" y=".6" width="24.8" height="20.8" rx="2" fill="#f2c230" stroke="#a37b1f" stroke-width=".8"/><rect x="2.4" y="2.4" width="21.2" height="17.2" rx="1" fill="none" stroke="#fff1a8" stroke-width=".7"/><rect x="4" y="4" width="18" height="14" fill="#3b2a45"/><circle cx="13" cy="13" r="5.5" fill="#f08a3a"/><path d="M4 14.6 h18 v3.4 h-18z" fill="#2c6b8a"/><path d="M6 16 h4 M14 16.6 h5" stroke="#ffd27a" stroke-width=".6"/><circle cx="1.6" cy="1.6" r="1.4" fill="#e0a91f"/><circle cx="24.4" cy="1.6" r="1.4" fill="#e0a91f"/><circle cx="1.6" cy="20.4" r="1.4" fill="#e0a91f"/><circle cx="24.4" cy="20.4" r="1.4" fill="#e0a91f"/></svg>`,
  };

  // Dono personalizado (6.10): escolhas de s.settings.visual.dono viram as cores do boneco
  function coresDono(v) {
    const d = (v && v.dono) || {};
    return { pele: d.pele || PELES[0], cabelo: d.cabelo || CABELOS[0], penteado: d.corte || 'curto',
      roupa: d.roupa === 'terno' ? '#2b2f3a' : d.camisa || '#2d5a43', calca: '#3b3b4a',
      avental: !d.roupa || d.roupa === 'avental', terno: d.roupa === 'terno', florida: d.roupa === 'florida',
      bone: !d.chapeu || d.chapeu === 'bone' ? '#e8833a' : null, chapeu: d.chapeu,
      oculos: d.oculos === 'grau', escuros: d.oculos === 'escuros', corrente: d.acessorio === 'corrente', dono: true };
  }

  const svgGato = `<svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true">
    <path class="rabo" d="M8 22 q-7 -2 -5 -10 q1 -3 3 -1 q-2 6 3 8z" fill="#e39a4f" stroke="rgba(60,30,10,.4)" stroke-width=".6"/>
    <ellipse cx="20" cy="21" rx="12" ry="7" fill="#e39a4f" stroke="rgba(60,30,10,.4)" stroke-width=".6"/>
    <path d="M14 15 q2 3 0 8 M19 14 q2 3 0 9 M24 14.5 q2 3 0 8" stroke="#c97a33" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <g class="patas"><rect x="11" y="24" width="4" height="6" rx="2" fill="#e39a4f"/><rect x="25" y="24" width="4" height="6" rx="2" fill="#e39a4f"/></g>
    <g class="cabeca">
      <path d="M28 10 l1.5 -7 l4.5 5z M36 8 l4.5 -5 l1 7.5z" fill="#e39a4f" stroke="rgba(60,30,10,.4)" stroke-width=".6"/>
      <circle cx="35" cy="13" r="7.2" fill="#e39a4f" stroke="rgba(60,30,10,.4)" stroke-width=".6"/>
      <g class="olho-aberto"><ellipse cx="32.6" cy="12.5" rx="1.1" ry="1.6" fill="#2a2522"/><ellipse cx="37.6" cy="12.5" rx="1.1" ry="1.6" fill="#2a2522"/></g>
      <path class="olho-fechado" d="M31.3 12.8 q1.3 1 2.6 0 M36.3 12.8 q1.3 1 2.6 0" stroke="#2a2522" stroke-width=".9" fill="none" stroke-linecap="round"/>
      <path d="M34.3 15.4 h1.4 l-.7 .9z" fill="#c25b5b"/>
      <path d="M29 15.5 h-4 M29 16.8 h-4 M41 15.5 h4 M41 16.8 h4" stroke="rgba(60,30,10,.45)" stroke-width=".5"/>
    </g>
  </svg>`;

  class Boneco {
    constructor(cena, opts) {
      this.cena = cena;
      this.x = opts.x;
      this.vel = opts.vel || 55; // px por segundo
      this.alvo = null;
      this.el = document.createElement('div');
      this.el.className = 'boneco ' + (opts.classe || '');
      // No Natal a equipe toda usa gorro, e metade dos clientes também
      const natal = cena.natal && !/vip/.test(opts.classe) && (/funcionario/.test(opts.classe) || Math.random() < 0.5);
      this.el.innerHTML = `<div class="sombra"></div><div class="balao"></div><div class="corpo">${svgBoneco({ ...opts.cores, natal })}</div>`;
      // cada um pisca e respira no seu tempo
      this.el.style.setProperty('--atraso', (-Math.random() * 5).toFixed(2) + 's');
      cena.camadas[opts.camada].appendChild(this.el);
      this.desenhar();
    }
    irPara(x, aoChegar) {
      this.alvo = x; this.aoChegar = aoChegar;
      this.el.classList.add('anda');
      this.olharPara(x > this.x ? 'dir' : 'esq');
    }
    olharPara(lado) { this.el.classList.toggle('esq', lado === 'esq'); }
    passo(dt) {
      if (this.alvo == null) return;
      const dx = this.alvo - this.x, d = this.vel * dt;
      if (Math.abs(dx) <= d) {
        this.x = this.alvo; this.alvo = null;
        this.el.classList.remove('anda');
        const cb = this.aoChegar; this.aoChegar = null;
        if (cb) cb();
      } else this.x += Math.sign(dx) * d;
      this.desenhar();
    }
    desenhar() { this.el.style.transform = `translateX(${this.x - 20}px)`; }
    trabalhar(ms, aoTerminar) {
      this.el.classList.add('trabalha');
      clearTimeout(this.tTrab);
      this.tTrab = setTimeout(() => { this.el.classList.remove('trabalha'); if (aoTerminar) aoTerminar(); }, ms);
    }
    emote(txt, ms) {
      const b = this.el.querySelector('.balao');
      b.textContent = txt;
      b.classList.toggle('fala', [...txt].length > 2); // frase: letra menor que a dos emojis
      b.classList.remove('mostra'); void b.offsetWidth; b.classList.add('mostra');
      clearTimeout(this.tEmote);
      this.tEmote = setTimeout(() => b.classList.remove('mostra'), ms || 1500);
    }
    // Fala com limite: cada um no máximo 1 vez a cada 5 s, e no máximo 2 balões na cena
    falar(lista, forcar) {
      const agora = performance.now();
      if (!forcar && agora - (this.ultimaFala || -1e9) < 5000) return false;
      if (!forcar && this.cena.el.querySelectorAll('.boneco .balao.mostra').length >= 2) return false;
      this.ultimaFala = agora;
      this.emote(Array.isArray(lista) ? sorteia(lista) : lista, 1600);
      return true;
    }
    pular() { this.el.classList.remove('pula'); void this.el.offsetWidth; this.el.classList.add('pula'); }
    remover() { clearTimeout(this.tTrab); clearTimeout(this.tEmote); this.el.remove(); }
  }

  // Gato da loja: dorme em cima da prateleira e às vezes dá uma volta
  class Gato {
    constructor(cena) {
      this.cena = cena;
      this.el = document.createElement('div');
      this.el.className = 'gato dorme';
      this.el.innerHTML = `<div class="zz">z<i>z</i></div><div class="balao"></div>${cena.natal ? comGorro(svgGato, 'gato') : svgGato}`;
      cena.el.querySelector('.gato-camada').appendChild(this.el);
      this.el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.emote(sorteia(['❤️', '😺', '🐟']), 1300);
        if (cena.aoGato) cena.aoGato();
      });
      this.voltarPraPrateleira(true);
      this.agendar(20 + Math.random() * 25);
    }
    emote(txt, ms) {
      const b = this.el.querySelector('.balao');
      b.textContent = txt;
      b.classList.toggle('fala', [...txt].length > 2); // frase: letra menor que a dos emojis
      b.classList.remove('mostra'); void b.offsetWidth; b.classList.add('mostra');
      clearTimeout(this.tEmote);
      this.tEmote = setTimeout(() => b.classList.remove('mostra'), ms || 1500);
    }
    pos(x, y, ms) {
      this.el.style.transition = `transform ${ms || 0}ms linear`;
      this.el.style.transform = `translate(${x - 22}px, ${-y}px)`;
      this.x = x;
    }
    voltarPraPrateleira(ja) {
      const c = this.cena;
      this.el.className = 'gato dorme';
      this.pos(c.pratX + 4, c.alturaPrateleira, ja ? 0 : 500);
    }
    agendar(seg) { clearTimeout(this.t); this.t = setTimeout(() => this.passear(), seg * 1000); }
    voltar() { if (this.el.classList.contains('dorme')) this.voltarPraPrateleira(true); }
    remover() { this.removido = true; clearTimeout(this.t); clearTimeout(this.tEmote); this.el.remove(); }
    passear() {
      if (this.removido) return;
      const c = this.cena;
      if (document.hidden || c.info.falida) return this.agendar(15);
      const passo = (ms, fn) => setTimeout(fn, ms);
      // acorda, espreguiça, desce, anda até o tapete, senta e volta
      this.el.className = 'gato acorda';
      passo(1300, () => {
        this.el.className = 'gato';
        this.pos(c.pratX + 30, 0, 450);
        passo(500, () => {
          const destino = c.W * (0.3 + Math.random() * 0.3);
          const ida = Math.abs(destino - this.x) / 28 * 1000;
          this.el.className = 'gato anda' + (destino < this.x ? ' esq' : '');
          this.pos(destino, 0, ida);
          passo(ida + 50, () => {
            this.el.className = 'gato senta';
            if (Math.random() < 0.6) this.emote(sorteia(['😺', '🐾', '😸']), 1500);
            passo(3500 + Math.random() * 4000, () => {
              const volta = c.pratX + 30;
              const t = Math.abs(volta - this.x) / 28 * 1000;
              this.el.className = 'gato anda' + (volta < this.x ? ' esq' : '');
              this.pos(volta, 0, t);
              passo(t + 50, () => {
                this.voltarPraPrateleira();
                this.agendar(35 + Math.random() * 45);
              });
            });
          });
        });
      });
    }
  }

  // Pets da loja (Atualização 3a; redesenhados em 18/12 no traço do gato): cachorro, papagaio, coelho, aquário,
  // raposa, gato astronauta, coruja, tartaruga e o Faísca (pixel art). O gato continua com a classe Gato.
  // Cada pet fica na .gato-camada (y medido de onde o gato pisa no chão). Os desenhos olham para a direita.
  const PET_ARTE = { cachorro: '🐕', papagaio: '🦜', coelho: '🐇', aquario: '🐠', faisca: '🐉', raposa: '🦊', astronauta: '🐱', coruja: '🦉', tartaruga: '🐢' };
  const PET_ESPECIAL = { raposa: 1, astronauta: 1, coruja: 1, tartaruga: 1 };
  const TRACO = 'stroke="rgba(60,30,10,.4)" stroke-width=".6"';
  const PET_SVG = {
    cachorro: `<svg viewBox="0 0 46 34" width="46" height="34" aria-hidden="true">
      <path class="rabo" d="M10 18 q-6 -5 -3 -12" stroke="#b9783c" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g class="patas"><rect class="p1" x="10" y="24" width="4" height="9" rx="2" fill="#c98d4e"/><rect class="p2" x="15" y="24" width="4" height="9" rx="2" fill="#b9783c"/>
        <rect class="p3" x="26" y="24" width="4" height="9" rx="2" fill="#c98d4e"/><rect class="p4" x="31" y="24" width="4" height="9" rx="2" fill="#b9783c"/></g>
      <ellipse cx="22" cy="20" rx="13" ry="7.5" fill="#d9a05b" ${TRACO}/>
      <ellipse cx="24" cy="23.5" rx="8" ry="3" fill="#f2d3a6"/>
      <g class="cabeca">
        <circle cx="36" cy="12.5" r="7.5" fill="#d9a05b" ${TRACO}/>
        <ellipse cx="41.5" cy="15.5" rx="4.2" ry="3.2" fill="#f2d3a6" ${TRACO}/>
        <circle cx="45" cy="14.3" r="1.5" fill="#2a2522"/>
        <ellipse class="olho" cx="38" cy="10.8" rx="1.1" ry="1.5" fill="#2a2522"/>
        <path class="lingua" d="M40.5 18.2 q1 3.4 2.8 0z" fill="#e36d7d"/>
        <path class="orelha" d="M32 6.5 q-5 1 -3.5 10 q3.5 .5 4.6 -4.5z" fill="#a8703a" ${TRACO}/>
      </g>
    </svg>`,
    papagaio: `<svg viewBox="0 0 28 34" width="28" height="34" aria-hidden="true">
      <path d="M10 24 l-6 9 l4 -.5 l2 -2 l1 2.5 l3 -7z" fill="#2f7fd0" ${TRACO}/>
      <path d="M9 26 l-3 6.5 l3 -1.5z" fill="#d8443b"/>
      <ellipse cx="14" cy="19" rx="7" ry="9" fill="#3fae4a" ${TRACO}/>
      <ellipse cx="16.5" cy="21" rx="3.8" ry="5.8" fill="#9bd65a"/>
      <path class="asa" d="M9 13 q-4 8 2 15 q5 -7 2 -15z" fill="#2b8a3a" ${TRACO}/>
      <path d="M12 28 v3 M16 28 v3" stroke="#8a6a4a" stroke-width="1.4" stroke-linecap="round"/>
      <g class="cabeca">
        <circle cx="16" cy="9" r="6" fill="#3fae4a" ${TRACO}/>
        <path d="M11.5 5.5 q4 -4.5 8.5 -1.5 q-4.5 -.3 -8.5 3z" fill="#d8443b"/>
        <circle cx="18.6" cy="9" r="2.7" fill="#fff"/>
        <circle class="olho" cx="19" cy="8.7" r="1.1" fill="#2a2522"/>
        <path d="M21 7.5 q5.5 -.5 4.5 5.5 q-2 -1.5 -4.5 -1.2z" fill="#f2c84b" ${TRACO}/>
      </g>
    </svg>`,
    coelho: `<svg viewBox="0 0 32 28" width="32" height="28" aria-hidden="true">
      <circle cx="5.5" cy="18" r="3.2" fill="#fff" ${TRACO}/>
      <ellipse cx="14" cy="19" rx="9" ry="7" fill="#f4f1ec" ${TRACO}/>
      <ellipse cx="10" cy="24" rx="5.5" ry="2.6" fill="#e6dfd4" ${TRACO}/>
      <ellipse cx="21" cy="25.4" rx="2.6" ry="1.6" fill="#e6dfd4" ${TRACO}/>
      <g class="cabeca">
        <g class="orelhas">
          <ellipse cx="20" cy="5.5" rx="2" ry="5.5" transform="rotate(-14 20 5.5)" fill="#f4f1ec" ${TRACO}/>
          <ellipse cx="20" cy="5.8" rx=".9" ry="3.8" transform="rotate(-14 20 5.8)" fill="#f2b7c2"/>
          <ellipse cx="24" cy="5.5" rx="2" ry="5.5" transform="rotate(8 24 5.5)" fill="#ece6dc" ${TRACO}/>
        </g>
        <circle cx="23.5" cy="13.5" r="5.8" fill="#f4f1ec" ${TRACO}/>
        <circle class="olho" cx="25.5" cy="12.5" r="1.05" fill="#2a2522"/>
        <ellipse class="nariz" cx="28.8" cy="14.6" rx=".9" ry=".7" fill="#e58a9a"/>
        <circle cx="25.8" cy="15.6" r="1.2" fill="#f7c9d1" opacity=".7"/>
      </g>
    </svg>`,
    raposa: `<svg viewBox="0 0 50 32" width="50" height="32" aria-hidden="true">
      <g class="rabo"><path d="M13 20 q-13 3 -12 -10 q7 1 12 6z" fill="#e0782e" ${TRACO}/><path d="M1 10 q1.5 -2.5 4.5 -1.2 q-2 2.5 -3 5z" fill="#fff"/></g>
      <g class="patas"><rect class="p1" x="13" y="24" width="3.5" height="8" rx="1.7" fill="#5a3520"/><rect class="p2" x="17.5" y="24" width="3.5" height="8" rx="1.7" fill="#4a2a18"/>
        <rect class="p3" x="27" y="24" width="3.5" height="8" rx="1.7" fill="#5a3520"/><rect class="p4" x="31.5" y="24" width="3.5" height="8" rx="1.7" fill="#4a2a18"/></g>
      <ellipse cx="23" cy="20.5" rx="12" ry="6.5" fill="#e0782e" ${TRACO}/>
      <ellipse cx="31" cy="22" rx="4" ry="4.2" fill="#fff4e6"/>
      <g class="cabeca">
        <path d="M31 9 l1 -7.5 l4.5 5.5z M37.5 7.5 l3.5 -6.5 l1 7.5z" fill="#e0782e" ${TRACO}/>
        <path d="M32.2 6 l.5 -3 l1.8 2.3z M39.6 5 l1.4 -2.6 l.4 3z" fill="#4a2a18"/>
        <circle cx="37" cy="13.5" r="6.5" fill="#e0782e" ${TRACO}/>
        <path d="M40 11.5 l9 4 l-9 3.2z" fill="#e0782e" ${TRACO}/>
        <path d="M34 16 q6 4.5 14 .2 l-8 -1.5z" fill="#fff4e6"/>
        <circle cx="48.6" cy="15.6" r="1.2" fill="#2a2522"/>
        <ellipse class="olho" cx="39.5" cy="12" rx="1" ry="1.4" fill="#2a2522"/>
      </g>
    </svg>`,
    astronauta: `<svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true">
      <rect x="4" y="13" width="6" height="11" rx="2" fill="#dfe6ee" ${TRACO}/>
      <rect x="5.3" y="15" width="3.4" height="2" rx="1" fill="#e2564b"/>
      <path class="rabo" d="M9 25 q-7 -2 -5 -10 q1 -3 3 -1 q-2 6 3 8z" fill="#9aa3ad" ${TRACO}/>
      <ellipse cx="20" cy="24" rx="12" ry="7" fill="#f1f4f8" ${TRACO}/>
      <rect x="14" y="21" width="9" height="4" rx="1.2" fill="#3a7bd5"/>
      <g class="patas"><rect class="p1" x="11" y="27" width="4" height="6" rx="2" fill="#f1f4f8" ${TRACO}/><rect class="p3" x="25" y="27" width="4" height="6" rx="2" fill="#f1f4f8" ${TRACO}/></g>
      <g class="cabeca">
        <path d="M28 13 l1.5 -7 l4.5 5z M36 11 l4.5 -5 l1 7.5z" fill="#9aa3ad" ${TRACO}/>
        <circle cx="35" cy="16" r="7.2" fill="#9aa3ad" ${TRACO}/>
        <ellipse class="olho" cx="32.6" cy="15.5" rx="1.1" ry="1.6" fill="#2a2522"/><ellipse class="olho" cx="37.6" cy="15.5" rx="1.1" ry="1.6" fill="#2a2522"/>
        <path d="M34.3 18.4 h1.4 l-.7 .9z" fill="#c25b5b"/>
        <circle cx="35" cy="14.5" r="10.5" fill="rgba(190,225,255,.28)" stroke="#cfe3f5" stroke-width="1.4"/>
        <path d="M29 9 q3 -3.5 7 -3.8" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".85"/>
      </g>
    </svg>`,
    coruja: `<svg viewBox="0 0 30 34" width="30" height="34" aria-hidden="true">
      <path class="asa asa-e" d="M6 13 q-5 9 1 17 l3 -2z" fill="#6e4528" ${TRACO}/>
      <path class="asa asa-d" d="M24 13 q5 9 -1 17 l-3 -2z" fill="#6e4528" ${TRACO}/>
      <ellipse cx="15" cy="20" rx="10" ry="11.5" fill="#8a5a36" ${TRACO}/>
      <ellipse cx="15" cy="23" rx="6.2" ry="7.2" fill="#e2c196"/>
      <path d="M11.5 20 l1.2 1.4 l1.2 -1.4 M16 20 l1.2 1.4 l1.2 -1.4 M13.7 24 l1.2 1.4 l1.2 -1.4" stroke="#b8905e" stroke-width=".8" fill="none"/>
      <path d="M11 31 v2.2 M13 31 v2.2 M17 31 v2.2 M19 31 v2.2" stroke="#e0a43a" stroke-width="1.2" stroke-linecap="round"/>
      <g class="cabeca">
        <path d="M5.5 9 l1.5 -6 l4 5z M24.5 9 l-1.5 -6 l-4 5z" fill="#6e4528" ${TRACO}/>
        <ellipse cx="15" cy="11" rx="10" ry="7.5" fill="#8a5a36" ${TRACO}/>
        <circle cx="10.3" cy="11.2" r="4.3" fill="#fff3d6" ${TRACO}/><circle cx="19.7" cy="11.2" r="4.3" fill="#fff3d6" ${TRACO}/>
        <g class="olho"><circle cx="10.8" cy="11.4" r="2.3" fill="#2a2522"/><circle cx="11.5" cy="10.6" r=".7" fill="#fff"/></g>
        <g class="olho"><circle cx="20.2" cy="11.4" r="2.3" fill="#2a2522"/><circle cx="20.9" cy="10.6" r=".7" fill="#fff"/></g>
        <path d="M13.8 13.6 l1.2 3.2 l1.2 -3.2z" fill="#e0a43a" ${TRACO}/>
      </g>
    </svg>`,
    tartaruga: `<svg viewBox="0 0 42 24" width="42" height="24" aria-hidden="true">
      <path d="M5 17 l-4 1.5 l4 1.5z" fill="#7fbf62" ${TRACO}/>
      <g class="patas"><ellipse class="p1" cx="10" cy="20.5" rx="3" ry="2.6" fill="#6fae55" ${TRACO}/><ellipse class="p2" cx="15" cy="21" rx="2.6" ry="2.3" fill="#5f9c48"/>
        <ellipse class="p3" cx="27" cy="20.5" rx="3" ry="2.6" fill="#6fae55" ${TRACO}/><ellipse class="p4" cx="32" cy="21" rx="2.6" ry="2.3" fill="#5f9c48"/></g>
      <g class="cabeca">
        <path d="M32 15 q3 -4 6 -4 q4 0 4 3.5 q0 3.5 -4.5 3.5 q-3 0 -5.5 -1z" fill="#7fbf62" ${TRACO}/>
        <circle class="olho" cx="38.6" cy="13.2" r=".95" fill="#2a2522"/>
        <path d="M38.5 15.6 q1.5 .9 2.8 -.2" stroke="#3d6b2a" stroke-width=".6" fill="none"/>
      </g>
      <path d="M5 18 q1 -14 15 -14 q14 0 15 14z" fill="#d8b23a" ${TRACO}/>
      <path d="M14 8 l6 -2.5 l6 2.5 l-1.5 6 h-9z M8.5 16 l3.5 -6 l2 4.5 z M31.5 16 l-3.5 -6 l-2 4.5z" fill="#b8901f" opacity=".75"/>
      <rect x="4" y="16.5" width="32" height="3" rx="1.5" fill="#9c7a18"/>
    </svg>`,
  };
  const PET_TAM = { cachorro: 46, papagaio: 28, coelho: 32, aquario: 32, faisca: 64, raposa: 50, astronauta: 44, coruja: 30, tartaruga: 42 };
  // velocidade a pé (px/s) de quem passeia pelo chão
  const PET_ANDA = { cachorro: 42, raposa: 48, tartaruga: 9 };
  class PetSimples {
    constructor(cena, tipo) {
      this.cena = cena; this.tipo = tipo; this.timers = [];
      this.meia = (PET_TAM[tipo] || 36) / 2;
      this.el = document.createElement('div');
      this.el.className = 'pet pet-' + tipo + (PET_ESPECIAL[tipo] ? ' pet-especial' : '');
      // Faísca: dragão em pixel art (img/faisca.png, 2 quadros de asa lado a lado)
      const arte = tipo === 'faisca'
        ? '<div class="dragao-sprite"></div>'
        : tipo === 'aquario'
        ? '<div class="aquario-vidro"><span class="peixe">🐠</span><span class="peixe p2">🐟</span><i class="bolhas"><b></b><b></b><b></b></i><i class="alga"></i></div>'
        : `<div class="pet-arte svg">${cena.natal ? comGorro(PET_SVG[tipo], tipo) : PET_SVG[tipo]}</div>${PET_ESPECIAL[tipo] ? '<i class="estrelinha">⭐</i>' : ''}`;
      this.el.innerHTML = `<div class="balao"></div>${arte}${tipo === 'faisca' ? '<div class="pet-toque">toque</div>' : ''}`;
      cena.el.querySelector('.gato-camada').appendChild(this.el);
      if (tipo === 'papagaio') { // poleiro fica na parede, mesmo quando ele sai voando
        this.poleiro = document.createElement('div');
        this.poleiro.className = 'poleiro-pet';
        cena.el.querySelector('.gato-camada').appendChild(this.poleiro);
      }
      this.el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (this.tipo === 'faisca' && this.el.classList.contains('pede')) { if (cena.aoFaisca) cena.aoFaisca(); return; }
        this.emote(sorteia(PET_CARINHO[this.tipo] || ['❤️']), 1300);
        this.reagir();
        if (cena.aoPet) cena.aoPet(this.tipo);
      });
      this.voltar(true);
      if (tipo === 'coelho') this.agendar(() => this.pulinho(), 5 + Math.random() * 6);
      if (tipo === 'faisca') this.agendar(() => this.voar(), 2);
      if (PET_ANDA[tipo]) { this.estado(tipo === 'tartaruga' ? '' : 'deita'); this.agendar(() => this.passear(), 4 + Math.random() * 6); }
      if (tipo === 'papagaio') this.agendar(() => this.voarAoBalcao(), 20 + Math.random() * 20);
      if (tipo === 'astronauta') this.agendar(() => this.flutuar(), 3);
      if (tipo === 'coruja') this.agendar(() => this.olhar(), 3 + Math.random() * 4);
    }
    emote(txt, ms) { Gato.prototype.emote.call(this, txt, ms); }
    pos(x, y, ms, curva) {
      this.el.style.transition = `transform ${ms || 0}ms ${curva || (this.tipo === 'faisca' ? 'ease-in-out' : 'linear')}`;
      this.el.style.transform = `translate(${x - this.meia}px, ${-y}px)`;
      this.x = x; this.y = y;
    }
    estado(nome) { ['anda', 'senta', 'deita', 'voa'].forEach((c) => this.el.classList.toggle(c, c === nome)); }
    livre() { return !document.hidden && !this.cena.info.falida; }
    // lugar de descanso de cada pet
    lugar() {
      const c = this.cena;
      return {
        cachorro: [c.portaX - 84, 0], papagaio: [c.W * 0.33, 150], coelho: [this.x || c.pratX + 60, 0],
        // com Caixa contratado, o dono fica onde eles ficariam: vão para o peitoril, ao lado da peça da janela
        aquario: c.papel('caixa') ? [c.W * 0.68, 95] : [c.balcaoX - 38, 70], faisca: [c.W * 0.55, 125], raposa: [c.pratX + 70, 0],
        astronauta: [c.W * 0.6, 95], coruja: c.papel('caixa') ? [c.W * 0.68, 95] : [c.balcaoX - 40, 70], tartaruga: [this.x || c.W * 0.62, 0],
      }[this.tipo] || [c.W / 2, 0];
    }
    voltar(ja) {
      const l = this.lugar();
      if (this.poleiro) this.poleiro.style.transform = `translate(${l[0] - 20}px, ${-(l[1] - 2)}px)`;
      if (ja) this.estado(PET_ANDA[this.tipo] && this.tipo !== 'tartaruga' ? 'deita' : '');
      this.pos(l[0], l[1], ja ? 0 : 600);
    }
    agendar(fn, seg) { const t = setTimeout(() => { this.timers = this.timers.filter((x) => x !== t); fn(); }, seg * 1000); this.timers.push(t); }
    // anda pelo chão até x e chama aoChegar
    andarAte(x, aoChegar) {
      const ms = Math.abs(x - this.x) / PET_ANDA[this.tipo] * 1000;
      this.el.classList.toggle('esq', x < this.x);
      this.estado('anda');
      this.pos(x, 0, ms);
      this.agendar(() => { this.estado(''); if (aoChegar) aoChegar(); }, ms / 1000 + 0.05);
    }
    // cachorro e raposa: levantam, passeiam, sentam e deitam; a tartaruga só anda devagarinho
    passear() {
      const c = this.cena;
      if (!this.livre() || this.ocupado) return this.agendar(() => this.passear(), 10);
      const min = c.pratX + 40, max = c.portaX - 60;
      const destino = this.tipo === 'tartaruga'
        ? Math.max(min, Math.min(max, this.x + (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 50)))
        : min + Math.random() * (max - min);
      this.andarAte(destino, () => {
        if (this.tipo === 'tartaruga') return this.agendar(() => this.passear(), 3 + Math.random() * 5);
        this.estado('senta');
        if (Math.random() < 0.5) this.emote(this.tipo === 'cachorro' ? '🐾' : '✨', 1200);
        this.agendar(() => { if (!this.el.classList.contains('anda')) this.estado('deita'); }, 5 + Math.random() * 4);
        this.agendar(() => this.passear(), 18 + Math.random() * 20);
      });
    }
    // papagaio: voa do poleiro até o balcão, fica um pouco e volta
    voarAoBalcao() {
      const c = this.cena;
      if (this.livre()) {
        const casa = this.lugar(), x = c.balcaoX + 30;
        this.el.classList.toggle('esq', x < this.x);
        this.estado('voa'); this.pos(x, 70, 1300, 'ease-in-out');
        this.agendar(() => {
          this.estado('');
          if (Math.random() < 0.5) this.emote(sorteia(['Currupaco!', 'Olá!', 'Ôôô!']), 1600);
          this.agendar(() => {
            this.el.classList.toggle('esq', casa[0] < this.x);
            this.estado('voa'); this.pos(casa[0], casa[1], 1300, 'ease-in-out');
            this.agendar(() => { this.estado(''); this.el.classList.remove('esq'); }, 1.35);
          }, 5 + Math.random() * 4);
        }, 1.35);
      }
      this.agendar(() => this.voarAoBalcao(), 30 + Math.random() * 30);
    }
    // gato astronauta: flutua devagar pelo alto da loja
    flutuar() {
      const c = this.cena;
      if (this.livre()) {
        const x = c.W * (0.25 + Math.random() * 0.45), y = 70 + Math.random() * 50;
        this.el.classList.toggle('esq', x < this.x);
        this.pos(x, y, 4200, 'ease-in-out');
      }
      this.agendar(() => this.flutuar(), 6 + Math.random() * 5);
    }
    // coruja: vira a cabeça de vez em quando
    olhar() {
      if (this.livre()) {
        const lado = sorteia(['olha-e', 'olha-d']);
        this.el.classList.add(lado);
        this.agendar(() => this.el.classList.remove(lado), 1.5 + Math.random());
      }
      this.agendar(() => this.olhar(), 4 + Math.random() * 5);
    }
    // reação ao carinho
    reagir() {
      const el = this.el, pisca = (c, ms) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); this.agendar(() => el.classList.remove(c), ms / 1000); };
      if (this.tipo === 'cachorro' || this.tipo === 'raposa') { if (this.el.classList.contains('deita')) this.estado('senta'); pisca('abana', 1200); }
      else if (this.tipo === 'tartaruga') pisca('esconde', 2000);
      else if (this.tipo === 'coruja') pisca('sacode', 700);
      else if (this.tipo === 'coelho' && !this.el.classList.contains('pula')) pisca('pula', 900);
      else if (this.tipo === 'papagaio') pisca('sacode', 700);
    }
    // Cliente entrou: o cachorro abana o rabo, o papagaio às vezes cumprimenta, a coruja olha para a porta
    aoCliente() {
      if (this.tipo === 'cachorro' || this.tipo === 'raposa') {
        this.el.classList.remove('abana'); void this.el.offsetWidth; this.el.classList.add('abana');
        if (this.tipo === 'cachorro' && Math.random() < 0.3) this.emote('🐾', 1000);
      } else if (this.tipo === 'papagaio' && Math.random() < 0.35) {
        this.emote(sorteia(['Bem-vindo!', 'Olá!', 'Volte sempre!', 'Currupaco!']), 1600);
      } else if (this.tipo === 'coruja' && Math.random() < 0.5) {
        this.el.classList.add('olha-d'); this.agendar(() => this.el.classList.remove('olha-d'), 1.6);
      }
    }
    pulinho() {
      const c = this.cena;
      if (this.livre()) {
        const destino = c.pratX + 50 + Math.random() * Math.max(20, c.portaX - 140 - c.pratX);
        this.el.classList.toggle('esq', destino < this.x);
        this.el.classList.remove('pula'); void this.el.offsetWidth; this.el.classList.add('pula');
        this.pos(destino, 0, 900);
      }
      this.agendar(() => this.pulinho(), 6 + Math.random() * 7);
    }
    // Faísca: voa em arcos pela parte de cima da loja e solta faíscas
    voar() {
      const c = this.cena;
      if (!document.hidden && !this.el.classList.contains('pede')) {
        const x = c.W * (0.22 + Math.random() * 0.56), y = 95 + Math.random() * 65; // o sprite tem 64 px de altura
        this.el.classList.toggle('esq', x < this.x);
        this.pos(x, y, 2200);
        if (Math.random() < 0.6) this.agendar(() => this.faiscas(), 1.1);
      }
      this.agendar(() => this.voar(), 3.5 + Math.random() * 2.5);
    }
    faiscas() {
      if (this.cena.reduzido) return;
      const f = document.createElement('i');
      f.className = 'faiscas'; f.textContent = '✨';
      this.el.appendChild(f);
      setTimeout(() => f.remove(), 1000);
    }
    pedir(sim) {
      const antes = this.el.classList.contains('pede');
      this.el.classList.toggle('pede', !!sim);
      if (sim && !antes) this.pos(this.cena.W * 0.5, 160, 700); // vem para o meio, brilhando
    }
    remover() { this.timers.forEach(clearTimeout); clearTimeout(this.tEmote); this.el.remove(); if (this.poleiro) this.poleiro.remove(); }
  }
  const PET_CARINHO = { cachorro: ['❤️', '🐶', '🦴'], papagaio: ['❤️', 'Currupaco!', 'Ôôô!'], coelho: ['❤️', '🥕', '🐰'],
    aquario: ['🫧', '❤️', '🐟'], faisca: ['❤️', '🔥', '✨'], raposa: ['❤️', '🔥', '🦊'], astronauta: ['❤️', '🚀', '🌙'], coruja: ['❤️', 'Uh-uh!', '📚'], tartaruga: ['❤️', '🪙', '🐢'] };

  class Cena {
    constructor(el, opts) {
      this.el = el;
      el.cena = this; // acesso para testes
      opts = opts || {};
      this.formatar = opts.formatar || ((v) => 'R$ ' + Math.round(v));
      this.gerarCliente = opts.gerarCliente || (() => ({ valor: 1, vip: false }));
      this.aoComprar = opts.aoComprar || ((c) => c.valor);
      this.aoPegar = opts.aoPegar || (() => 'pegou');
      this.aoDevolver = opts.aoDevolver || (() => {});
      this.info = { vendas: 0, crise: false, falida: false, upgrades: {}, pendentes: 0, prateleira: null };
      this.ehNatal = opts.natal || (() => false);
      this.natal = this.ehNatal();
      el.innerHTML = `
        <div class="parede"></div><div class="rodape"></div><div class="chao"></div>
        <div class="tapete"></div>
        <div class="bar-chao"><div class="mesa-bar"><i class="cad c1"></i><i class="cad c2"></i><i class="tampo-mesa"></i><i class="pe-mesa"></i><span class="na-mesa">🍺🥟</span></div><div class="engradado"><i></i><i></i><i></i></div></div>
        <div class="janela"><div class="ceu"><div class="astro"></div><div class="estrelas"></div>
          <i class="nuvemzinha n1"></i><i class="nuvemzinha n2"></i>
          <div class="predios"></div><div class="calcada"></div><div class="passantes"></div>
          <div class="chuva-fora"></div><div class="caminhao">🚚</div></div>
          <div class="caixilho"></div><div class="peitoril"><span class="vaso">🌵</span></div></div>
        <div class="bar-parede"><div class="quadro-giz"><b>CARDÁPIO</b><span>Pastel R$ 8</span><span>Chope · Porção</span><span>Caldo</span></div><div class="placa-jogo">HOJE TEM<br>JOGO ⚽</div>
          <div class="tv"><div class="tela-tv"><span class="novela"><i class="prog-ico">💔</i><b class="prog-txt">NOVELA</b></span><div class="campo"><i class="meio"></i><i class="bola"></i><b class="placar">BRA 1×0</b></div></div><i class="suporte"></i></div>
          <span class="gol">GOOOL!</span><div class="ventilador"><i class="haste"></i><i class="pas"></i></div></div>
        <div class="peca" hidden><div class="peca-arte"></div><div class="peca-balao"></div></div>
        <div class="relogio"><i class="ph"></i><i class="pm"></i></div>
        <div class="quadro-encomenda"><b class="qe-ico">📋</b><span class="qe-txt"></span><i class="qe-barra"><i></i></i></div>
        <div class="luz"><div class="lustre l1"><i></i></div><div class="lustre l2"><i></i></div></div>
        <div class="prateleira"><div class="tabua t1"></div><div class="tabua t2"></div><div class="tabua t3"></div><div class="itens"></div></div>
        <div class="cartazes"></div>
        <div class="parede-itens vazia"></div>
        <div class="natal-chao"><div class="arvore">${ARVORE}</div><div class="presentes">${PRESENTES}</div></div>
        <div class="toldo"><i class="neve-toldo"></i><div class="letreiro"><span></span></div></div>
        <div class="pisca"><i class="fio"></i><i class="luzes a"></i><i class="luzes b"></i></div>
        <div class="faixa">⚡ FRENESI DE OFERTAS ⚡</div>
        <div class="ev-camada"><div class="bandeirinhas"></div><div class="flash"></div></div>
        <div class="porta"><div class="vista"><div class="ceu-porta"><div class="estrelas"></div><i class="nuvemzinha n1"></i><i class="nuvemzinha n2"></i></div>
          <div class="predios"></div><div class="calcada"></div><div class="passantes"></div><div class="chuva-fora"></div></div>
          <div class="sininho">🔔</div><div class="folha"><div class="vidro"><i class="reflexo"></i></div><div class="placa">ABERTO</div><div class="guirlanda">${GUIRLANDA}</div><i class="macaneta"></i></div></div>
        <div class="gato-camada"></div>
        <div class="camada fundo-bonecos"></div>
        <div class="balcao"><div class="tampo"></div><div class="frente-balcao"></div><div class="festao"></div><div class="caixa-reg"><i class="visor"></i></div><div class="papeis"></div><div class="sino">🛎️</div><div class="planta">🪴</div><div class="estufa"><span>🍗🥟🥚</span></div><div class="placa-fiado">FIADO SÓ<br>AMANHÃ</div></div>
        <div class="camada frente-bonecos"></div>
        <div class="camada efeitos"></div>
        <div class="escuro"><div class="nuvem">🌧️</div></div>
        <div class="portao"><span>FECHADO</span></div>`;
      this.camadas = {
        fundo: el.querySelector('.fundo-bonecos'),
        frente: el.querySelector('.frente-bonecos'),
        efeitos: el.querySelector('.efeitos'),
      };
      this.medir();
      this.trocarPrograma();
      this.tPrograma = setInterval(() => { if (this.ramoAtual === 'bar' && !this.el.classList.contains('ev-jogoTv')) this.trocarPrograma(); }, 12000);
      window.addEventListener('resize', () => { this.medir(); this.reposicionar(); });

      this.funcionarios = [];
      this.clientes = [];
      this.proximoCliente = 2;
      this.ocioso = 5;
      this.proximoPassante = 1;
      this.definirFuncionarios(1);
      this.definirPet('gato');
      this.relogio();
      setInterval(() => this.relogio(), 20000);
      this.ultimo = performance.now();
      const loop = (t) => {
        const dt = Math.min(0.1, (t - this.ultimo) / 1000);
        this.ultimo = t;
        if (!document.hidden) this.tique(dt);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    medir() {
      this.W = this.el.clientWidth || 360;
      this.balcaoX = this.W * 0.42;            // centro do balcão
      this.pratX = this.W * 0.155;             // frente da prateleira
      this.portaX = this.W - 36;               // entrada
      this.filaX = this.balcaoX + 54;          // onde o cliente para
      this.alturaPrateleira = 186;             // topo da prateleira (y=58), medido de onde o gato pisa no chão
    }

    // Hora de verdade: céu da janela, relógio e luz
    relogio() {
      const d = new Date();
      // Natal começa e acaba sozinho, mesmo com o jogo aberto (o CSS esconde enfeites e gorros)
      const natal = this.ehNatal();
      this.el.classList.toggle('natal', natal);
      if (this.natal && !natal) { this.natal = false; this.definirVisual(this.visual); } // devolve o chapéu do dono
      const h = d.getHours() + d.getMinutes() / 60;
      const ceu = h >= 6.5 && h < 17.5 ? 'dia' : (h >= 17.5 && h < 19) || (h >= 5 && h < 6.5) ? 'tarde' : 'noite';
      if (ceu !== this.ceu) {
        ['dia', 'tarde', 'noite'].forEach((k) => this.el.classList.toggle('ceu-' + k, k === ceu));
        this.ceu = ceu;
      }
      // sol/lua atravessam a janela ao longo do período
      const prog = ceu === 'noite' ? ((h + 24 - 19) % 24) / 10 : ceu === 'dia' ? (h - 6.5) / 11 : h >= 12 ? 0.92 : 0.08;
      const astro = this.el.querySelector('.astro');
      astro.style.left = (6 + Math.min(1, prog) * 70) + '%';
      astro.style.top = (10 + Math.pow(Math.min(1, prog) - 0.5, 2) * 150) + '%';
      const rel = this.el.querySelector('.relogio');
      rel.querySelector('.ph').style.transform = `rotate(${(h % 12) * 30}deg)`;
      rel.querySelector('.pm').style.transform = `rotate(${d.getMinutes() * 6}deg)`;
    }

    // Equipe: o dono (sempre) + um boneco por funcionário contratado.
    // equipe: [{ papel: 'caixa'|'vendedor'|'estoquista', roupa }]
    definirEquipe(equipe) {
      const lista = equipe.map((e) => (typeof e === 'string' ? { papel: 'ajudante', roupa: e } : e));
      const chave = lista.map((e) => e.papel + e.roupa).join(',');
      if (chave === this.chaveEquipe) return;
      this.chaveEquipe = chave;
      this.roupas = lista.map((e) => e.roupa);
      this.papeis = lista.map((e) => e.papel);
      while (this.funcionarios.length > 1) {
        const f = this.funcionarios.pop();
        if (f.atendendo) f.atendendo.atendido = false; // estava cobrando: o cliente volta a esperar
        f.remover();
      }
      const antes = this.funcionarios.length;
      this.definirFuncionarios(1 + lista.length);
      this.funcionarios.forEach((f, i) => { f.papel = i === 0 ? 'dono' : this.papeis[i - 1]; f.el.dataset.papel = f.papel; });
      for (let i = Math.max(1, antes); i < this.funcionarios.length; i++) {
        const f = this.funcionarios[i];
        f.el.classList.add('chega'); f.pular(); f.emote('👋', 1500);
      }
      this.reposicionar();
    }
    // Funcionário cansado debaixo do dedo (folga de 8 px), para dar o cafezinho
    cansadoEm(x, y) {
      const f = this.funcionarios.find((g) => {
        if (!g.cansado) return false;
        const r = g.el.getBoundingClientRect();
        return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom;
      });
      return f ? f.papel : null;
    }
    cafezinho(p) { const f = this.papel(p); if (f) { f.bocejo = 6; f.pular(); f.emote('☕', 1600); } }
    subiuNivel(p) { const f = this.papel(p); if (f) { f.pular(); f.emote('⭐', 1800); } }
    papel(p) { return this.funcionarios.find((f) => f.papel === p) || null; }
    // Quem atende o caixa: o Caixa, ou o dono se não houver
    quemCobra() { return this.papel('caixa') || this.funcionarios[0]; }
    quemRecebe() { return this.papel('vendedor'); }

    definirFuncionarios(n) {
      const penteados = ['curto', 'coque', 'cacheado', 'longo'];
      while (this.funcionarios.length < n) {
        const i = this.funcionarios.length;
        const f = new Boneco(this, {
          camada: 'fundo', classe: 'funcionario', x: this.casa(i), vel: 60,
          cores: i === 0 ? coresDono(this.visual) : { pele: sorteia(PELES), cabelo: sorteia(CABELOS),
            roupa: (this.roupas && this.roupas[i - 1]) || sorteia(ROUPAS), calca: '#3b3b4a',
            avental: true, bone: null, penteado: penteados[i % penteados.length] },
        });
        f.indice = i; f.ocupado = false; f.papel = i === 0 ? 'dono' : (this.papeis && this.papeis[i - 1]) || 'ajudante';
        this.funcionarios.push(f);
      }
      while (this.funcionarios.length > n) this.funcionarios.pop().remover();
    }
    // Onde cada um fica parado: dono e 1º funcionário atrás do balcão, os outros perto da prateleira
    // Onde cada um fica: Caixa no balcão, Vendedor perto da porta, Estoquista na prateleira.
    // O dono fica no balcão se não houver Caixa; com Caixa, fica ao lado.
    casa(i) {
      const f = this.funcionarios[i];
      const papel = f ? f.papel : (i === 0 ? 'dono' : null);
      if (papel === 'caixa') return this.balcaoX - 2;
      if (papel === 'vendedor') return this.portaX - 46;
      if (papel === 'estoquista') return this.pratX + 34;
      if (papel === 'dono') return this.papel('caixa') ? this.balcaoX - 34 : this.balcaoX - 2;
      return this.balcaoX - 8 - i * 12;
    }
    reposicionar() {
      this.funcionarios.forEach((f, i) => { if (!f.ocupado) { f.x = this.casa(i); f.desenhar(); } });
      if (this.pet) this.pet.voltar(true);
    }

    // Pet da loja: troca o bicho (ou tira, com 'nenhum'); nome aparece no title do toque
    // Personalização (6.10): redesenha o dono e marca os itens da loja na cena
    definirVisual(v) {
      this.visual = v;
      const dono = this.funcionarios[0];
      if (dono) dono.el.querySelector('.corpo').innerHTML = svgBoneco({ ...coresDono(v), natal: this.natal });
      if (this.desenharLojaVisual) this.desenharLojaVisual(v);
    }
    desenharLojaVisual(v) {
      const l = (v && v.loja) || {}, el = this.el;
      const let_ = el.querySelector('.toldo .letreiro');
      let_.className = let_.className.replace(/\s?vis-\S+/g, '') + (l.letreiro && l.letreiro !== 'padrao' ? ' vis-' + l.letreiro : '');
      const tap = el.querySelector('.tapete');
      tap.className = 'tapete' + (l.tapete && l.tapete !== 'padrao' ? ' t-' + l.tapete : '');
      const pl = el.querySelector('.balcao .planta');
      pl.innerHTML = l.planta === 'cacto' ? '🌵' : l.planta === 'samambaia' ? SVG_LOJA.samambaia : '🪴';
      pl.classList.toggle('esp', l.planta === 'samambaia');
      const si = el.querySelector('.balcao .sino');
      si.innerHTML = l.balcao === 'sorte' ? SVG_LOJA.sorte : l.balcao === 'trofeu' ? SVG_LOJA.trofeu : '🛎️';
      si.classList.toggle('esp', l.balcao === 'sorte' || l.balcao === 'trofeu');
      this.quadroHtml = l.quadro === 'paisagem' || l.quadro === 'dourado' ? `<i class="quadro-vis q-${l.quadro}">${SVG_LOJA[l.quadro]}</i>` : '';
      const pe = el.querySelector('.parede-itens');
      if (pe.dataset.v !== undefined) delete pe.dataset.v; // redesenha a prateleirinha no próximo quadro
    }
    definirPet(tipo, nome) {
      if (tipo === this.petTipo && this.pet) { this.pet.el.title = nome || ''; return; }
      if (this.pet) this.pet.remover();
      this.pet = null; this.gato = null; this.petTipo = tipo;
      if (tipo === 'gato') this.pet = this.gato = new Gato(this);
      else if (PET_ARTE[tipo]) this.pet = new PetSimples(this, tipo);
      if (this.pet) this.pet.el.title = nome || '';
    }
    // Faísca pedindo toque (brilha e mostra o balão)
    faisca(pedindo) { if (this.pet && this.pet.tipo === 'faisca') this.pet.pedir(pedindo); }

    // Porta abre quando alguém passa
    abrirPorta() {
      const p = this.el.querySelector('.porta');
      p.classList.remove('abre'); void p.offsetWidth; p.classList.add('abre');
      clearTimeout(this.tPorta);
      this.tPorta = setTimeout(() => p.classList.remove('abre'), 900);
    }

    trocarPrograma() {
      const n = this.el.querySelector('.tv .novela');
      if (!n) return;
      let p;
      do { p = sorteia(PROGRAMAS_TV); } while (PROGRAMAS_TV.length > 1 && p[1] === this.programa);
      this.programa = p[1];
      n.querySelector('.prog-ico').textContent = p[0];
      n.querySelector('.prog-txt').textContent = p[1];
      n.style.background = `linear-gradient(135deg, ${p[2]}, ${p[3]})`;
    }

    // ---------- Estado vindo do jogo ----------
    atualizar(info) {
      const antes = this.info;
      this.info = info;
      const u = info.upgrades;
      this.el.classList.toggle('em-crise', info.crise);
      this.el.classList.toggle('falida', info.falida);
      this.el.classList.toggle('frenesi', !!info.frenesi);
      if (info.evento !== antes.evento) {
        ['chuva', 'feriado', 'influenciador', 'fornecedor', 'jogoTv'].forEach((e) => this.el.classList.toggle('ev-' + e, info.evento === e));
        if (info.evento === 'chuva') this.funcionarios.forEach((f) => f.emote(this.ramoAtual === 'cafeteria' ? '☕' : '☔', 1800));
        if (info.evento === 'lancamento') { this.festa('🎮'); this.funcionarios.forEach((f) => f.emote('🤩', 1800)); }
        if (info.evento === 'feriado') this.festa('🎉');
        if (info.evento === 'jogoTv') { this.festa('⚽'); this.funcionarios.forEach((f) => f.emote('⚽', 1800)); }
        if (info.evento === 'influenciador') this.funcionarios.forEach((f) => f.emote('🤩', 1800));
        if (info.evento === 'fornecedor') { this.caixaEntrega(); this.funcionarios.forEach((f) => f.emote('🚚', 1800)); }
      }
      if (info.frenesi && !antes.frenesi) this.proximoCliente = 0.1;
      // Letreiro com o nome da loja
      const nome = info.nome || '';
      if (nome !== this.nomeAtual) {
        const l = this.el.querySelector('.letreiro');
        l.querySelector('span').textContent = nome;
        l.classList.toggle('longo', nome.length > 15);
        if (this.nomeAtual !== undefined) { l.classList.remove('novo'); void l.offsetWidth; l.classList.add('novo'); }
        this.nomeAtual = nome;
      }
      // Evoluções novas aparecem na prateleirinha da parede
      const enfeites = [['contador', '🧮'], ['lojaOnline', '💻'], ['megafone', '📢']]
        .filter(([k]) => (u[k] || 0) >= 1).map(([, e]) => `<i>${e}</i>`).join('') + (this.quadroHtml || '');
      const pe = this.el.querySelector('.parede-itens');
      if (pe.dataset.v !== enfeites) {
        if (pe.dataset.v !== undefined) pe.classList.add('novo');
        pe.dataset.v = enfeites; pe.innerHTML = enfeites;
        pe.classList.toggle('vazia', !enfeites);
        setTimeout(() => pe.classList.remove('novo'), 700);
      }
      this.el.querySelector('.placa').textContent = info.crise ? 'CRISE' : info.falida ? 'FECHADO' : 'ABERTO';

      // Prateleira: mais estoque, mais produtos (3 andares, arrumados da esquerda para a direita)
      const pr = info.prateleira;
      const nItens = pr ? (pr.itens <= 0 ? 0 : Math.max(1, Math.round(15 * pr.itens / Math.max(1, pr.capacidade)))) : Math.min(15, 5 + (u.estoque || 0));
      this.el.querySelector('.prateleira').classList.toggle('vazia', !!pr && pr.itens <= 0);
      const itens = this.el.querySelector('.itens');
      const ramo = info.ramo || 'loja';
      if (ramo !== this.ramoAtual) {
        Object.keys(PRODUTOS).forEach((r) => this.el.classList.toggle('ramo-' + r, r === ramo));
        this.ramoAtual = ramo;
        itens.innerHTML = '';
        falasDoRamo(ramo);
      }
      this.atualizarPeca(info.peca);
      if (itens.children.length !== nItens) {
        const tinha = itens.children.length;
        if (nItens > tinha && tinha > 0) this.popPrateleira();
        const emojis = PRODUTOS[ramo];
        itens.innerHTML = Array.from({ length: nItens }, (_, i) => {
          const novo = i >= tinha && tinha > 0 ? 'novo' : '';
          if (emojis) return `<i class="emo ${novo}">${emojis[i % emojis.length]}</i>`;
          const forma = ['pote', 'caixa', 'garrafa'][i % 3];
          return `<i class="${forma} ${novo}" style="--c:${ITENS[i % ITENS.length]}"></i>`;
        }).join('');
      }
      if (info.equipe) {
        this.definirEquipe(info.equipe);
        info.equipe.forEach((e) => {
          const f = this.papel(e.papel);
          if (!f || !!f.cansado === !!e.cansado) return;
          f.cansado = !!e.cansado;
          f.vel = f.cansado ? 38 : 60;
          f.el.classList.toggle('cansado', f.cansado);
          f.bocejo = 0.5;
        });
      }
      // Divulgação: cartazes pendurados, alinhados
      const nCart = Math.min(5, u.divulgacao || 0);
      const cart = this.el.querySelector('.cartazes');
      if (cart.children.length !== nCart) {
        const tinha = cart.children.length;
        const textos = ['%', '★', '2x1', 'NOVO', '-50%'];
        cart.innerHTML = Array.from({ length: nCart }, (_, i) =>
          `<b class="${i >= tinha && tinha > 0 ? 'novo' : ''}" style="--c:${['#e8833a', '#c8452f', '#4f7cac', '#3c9d77', '#d8a937'][i]}"><span>${textos[i]}</span></b>`).join('');
      }
      // Atendimento: sininho e plantinha
      this.el.querySelector('.balcao .sino').classList.toggle('on', (u.atendimento || 0) >= 1);
      this.el.querySelector('.balcao .planta').classList.toggle('on', (u.atendimento || 0) >= 3);
      // Papéis de problemas em cima do balcão
      const pap = this.el.querySelector('.papeis');
      if (pap.children.length !== info.pendentes) {
        pap.innerHTML = Array.from({ length: info.pendentes }, (_, i) => `<i style="transform:rotate(${(i - 1) * 9}deg)"></i>`).join('');
      }
      this.desenharEncomenda(info.encomenda, antes.encomenda);
      // Humor do funcionário
      const triste = info.crise || info.falida || info.pendentes >= 3;
      this.funcionarios.forEach((f) => f.el.classList.toggle('triste', triste));
      if (info.crise && !antes.crise) {
        this.funcionarios.forEach((f) => f.emote('😰', 2500));
        this.clientes.forEach((c) => {
          if (c === this.agiota || c === this.panfleteiro) return; // o agiota e o panfleteiro vão embora sozinhos
          if (c.el.classList.contains('com-item')) { c.el.classList.remove('com-item'); this.aoDevolver(); } // não pagou: o produto volta
          this.mandarEmbora(c);
        });
      }
      if (!info.crise && antes.crise && !info.falida) this.festa('💪');
      if (antes.falida && !info.falida) this.funcionarios.forEach((f) => { f.pular(); f.emote('🎉', 2000); });
    }

    // Quadro de encomendas na parede
    desenharEncomenda(o, antes) {
      const q = this.el.querySelector('.quadro-encomenda');
      const st = o ? o.status : null;
      const stAntes = antes ? antes.status : null;
      q.classList.toggle('on', st === 'oferta' || st === 'ativa');
      q.classList.toggle('oferta', st === 'oferta');
      if (st === 'oferta' || st === 'ativa') {
        q.querySelector('.qe-txt').textContent = st === 'oferta' ? 'Novo!' : `${o.feitos}/${o.meta}`;
        q.querySelector('.qe-barra i').style.width = (st === 'ativa' ? 100 * o.feitos / o.meta : 0) + '%';
      }
      if (st === stAntes) return;
      const f = this.funcionarios[0];
      if (st === 'oferta') { if (f) f.emote('📞', 1800); }
      else if (st === 'ativa') { if (f) { f.emote('✍️', 1400); f.pular(); } }
      else if (st === 'concluida') {
        this.festa('📦');
        this.motoboy();
      } else if (st === 'falhou' && f) f.emote('😓', 1800);
    }
    motoboy() {
      const m = document.createElement('div');
      m.className = 'motoboy';
      m.textContent = '🛵';
      this.el.querySelector('.ceu').appendChild(m);
      setTimeout(() => m.remove(), 4200);
    }

    // ---------- Movimento ----------
    tique(dt) {
      const info = this.info;
      const aberta = !info.crise && !info.falida;

      // Clientes chegam no ritmo das vendas
      if (aberta) {
        this.proximoCliente -= dt;
        if (this.proximoCliente <= 0) {
          const intervalo = 60 / Math.max(0.5, info.clientesPorMin || 6);
          this.proximoCliente = intervalo * (0.7 + Math.random() * 0.6);
          if (this.clientes.length < (info.frenesi ? 8 : 6)) this.novoCliente();
          // Loja cheia: quem não cabe entra junto com o próximo (1 boneco vale por vários clientes)
          else this.grupoEspera = Math.min(LIMITE_GRUPO - 1, (this.grupoEspera || 0) + 1);
        }
      }
      // Concorrente: de vez em quando o panfleteiro do rival entra para levar clientes
      if (info.rival && aberta) {
        this.proximoPanfleto = (this.proximoPanfleto == null ? 4 : this.proximoPanfleto) - dt;
        if (this.proximoPanfleto <= 0) { this.proximoPanfleto = 25 + Math.random() * 15; this.panfletar(); }
      } else this.proximoPanfleto = null;
      // Gente passando na rua (vista pela janela)
      this.proximoPassante -= dt;
      if (this.proximoPassante <= 0) {
        this.proximoPassante = (this.ceu === 'noite' ? 9 : 3.5) + Math.random() * 6;
        this.passante();
      }

      // Fila do caixa: só quem já passou na prateleira
      const naFila = this.clientes.filter((c) => c.estado === 'entrando' || c.estado === 'esperando');
      naFila.forEach((c, i) => {
        const lugar = Math.min(this.portaX - 6, this.filaX + i * (this.info.frenesi ? 22 : 30));
        if (Math.abs(c.x - lugar) > 1 && c.alvo !== lugar) {
          c.estado = 'entrando';
          c.irPara(lugar, () => { c.estado = 'esperando'; c.olharPara('esq'); });
        }
      });

      // Caixa (ou o dono, se não houver Caixa) cobra quem está na frente; com fila, o dono ajuda no caixa
      const dono = this.funcionarios[0];
      const cobradores = [this.quemCobra()];
      if (dono && cobradores[0] !== dono && !dono.repondo && dono.alvo == null) cobradores.push(dono);
      for (const caixa of cobradores) {
        const primeiro = naFila.find((c) => c.estado === 'esperando' && !c.atendido);
        if (!aberta || !primeiro || !caixa || caixa.ocupado || caixa.repondo) continue;
        if (caixa !== cobradores[0] && naFila.filter((c) => !c.atendido).length < 2) continue;
        // Fora do lugar e parado (ex.: estava cobrando quando a equipe mudou na venda da loja): volta para o balcão
        if (Math.abs(caixa.x - this.casa(caixa.indice)) >= 2 && caixa.alvo == null) caixa.irPara(this.casa(caixa.indice), () => caixa.olharPara('dir'));
        if (Math.abs(caixa.x - this.casa(caixa.indice)) < 2) {
          primeiro.atendido = true;
          caixa.ocupado = true;
          caixa.atendendo = primeiro;
          caixa.olharPara('dir');
          if (Math.random() < 0.35) caixa.falar(info.frenesi ? FALAS.frenesi : FALAS.cobra);
          caixa.trabalhar(primeiro.vip ? 1100 : info.frenesi ? 350 : 650, () => {
            caixa.ocupado = false;
            caixa.atendendo = null;
            if (primeiro.estado === 'saindo') return;
            const ganho = this.aoComprar(primeiro);
            if (ganho > 0) {
              const reg = this.el.querySelector('.caixa-reg');
              reg.classList.remove('plim'); void reg.offsetWidth; reg.classList.add('plim');
              if (primeiro.vip) {
                this.flutuar('+' + this.formatar(ganho), 'ganho vip' + (primeiro.dourado ? ' dourado' : ''), this.balcaoX + 14, 104);
                this.moeda(false, 7);
                this.festa('🤑');
              } else {
                this.flutuar('+' + this.formatar(ganho), 'ganho', this.balcaoX + 14, 112);
                this.moeda();
              }
            }
            primeiro.el.classList.remove('com-item');
            primeiro.el.classList.add('com-sacola');
            primeiro.emote(primeiro.vip ? '😍' : Math.random() < 0.5 ? '😊' : '🛍️', 900);
            this.mandarEmbora(primeiro);
          });
        }
      }

      // Reposição: o motor diz quem está repondo (Estoquista ou, sem ele, o dono)
      const repondo = aberta && info.prateleira ? info.prateleira.repondo : null;
      let repositor = repondo === 'estoquista' ? this.papel('estoquista') : repondo === 'dono' ? dono : null;
      // Sozinho na loja, o dono atende a fila primeiro e repõe depois
      if (repositor === dono && this.quemCobra() === dono && naFila.some((c) => !c.atendido)) repositor = null;
      for (const f of this.funcionarios) {
        if (f === repositor) {
          if (!f.repondo && !f.ocupado) {
            f.repondo = true;
            f.irPara(this.pratX + (f.papel === 'dono' ? -8 : 22), () => {
              f.olharPara('esq'); f.el.classList.add('trabalha'); f.naPrateleira = true;
              f.falar(info.prateleira && info.prateleira.itens <= 0 ? FALAS.acabou : FALAS.repoe);
            });
          }
        } else if (f.repondo) {
          f.repondo = false; f.naPrateleira = false;
          f.el.classList.remove('trabalha');
          f.irPara(this.casa(f.indice), () => f.olharPara('dir'));
        }
      }

      // Dono com a equipe completa: supervisiona dando uma volta pela loja
      this.ocioso -= dt;
      if (this.ocioso <= 0) {
        this.ocioso = 8 + Math.random() * 7;
        const completa = ['caixa', 'vendedor', 'estoquista'].every((p) => this.papel(p));
        if (dono && aberta && completa && !dono.ocupado && !dono.repondo && dono.alvo == null) {
          const ponto = this.pratX + 50 + Math.random() * (this.balcaoX - this.pratX);
          dono.irPara(ponto, () => { dono.emote(sorteia(['👀', '👍', '🙂', '📋']), 1200); setTimeout(() => { if (!dono.repondo) dono.irPara(this.casa(0), () => dono.olharPara('dir')); }, 1600); });
        }
      }

      this.funcionarios.forEach((f) => {
        f.passo(dt);
        if (f.cansado && aberta && (f.bocejo -= dt) <= 0) { f.bocejo = 6 + Math.random() * 4; f.emote('🥱', 1500); }
      });
      this.clientes.forEach((c) => c.passo(dt));
    }

    passante() {
      const p = document.createElement('div');
      const volta = Math.random() < 0.5;
      p.className = 'passante' + (volta ? ' volta' : '') + (Math.random() < 0.2 ? ' cachorro' : '');
      p.style.setProperty('--cor', sorteia(ROUPAS));
      p.style.setProperty('--pele', sorteia(PELES));
      p.style.animationDuration = (5 + Math.random() * 3) + 's';
      p.innerHTML = '<i class="pc"></i><i class="pb"></i>';
      this.el.querySelector('.janela .passantes').appendChild(p);
      setTimeout(() => p.remove(), 8500);
      // A mesma rua vista pela porta de vidro: a pessoa passa bem perto, maior e mais rápida
      if (Math.random() < 0.7) setTimeout(() => {
        const q = p.cloneNode(true);
        q.style.animationDuration = (3.2 + Math.random() * 1.5) + 's';
        this.el.querySelector('.porta .passantes').appendChild(q);
        setTimeout(() => q.remove(), 5200);
      }, 400 + Math.random() * 1500);
    }

    // info.peca = { id, frase, pedindo, poderAtivo } ou null (ramo sem peça)
    atualizarPeca(p) {
      const el = this.el.querySelector('.peca');
      const id = p ? p.id : '';
      if (id !== this.pecaAtual) {
        Object.keys(PECAS_ARTE).forEach((k) => this.el.classList.toggle('peca-' + k, k === id));
        el.hidden = !p;
        el.querySelector('.peca-arte').innerHTML = p ? PECAS_ARTE[p.id] || '' : '';
        this.pecaAtual = id;
      }
      if (!p) return;
      el.classList.toggle('pedindo', !!p.pedindo);
      el.classList.toggle('ativo', !!p.poderAtivo);
      const b = el.querySelector('.peca-balao');
      if (b.textContent !== (p.frase || '')) b.textContent = p.frase || '';
    }

    novoCliente() {
      const compra = this.gerarCliente();
      // Clientes que esperaram a loja esvaziar chegam juntos e pagam cada um a sua compra
      const extra = this.grupoEspera || 0;
      this.grupoEspera = 0;
      for (let i = 0; i < extra; i++) { const o = this.gerarCliente(); compra.valor += o.valor; compra.itens = (compra.itens || 1) + (o.itens || 1); compra.vip = compra.vip || o.vip; compra.dourado = compra.dourado || o.dourado; }
      const vip = !!compra.vip; // um VIP no meio do grupo também aparece de coroa
      const c = new Boneco(this, {
        camada: 'frente', classe: 'cliente' + (vip ? ' vip' : ''), x: this.portaX, vel: (vip ? 45 : 50 + Math.random() * 20) * (this.info.frenesi ? 1.6 : 1),
        cores: vip
          ? { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: '#2a2a33', calca: '#2a2a33', penteado: sorteia(['curto', 'coque', 'longo']), oculos: true }
          : this.info.evento === 'jogoTv' && Math.random() < 0.7
            // Dia de jogo: camisa amarela de gola verde (sem escudo) e bermuda azul
            ? { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: '#f5c518', calca: '#1f4fa0', gola: '#1e9b4a', penteado: sorteia(PENTEADOS), bone: null, oculos: false }
            : { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: sorteia(ROUPAS), calca: sorteia(['#3b3b4a', '#2f4f6f', '#5b4636']),
            penteado: sorteia(PENTEADOS), bone: Math.random() < 0.15 ? sorteia(ROUPAS) : null, oculos: Math.random() < 0.15 },
      });
      c.estado = 'prateleira';
      c.valor = compra.valor;
      c.itens = compra.itens || 1;
      c.grupo = 1 + extra;
      if (c.grupo > 1) c.el.insertAdjacentHTML('beforeend', `<div class="grupo">×${c.grupo}</div>`);
      else if (c.itens > 1) c.el.classList.add('leva-mais');
      // Pet shop: alguns clientes chegam com o bichinho do lado
      if (this.ramoAtual === 'petshop' && !vip && Math.random() < 0.4) c.el.insertAdjacentHTML('beforeend', '<div class="bichinho">' + sorteia(['🐕', '🐈', '🐩']) + '</div>');
      c.vip = vip;
      if (vip && this.aoVipDuplo && this.clientes.filter((x) => x.vip && x !== c && x.estado !== 'saindo').length >= 1) this.aoVipDuplo();
      c.el.classList.add('chega');
      this.abrirPorta();
      if (this.pet && this.pet.aoCliente) this.pet.aoCliente(c);
      if (compra.dourado) { c.dourado = true; c.el.classList.add('dourado'); setTimeout(() => c.emote('🌟', 1600), 300); }
      if (vip) {
        c.el.insertAdjacentHTML('afterbegin', '<div class="coroa">👑</div>');
        setTimeout(() => c.emote('💎', 1600), 300);
        this.el.classList.remove('brilho-vip'); void this.el.offsetWidth; this.el.classList.add('brilho-vip');
        if (this.aoVip) this.aoVip(c);
      }
      this.clientes.push(c);
      if (this.aoCliente) this.aoCliente(c);
      // Vendedor recebe na porta
      const v = this.quemRecebe();
      if (v && !v.ocupado) { v.olharPara('dir'); setTimeout(() => v.falar(vip ? FALAS.recebeVip : FALAS.recebe.concat(saudacao()), vip), 250); }
      // Primeiro a prateleira: pega 1 produto (ou desiste se estiver vazia)
      const lugar = this.pratX + 12 + Math.random() * 34;
      c.irPara(lugar, () => {
        if (c.estado !== 'prateleira') return;
        c.olharPara('esq');
        if (v && Math.random() < 0.15) v.falar(FALAS.promo);
        c.trabalhar(this.info.frenesi ? 250 : 450, () => {
          if (c.estado !== 'prateleira') return;
          const r = this.aoPegar(c);
          if (r === 'pegou') {
            c.el.classList.add('com-item');
            c.estado = 'entrando';
          } else {
            c.falar(r === 'vazia' ? FALAS.vazia : FALAS.desiste, true);
            c.el.classList.add('desistiu');
            this.mandarEmbora(c);
          }
        });
      });
    }
    // Item novo na prateleira: pop
    popPrateleira() {
      const p = this.el.querySelector('.prateleira');
      p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
    }

    // Panfleteiro do rival: entra, faz propaganda no meio da loja e sai; às vezes leva um cliente da fila
    panfletar() {
      if (this.panfleteiro) return;
      const a = this.panfleteiro = new Boneco(this, { camada: 'frente', classe: 'panfleteiro', x: this.portaX, vel: 80,
        cores: { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: '#f6f1e6', calca: '#3b4a6b', penteado: sorteia(PENTEADOS), bone: '#d9443b', colete: '#f08a24', panfletos: true } });
      this.abrirPorta();
      this.clientes.push(a);
      a.estado = 'panfleteiro';
      a.irPara(this.balcaoX + 70, () => {
        a.olharPara('dir');
        a.falar(['Promoção lá do lado!', 'Pega um panfleto!', 'Lá é tudo mais barato!'], true);
        const f = this.funcionarios[0];
        if (f) setTimeout(() => f.emote('😠', 1600), 500);
        const alvo = Math.random() < 0.5 && this.clientes.find((c) => c.estado === 'esperando' && !c.atendido);
        if (alvo) setTimeout(() => {
          if (alvo.estado !== 'esperando' || alvo.atendido) return;
          if (alvo.el.classList.contains('com-item')) { alvo.el.classList.remove('com-item'); this.aoDevolver(); }
          alvo.falar(['Lá do lado tá mais barato!', 'Vou lá ver!'], true);
          this.mandarEmbora(alvo);
        }, 900);
        setTimeout(() => a.irPara(this.portaX, () => {
          this.abrirPorta();
          a.remover(); this.clientes = this.clientes.filter((x) => x !== a); this.panfleteiro = null;
        }), 2000);
      });
    }

    mandarEmbora(c) {
      c.estado = 'saindo';
      c.irPara(this.portaX, () => {
        c.el.classList.add('vai');
        this.abrirPorta();
        setTimeout(() => { c.remover(); this.clientes = this.clientes.filter((x) => x !== c); }, 350);
      });
    }

    // Alguém já chegou na prateleira e está repondo? (o motor só enche a prateleira assim)
    repositorNaPrateleira() { return this.funcionarios.some((f) => f.repondo && f.naPrateleira); }

    reporEstoque(f, emoji) {
      if (f.ocupado || f.repondo) { if (emoji) f.emote(emoji, 1200); return; }
      f.ocupado = true;
      if (emoji) f.emote(emoji, 1200);
      f.irPara(this.pratX + ((f.indice || 0) % 2 ? 22 : -8), () => {
        f.olharPara('esq');
        f.trabalhar(1200, () => {
          f.irPara(this.casa(f.indice), () => { f.olharPara('dir'); f.ocupado = false; });
        });
      });
    }

    // ---------- Efeitos ----------
    flutuar(txt, classe, x, y) {
      const d = document.createElement('div');
      d.className = 'flutua ' + (classe || '');
      d.textContent = txt;
      d.style.left = x + 'px'; d.style.top = y + 'px';
      this.camadas.efeitos.appendChild(d);
      setTimeout(() => d.remove(), 1600);
    }
    moeda(saindo, quantas) {
      for (let i = 0; i < (quantas || (saindo ? 4 : 1)); i++) {
        const m = document.createElement('div');
        m.className = 'moeda' + (saindo ? ' sai' : '');
        m.style.left = (this.balcaoX + 18 + (Math.random() * 20 - 10)) + 'px';
        m.style.animationDelay = (i * 0.08) + 's';
        this.camadas.efeitos.appendChild(m);
        setTimeout(() => m.remove(), 1200);
      }
    }
    festa(emoji) {
      if (this.reduzido) return; // menos animação: sem confete
      const cores = ['#e8833a', '#7fd1a3', '#d8a937', '#4f7cac', '#c8452f'];
      for (let i = 0; i < 26; i++) {
        const p = document.createElement('i');
        p.className = 'confete';
        p.style.left = (Math.random() * this.W) + 'px';
        p.style.background = cores[i % cores.length];
        p.style.animationDelay = (Math.random() * 0.4) + 's';
        p.style.setProperty('--gira', (Math.random() * 720 - 360) + 'deg');
        this.camadas.efeitos.appendChild(p);
        setTimeout(() => p.remove(), 2200);
      }
      this.funcionarios.forEach((f) => { f.pular(); if (emoji) f.emote(emoji, 1800); });
    }
    tremer() { this.el.classList.remove('treme'); void this.el.offsetWidth; this.el.classList.add('treme'); }

    // ---------- O jogador fez algo ----------
    evento(tipo, dados) {
      dados = dados || {};
      const f = this.funcionarios[0];
      switch (tipo) {
        case 'melhoria':
          if (dados.chave === 'estoque') {
            this.caixaEntrega();
            if (f) this.reporEstoque(f, '📦');
          } else if (dados.chave === 'divulgacao') {
            if (f) { f.pular(); f.emote('📣', 1500); }
            this.proximoCliente = 0.2; // chega gente logo
            setTimeout(() => { if (this.clientes.length < (this.info.frenesi ? 8 : 6) && !this.info.crise && !this.info.falida) this.novoCliente(); }, 900);
          } else {
            if (f) { f.pular(); f.emote('⭐', 1500); }
            this.flutuar(dados.chave === 'atendimento' || !dados.nome ? 'Atendimento melhor!' : dados.nome + '!', 'info', this.balcaoX - 40, 60);
          }
          if (dados.custo) this.flutuar('−' + this.formatar(dados.custo), 'gasto', this.balcaoX + 10, 90);
          break;
        case 'pagar': {
          const emo = { boleto: '🧾', calote: '😤', fiscal: '😓', fiado: '📒' }[dados.tipo] || '💸';
          if (f) f.emote(emo, 1500);
          this.moeda(true);
          this.flutuar('−' + this.formatar(dados.valor), 'gasto', this.balcaoX + 10, 90);
          if (dados.tipo === 'fiscal') this.tremer();
          break;
        }
        case 'negociou':
          if (dados.perfeito) { this.festa('🤝'); this.flutuar('Sem juros!', 'ganho', this.balcaoX - 30, 60); }
          else if (f) f.emote(dados.desconto > 0 ? '🙂' : '😬', 1500);
          break;
        case 'problema':
          if (f) { f.emote('❗', 1800); f.pular(); }
          break;
        case 'cobrado':
          this.tremer();
          if (f) f.emote('😱', 1800);
          this.moeda(true);
          break;
        case 'crise-acao':
          if (dados.sucesso) { this.moeda(); this.flutuar('+' + this.formatar(dados.valor), 'ganho', this.balcaoX + 10, 90); }
          else if (f) f.emote('🙅', 1500);
          break;
        case 'frenesi':
          this.festa('⚡');
          this.flutuar('FRENESI!', 'vip', this.W / 2, 70);
          break;
        case 'conquista':
          this.festa('🏆');
          break;
        case 'talento':
          this.festa('⭐');
          break;
        case 'repor': {
          // toque do jogador na prateleira
          const quem = this.papel('estoquista') || f;
          if (dados.ok) { this.popPrateleira(); this.flutuar('+1', 'info', this.pratX + 20, 70); }
          else if (quem) quem.falar(FALAS.cheia, true);
          break;
        }
        case 'entrega': { // moto da Pizzaria: sai, entrega e volta
          const m = this.el.querySelector('.peca');
          m.classList.remove('saindo'); void m.offsetWidth; m.classList.add('saindo');
          clearTimeout(this.motoVolta); this.motoVolta = setTimeout(() => m.classList.remove('saindo'), 2600);
          if (dados && dados.valor) { this.moeda(); this.flutuar('+' + this.formatar(dados.valor), 'ganho', this.portaX - 30, 150); }
          break;
        }
        case 'rival-abriu': this.proximoPanfleto = 1.5; break;
        case 'rival-fechou': this.flutuar('🎉 O rival fechou!', 'ganho', this.W * 0.5, 140); break;
        case 'guardiao': // o Faísca espantou um problema
          if (this.pet && this.pet.tipo === 'faisca') { this.pet.emote('🔥', 1600); this.pet.faiscas(); }
          this.flutuar('🐉 Espantou!', 'info', this.W * 0.5, 140);
          break;
        case 'agiota': { // 5b: o agiota (terno escuro, óculos escuros e corrente) entra, cobra e vai embora
          if (this.agiota) break;
          const a = this.agiota = new Boneco(this, { camada: 'frente', classe: 'agiota', x: this.portaX, vel: 70,
            cores: { pele: sorteia(PELES), cabelo: '#1f1b18', roupa: '#26262e', calca: '#1b1b22', penteado: 'careca', escuros: true, corrente: true } });
          this.abrirPorta();
          this.clientes.push(a); // anda junto com os clientes (sem entrar na fila)
          a.estado = 'agiota';
          a.irPara(this.balcaoX + 46, () => {
            a.olharPara('esq');
            a.falar(['Cadê o meu?', 'Vim buscar o meu!', 'O prazo acabou!'], true);
            setTimeout(() => { this.tremer(); if (f) f.emote('😰', 1800); this.moeda(true); }, 600);
            setTimeout(() => a.irPara(this.portaX, () => {
              this.abrirPorta();
              a.remover(); this.clientes = this.clientes.filter((x) => x !== a); this.agiota = null;
            }), 2200);
          });
          break;
        }
        case 'toque':
          if (f) f.emote(sorteia(['👋', '😄', '🙌', '💼', '👍']), 1000);
          if (f) f.pular();
          break;
      }
    }

    caixaEntrega() {
      const b = document.createElement('div');
      b.className = 'entrega';
      b.textContent = '📦';
      b.style.left = (this.pratX - 12) + 'px';
      this.camadas.efeitos.appendChild(b);
      setTimeout(() => b.remove(), 1400);
    }
  }

  Cena.svgDono = (v) => svgBoneco(coresDono(v));
  root.Cena = Cena;
})(typeof self !== 'undefined' ? self : this);
