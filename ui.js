// Tela do jogo. As regras ficam em engine.js; os números em config.js.
(function () {
  const C = window.CONFIG;
  const E = window.createEngine(C);
  const SAVE_KEY = 'portas-abertas-save-v1';
  const $ = (id) => document.getElementById(id);

  const ICONES = { boleto: '🧾', calote: '🙅', fiscal: '🕵️' };
  const ICONES_MELHORIA = { estoque: '📦', divulgacao: '📣', atendimento: '🤝', contador: '🧮', lojaOnline: '💻', megafone: '📢' };
  const ICONES_CONQ = { faturamento: '💰', bombeiro: '🧯', fenix: '🔥', negociador: '🤝', expansao: '🏬',
    tapeteVermelho: '👑', freguesia: '🧍', blackFriday: '⚡', cascaGrossa: '🛡️', voltaPorCima: '🔁', cofreCheio: '🏦', lojaCompleta: '🌟' };
  const mmss = (ms) => { const t = Math.ceil(ms / 1000); return t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : `${t}s`; };

  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const R$ = (v) => moeda.format(Math.abs(v) < 0.005 ? 0 : v);
  const R$int = (v) => moeda.format(Math.round(v)).replace(/,00$/, '');
  const pct = (v) => Math.round(v * 100) + '%';
  const menosPct = (v) => (v > 0 ? '−' : '') + pct(v);

  function duracao(ms) {
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
    if (h > 0) return `${h}h${String(m % 60).padStart(2, '0')}`;
    return `${m} min`;
  }

  // ---------- Cena animada ----------
  const cena = new window.Cena($('cena'), {
    formatar: (v) => (v < 100 ? R$(v) : R$int(v)),
    gerarCliente: () => E.rollCustomer(s),
    aoComprar: (cliente) => {
      const ganho = E.receivePurchase(s, cliente);
      if (ganho > 0) {
        pulsarCaixa(ganho);
        if (cliente.vip) { aviso(`👑 Cliente VIP comprou ${R$(ganho)}!`, 'ouro'); salvar(); }
        depoisDeAcaoLeve();
      }
      return ganho;
    },
  });
  $('cena').addEventListener('click', () => cena.evento('toque'));

  // ---------- Carregar / salvar ----------
  let s;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    s = raw ? E.deserialize(raw, Date.now()) : E.newGame(Date.now());
  } catch (e) {
    s = E.newGame(Date.now());
  }
  function salvar() {
    try { localStorage.setItem(SAVE_KEY, E.serialize(s)); } catch (e) { /* sem espaço */ }
  }

  // ---------- Avisos ----------
  function aviso(txt, classe) {
    const d = document.createElement('div');
    d.className = 'aviso' + (classe ? ' ' + classe : '');
    d.textContent = txt;
    $('avisos').appendChild(d);
    setTimeout(() => d.remove(), 3700);
  }

  // ---------- Janelas ----------
  let janelaAtual = null; // 'resumo' | 'minigame' | 'crise' | 'falencia' | 'menu'
  function abrir(tipo, html, opcoes) {
    janelaAtual = tipo;
    const j = $('janela');
    j.className = 'janela' + (opcoes && opcoes.classe ? ' ' + opcoes.classe : '');
    j.innerHTML = html;
    $('modal').hidden = false;
    j.scrollTop = 0;
  }
  function fechar() {
    janelaAtual = null;
    $('modal').hidden = true;
    $('janela').innerHTML = '';
    pararMinigame();
    verificarEstado();
  }
  $('modal').addEventListener('click', (ev) => {
    if (ev.target === $('modal') && (janelaAtual === 'resumo' || janelaAtual === 'menu')) fechar();
  });

  // ---------- Resumo do tempo fora ----------
  function mostrarResumo(r) {
    const saldo = r.sales - r.expenses;
    const limitado = r.elapsedMs > r.simulatedMs && !s.crisis;
    abrir('resumo', `
      <h3>Bem-vindo de volta!</h3>
      <p>Você ficou fora por <b>${duracao(r.elapsedMs)}</b>.
      ${limitado ? `A loja rendeu só as primeiras ${E.maxOfflineHours(s)}h.<br><small>Dica: a evolução Loja online aumenta esse limite.</small>` : ''}</p>
      <div class="resumo">
        <div><span>Vendas</span><span class="pos">+ ${R$(r.sales)}</span></div>
        <div><span>Despesas</span><span class="neg">− ${R$(r.expenses)}</span></div>
        <div><span>Saldo</span><span class="${saldo >= 0 ? 'pos' : 'neg'}">${saldo >= 0 ? '+' : '−'} ${R$(Math.abs(saldo))}</span></div>
      </div>
      <p>${r.newProblems ? `Chegaram <b>${r.newProblems}</b> problema(s).` : 'Nenhum problema novo.'}
      ${s.problems.length >= C.problemas.maximoPendentes ? ' As pendências estão no limite.' : ''}
      ${r.crisis ? ' <b class="neg">O caixa zerou e a loja entrou em crise.</b>' : ''}</p>
      <button class="btn grande" data-acao="fechar">Bora resolver</button>`);
  }

  // ---------- Crise e falência ----------
  let ultimoResultadoCrise = '';
  function mostrarCrise() {
    const acoes = Object.entries(C.crise.acoes).map(([k, a]) => {
      const usado = s.crisis.used[k];
      return `<div class="cartao">
        <div class="info"><div class="titulo">${a.nome}</div><div class="sub">${a.descricao}</div></div>
        <div class="acoes"><button class="btn ${usado ? 'claro' : 'vermelho'}" data-acao="crise" data-k="${k}" ${usado ? 'disabled' : ''}>${usado ? 'Usado' : 'Tentar'}</button></div>
      </div>`;
    }).join('');
    const restantes = Object.keys(C.crise.acoes).filter((k) => !s.crisis.used[k]).length;
    abrir('crise', `
      <h3>🚨 Crise!</h3>
      <p>O caixa está em <b class="neg">${R$(s.cash)}</b> e a loja parou de vender.
      Volte ao positivo com as ações abaixo. Cada uma só pode ser usada uma vez.</p>
      <p class="dica" style="margin:0">Restam <b>${restantes}</b> tentativa(s). Se todas falharem, a empresa quebra.</p>
      ${ultimoResultadoCrise ? `<p class="resultado">${ultimoResultadoCrise}</p>` : ''}
      <div style="margin-top:12px">${acoes}</div>`, { classe: 'crise' });
  }

  function mostrarFalencia() {
    const r = E.TIPOS.map((t) => `<div class="resist"><div class="pct">${menosPct(E.resistance(s, t))}</div><div class="nome">${C.problemas.tipos[t].resistencia}</div></div>`).join('');
    const conq = Object.keys(s.achievements).length;
    abrir('falencia', `
      <h3>A loja nº ${s.run} quebrou</h3>
      <p>Faturou <b>${R$int(s.earnedThisRun)}</b> enquanto esteve aberta. Faz parte: cada tombo deixa você mais preparado.</p>
      <p><b>Você leva para a próxima loja:</b></p>
      <div class="grade3">${r}</div>
      <p>e <b>${conq}</b> conquista(s) com seus bônus.</p>
      <button class="btn grande" data-acao="recomecar">Abrir a loja nº ${s.run + 1}</button>`, { classe: 'crise' });
  }

  function verificarEstado() {
    if (janelaAtual) return;
    if (s.bankrupt) mostrarFalencia();
    else if (s.crisis) mostrarCrise();
  }

  // ---------- Minigame ----------
  let mg = null;
  function abrirMinigame(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p) return;
    const cheio = E.problemCost(s, p, 0);
    abrir('minigame', `
      <h3>Negociar o boleto</h3>
      <p>Boleto de <b>${R$int(p.amount)}</b> com <b>${R$int(cheio.punishment)}</b> de juros.
      Toque quando o ponteiro estiver no centro verde. Quanto mais perto, menos juros.</p>
      <div class="trilho" id="trilho"><div class="alvo"></div><div class="ponteiro" id="ponteiro"></div></div>
      <div class="legenda"><span>juros cheios</span><span>sem juros</span><span>juros cheios</span></div>
      <p class="resultado" id="mgResultado"></p>
      <button class="btn grande laranja" id="mgBotao" data-acao="mg-tocar">Fechar acordo!</button>
      <button class="btn grande claro" data-acao="fechar">Desistir</button>`);
    mg = { id, inicio: performance.now(), pos: 0, parado: false, raf: 0 };
    const anima = (t) => {
      if (!mg || mg.parado) return;
      const fase = ((t - mg.inicio) / 1000) * C.minigame.voltasPorSegundo; // voltas
      const tri = 1 - 4 * Math.abs((fase % 1) - 0.5); // -1..1 (onda triangular)
      mg.pos = tri;
      const el = $('ponteiro');
      if (el) el.style.left = (50 + tri * 50) + '%';
      mg.raf = requestAnimationFrame(anima);
    };
    mg.raf = requestAnimationFrame(anima);
    // tocar na barra também vale
    $('trilho').addEventListener('pointerdown', () => tocarMinigame());
  }
  function pararMinigame() { if (mg) { cancelAnimationFrame(mg.raf); mg = null; } }

  function tocarMinigame() {
    if (!mg || mg.parado) return;
    mg.parado = true;
    cancelAnimationFrame(mg.raf);
    const p = s.problems.find((x) => x.id === mg.id);
    if (!p) return fechar();
    const r = E.minigameResult(s, mg.pos);
    const c = E.resolveProblem(s, p.id, r.discount);
    cena.evento('negociou', { perfeito: r.perfect, desconto: r.discount });
    if (c) cena.evento('pagar', { tipo: 'boleto', valor: c.total });
    const txt = r.perfect ? '🎯 Perfeito! Sem juros.' :
      r.discount > 0 ? `Desconto de ${pct(r.discount)} nos juros` : 'Não rolou. Juros cheios.';
    $('mgResultado').textContent = txt;
    $('mgResultado').className = 'resultado ' + (r.discount > 0 ? 'pos' : 'neg');
    const b = $('mgBotao');
    b.textContent = `Pago: ${R$int(c ? c.total : 0)} · continuar`;
    b.dataset.acao = 'fechar';
    b.className = 'btn grande';
    b.nextElementSibling.remove();
    depoisDeAcao();
  }

  // ---------- Menu: backup ----------
  function abrirMenu() {
    const codigo = E.exportBackup(s);
    abrir('menu', `
      <h3>Backup</h3>
      <p class="dica" style="margin:0">O jogo salva sozinho neste aparelho. Guarde um backup se for limpar o Safari ou trocar de celular.</p>
      <p><b>Exportar</b>: copie o código abaixo e guarde (Notas, WhatsApp para você mesmo…).</p>
      <textarea readonly id="bkpOut">${codigo}</textarea>
      <div class="linha-btn">
        <button class="btn" data-acao="copiar">Copiar</button>
        <button class="btn claro" data-acao="baixar">Salvar arquivo</button>
      </div>
      <hr>
      <p><b>Importar</b>: cole um código de backup ou escolha o arquivo.</p>
      <textarea id="bkpIn" placeholder="EMPREENDEDOR1:..."></textarea>
      <div class="linha-btn">
        <button class="btn" data-acao="importar">Importar código</button>
        <label class="btn claro" style="display:flex;align-items:center;justify-content:center">Abrir arquivo
          <input type="file" id="bkpArquivo" accept=".txt,.json,text/plain,application/json" hidden></label>
      </div>
      <hr>
      <p class="dica" style="margin:0">Loja nº ${s.run} · ${s.stats.bankruptcies} falência(s) · ${s.stats.crisesSurvived} crise(s) superada(s) · ${s.stats.problemsResolved} problema(s) resolvido(s)</p>
      <div class="linha-btn">
        <button class="btn vermelho" data-acao="apagar">Apagar tudo</button>
        <button class="btn claro" data-acao="fechar">Fechar</button>
      </div>`);
    $('bkpArquivo').addEventListener('change', async (ev) => {
      const f = ev.target.files[0];
      if (f) importar(await f.text());
    });
  }

  function importar(texto) {
    try {
      const novo = E.importBackup(texto, Date.now());
      s = novo;
      salvar();
      fechar();
      aviso('Backup importado!');
      iniciarSessao();
    } catch (e) {
      aviso('Não deu: ' + e.message);
    }
  }

  async function baixar() {
    const codigo = E.exportBackup(s);
    const nome = `portas-abertas-backup-${new Date().toISOString().slice(0, 10)}.txt`;
    const arquivo = new File([codigo], nome, { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      try { await navigator.share({ files: [arquivo], title: 'Backup Portas Abertas' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- Ações (cliques) ----------
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled) return;
    const acao = b.dataset.acao;
    const id = Number(b.dataset.id);
    const caixaAntes = s.cash;
    if (b.classList.contains('btn')) { b.classList.remove('estalo'); void b.offsetWidth; b.classList.add('estalo'); }
    switch (acao) {
      case 'fechar': fechar(); break;
      case 'pagar': {
        const p = s.problems.find((x) => x.id === id);
        const c = E.resolveProblem(s, id);
        if (c) {
          aviso(`${C.problemas.tipos[p.type].nome}: −${R$int(c.total)}`);
          cena.evento('pagar', { tipo: p.type, valor: c.total });
        }
        depoisDeAcao();
        break;
      }
      case 'negociar': abrirMinigame(id); break;
      case 'mg-tocar': tocarMinigame(); break;
      case 'melhorar': {
        const k = b.dataset.k;
        const custo = E.upgradeCost(s, k);
        if (E.buyUpgrade(s, k)) {
          aviso(`${C.melhorias[k].nome} nível ${s.upgrades[k]}!`);
          cena.evento('melhoria', { chave: k, custo });
        }
        depoisDeAcao();
        break;
      }
      case 'crise': {
        const k = b.dataset.k;
        const r = E.crisisAction(s, k);
        if (!r) break;
        cena.evento('crise-acao', { sucesso: r.success, valor: r.amount });
        ultimoResultadoCrise = r.success ? `<span class="pos">+${R$int(r.amount)}</span>` : '<span class="neg">O banco negou.</span>';
        if (r.recovered) { ultimoResultadoCrise = ''; janelaAtual = null; fechar(); aviso('Ufa! A loja saiu da crise. 💪', 'ouro'); }
        else if (r.bankrupt) { ultimoResultadoCrise = ''; janelaAtual = null; mostrarFalencia(); }
        else mostrarCrise();
        depoisDeAcao();
        break;
      }
      case 'recomecar':
        s = E.restart(s, Date.now());
        salvar();
        fechar();
        aviso(`Loja nº ${s.run} aberta. Boa sorte!`);
        break;
      case 'menu': abrirMenu(); break;
      case 'frenesi':
        if (E.activateFrenzy(s)) {
          aviso('⚡ Frenesi! Corre que a loja vai lotar!', 'ouro');
          cena.evento('frenesi');
          salvar();
        }
        break;
      case 'copiar': {
        const t = $('bkpOut');
        try { await navigator.clipboard.writeText(t.value); aviso('Código copiado!'); }
        catch (e) { t.select(); document.execCommand('copy'); aviso('Código copiado!'); }
        break;
      }
      case 'baixar': baixar(); break;
      case 'importar': importar($('bkpIn').value); break;
      case 'apagar':
        if (confirm('Apagar todo o progresso, inclusive resistências e conquistas? Não dá para desfazer.')) {
          s = E.newGame(Date.now());
          salvar();
          fechar();
          aviso('Progresso apagado.');
        }
        break;
    }
    pulsarCaixa(s.cash - caixaAntes);
    desenhar();
  });
  $('btnMenu').addEventListener('click', abrirMenu);

  function pulsarCaixa(delta) {
    if (Math.abs(delta) < 0.5) return;
    const el = $('caixa');
    el.classList.remove('pulsa-mais', 'pulsa-menos'); void el.offsetWidth;
    el.classList.add(delta > 0 ? 'pulsa-mais' : 'pulsa-menos');
  }

  function depoisDeAcao() {
    for (const k of E.checkAchievements(s)) {
      const a = C.conquistas[k];
      aviso(`🏆 ${a.nome} · ${a.bonus}`, 'ouro');
      cena.evento('conquista');
    }
    salvar();
    desenhar();
    if (!janelaAtual) verificarEstado();
  }

  // ---------- Desenho ----------
  const ultimo = {};
  function trocar(id, html) { if (ultimo[id] !== html) { ultimo[id] = html; $(id).innerHTML = html; } }

  function desenhar() {
    const fr = E.frenzyState(s);
    const bf = $('btnFrenesi');
    bf.className = 'frenesi-btn ' + fr.status;
    bf.disabled = fr.status !== 'pronto' || !!s.crisis || s.bankrupt;
    const durSeg = Math.round((C.frenesi.duracaoSeg + (s.upgrades.megafone || 0) * C.melhorias.megafone.frenesiSegExtra + E.bonus(s, 'frenesiSegExtra')));
    $('frenesiTxt').textContent = fr.status === 'ativo' ? `⚡ FRENESI! ${mmss(fr.restanteMs)}`
      : fr.status === 'recarregando' ? `Frenesi recarregando · ${mmss(fr.restanteMs)}`
      : s.crisis || s.bankrupt ? 'Frenesi indisponível na crise'
      : `⚡ Frenesi de vendas · ${String(C.frenesi.multiplicadorClientes).replace('.', ',')}× clientes por ${durSeg}s`;
    $('frenesiBarra').style.width = fr.status === 'pronto' ? '100%'
      : fr.status === 'ativo' ? (100 * fr.restanteMs / fr.totalMs) + '%'
      : (100 * (1 - fr.restanteMs / fr.totalMs)) + '%';
    cena.atualizar({
      frenesi: fr.status === 'ativo', upgradesTodos: s.upgrades,
      vendas: E.salesPerMin(s), clientesPorMin: E.clientsPerMin(s), crise: !!s.crisis, falida: s.bankrupt,
      upgrades: s.upgrades, pendentes: s.problems.length,
    });
    $('nomeLoja').textContent = `Loja nº ${s.run}` + (s.crisis ? ' · EM CRISE' : s.bankrupt ? ' · FALIDA' : '');
    $('caixa').textContent = R$(s.cash);
    $('caixa').classList.toggle('neg', s.cash < 0);
    $('vendas').textContent = s.crisis || s.bankrupt ? R$(0) : R$(E.salesPerMin(s));
    $('despesas').textContent = R$(E.expensesPerMin(s));
    const fx = E.spendRange(s);
    $('infoClientes').textContent = s.crisis || s.bankrupt ? 'Sem clientes enquanto a loja está parada'
      : `🧍 ${E.clientsPerMin(s).toFixed(1).replace('.', ',')} clientes/min · gastam ${R$(fx.min)}–${R$(fx.max)} · VIP ${pct(E.vipChance(s))}`;

    // Pendências
    const max = C.problemas.maximoPendentes;
    $('contPend').textContent = `${s.problems.length}/${max}`;
    $('dicaPend').textContent = s.problems.length
      ? `Cada pendência corta ${pct(C.problemas.quedaVendasPorPendente)} das vendas. Com ${max} pendentes, a próxima cobra a mais antiga sozinha.`
      : '';
    const travado = s.crisis || s.bankrupt;
    trocar('problemas', s.problems.length ? s.problems.map((p) => {
      const def = C.problemas.tipos[p.type];
      const c = E.problemCost(s, p);
      const res = E.resistance(s, p.type);
      const detalhe = p.type === 'boleto'
        ? `${R$int(p.amount)} + ${R$int(c.punishment)} de juros`
        : `${def.punicao}: ${R$int(c.total)}`;
      return `<div class="cartao problema">
        <div class="emoji">${ICONES[p.type]}</div>
        <div class="info"><div class="titulo">${def.nome}</div>
          <div class="sub">${detalhe}${res ? ` · resistência −${pct(res)}` : ''}</div></div>
        <div class="acoes">
          ${p.type === 'boleto' ? `<button class="btn laranja" data-acao="negociar" data-id="${p.id}" ${travado ? 'disabled' : ''}>Negociar</button>` : ''}
          <button class="btn ${p.type === 'boleto' ? 'claro' : ''}" data-acao="pagar" data-id="${p.id}" ${travado ? 'disabled' : ''}>Pagar</button>
        </div></div>`;
    }).join('') : '<div class="vazio">Tudo em dia. A loja está vendendo sozinha. ☕</div>');

    // Melhorias
    trocar('melhorias', E.MELHORIAS.map((k) => {
      const m = C.melhorias[k], n = s.upgrades[k];
      const maxed = n >= m.nivelMaximo;
      const barras = Array.from({ length: m.nivelMaximo }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      return `<div class="cartao">
        <div class="emoji">${ICONES_MELHORIA[k]}</div>
        <div class="info"><div class="titulo">${m.nome} <small style="color:var(--suave);font-weight:500">nv ${n}</small></div>
          <div class="sub">${m.descricao}</div><div class="niveis">${barras}</div></div>
        <div class="acoes"><button class="btn" data-acao="melhorar" data-k="${k}" ${E.canBuy(s, k) ? '' : 'disabled'}>${maxed ? 'Máx.' : R$int(E.upgradeCost(s, k))}</button></div>
      </div>`;
    }).join(''));

    // Resistências
    trocar('resistencias', E.TIPOS.map((t) => `<div class="resist"><div class="pct">${menosPct(E.resistance(s, t))}</div><div class="nome">${C.problemas.tipos[t].resistencia}</div></div>`).join(''));

    // Conquistas
    const ks = Object.keys(C.conquistas);
    $('contConq').textContent = `${ks.filter((k) => s.achievements[k]).length}/${ks.length}`;
    trocar('conquistas', ks.map((k) => {
      const a = C.conquistas[k], on = !!s.achievements[k];
      return `<div class="cartao conq ${on ? 'on' : ''}">
        <div class="emoji">${ICONES_CONQ[k] || '🏆'}</div>
        <div class="info"><div class="titulo">${a.nome}</div><div class="sub">${a.descricao}</div>
        <div class="bonus">${on ? '✓ ' : ''}${a.bonus}</div></div></div>`;
    }).join(''));
  }

  // ---------- Relógio ----------
  function tique() {
    const r = E.advance(s, Date.now());
    if (r.offline && r.elapsedMs > 0 && !s.bankrupt && (r.simulatedMs > 0 || s.crisis)) {
      if (r.simulatedMs > 0 && !janelaAtual) mostrarResumo(r);
    }
    if (r.forced.length) { cena.evento('cobrado'); pulsarCaixa(-1); }
    if (r.newProblems && !r.offline) cena.evento('problema');
    for (const f of r.forced) aviso(`⚠️ ${C.problemas.tipos[f.type].nome} cobrado sozinho: −${R$int(f.total)}`);
    if (r.newProblems && !r.offline) aviso(`Novo problema: ${C.problemas.tipos[s.problems[s.problems.length - 1].type].nome}`);
    if (r.newProblems || r.forced.length || r.crisis) salvar();
    depoisDeAcaoLeve();
  }
  function depoisDeAcaoLeve() {
    for (const k of E.checkAchievements(s)) { aviso(`🏆 ${C.conquistas[k].nome} · ${C.conquistas[k].bonus}`, 'ouro'); cena.evento('conquista'); }
    desenhar();
    if (!janelaAtual) verificarEstado();
  }

  function iniciarSessao() { tique(); salvar(); }

  iniciarSessao();
  setInterval(tique, 250);
  setInterval(salvar, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) salvar();
    else tique(); // voltou: calcula o tempo fora
  });
  window.addEventListener('pagehide', salvar);

  // Funciona offline e permite instalar na tela inicial
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
