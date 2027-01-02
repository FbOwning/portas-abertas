// Motor do jogo: só regras, sem tela. Tudo aqui é testável no Node.
(function (root) {
  const MIN = 60 * 1000;
  const TIPOS = ['boleto', 'calote', 'fiscal', 'fiado'];
  const SAVE_VERSION = 1;

  function createEngine(C, rng) {
    rng = rng || Math.random;
    const between = (a, b) => a + (b - a) * rng();
    const MELHORIAS = Object.keys(C.melhorias);
    const nivel = (s, k) => s.upgrades[k] || 0;
    const efeito = (k, prop) => (C.melhorias[k] && C.melhorias[k][prop]) || 0;
    // Nível ⭐: o que passa do máximo. As peças (evolução com ramo) crescem em tudo; as outras só no que está em "estrela".
    const estrelas = (s, k) => Math.max(0, nivel(s, k) - ((C.melhorias[k] && C.melhorias[k].nivelMaximo) || 0));
    const cresceNaEstrela = (k, prop) => { const m = C.melhorias[k]; return !!m && (m.ramo ? true : (m.estrela || []).includes(prop)); };
    function nivelEfeito(s, k, prop) {
      const m = C.melhorias[k]; if (!m) return 0;
      const normal = Math.min(nivel(s, k), m.nivelMaximo) * efeito(k, prop);
      const fator = (C.melhoriasEstrela && C.melhoriasEstrela.fator) || 0;
      return normal + (cresceNaEstrela(k, prop) ? estrelas(s, k) * efeito(k, prop) * fator : 0);
    }

    // Talentos da árvore, achatados: { id: { ...def, ramo } }
    const TALENTOS = {};
    for (const r of Object.keys(C.talentos || {})) {
      for (const k of Object.keys(C.talentos[r].itens)) TALENTOS[k] = { ...C.talentos[r].itens[k], ramo: r };
    }

    // Soma um tipo de bônus das conquistas obtidas e dos talentos comprados
    function bonus(s, prop, achievements, skills) {
      const a = achievements || s.achievements || {};
      const sk = skills || (s && s.skills) || {};
      let b = 0;
      for (const k of Object.keys(a)) if (a[k] && C.conquistas[k] && C.conquistas[k][prop]) b += C.conquistas[k][prop];
      for (const k of Object.keys(sk)) if (TALENTOS[k] && TALENTOS[k][prop]) b += TALENTOS[k][prop] * (sk[k] || 0);
      if (sk.maestria > 0 && C.maestria && C.maestria[prop]) b += C.maestria[prop] * sk.maestria;
      const pet = s && s.settings && C.pets.tipos[s.settings.pet];
      if (pet && pet.especial && pet[prop] && petGanho(s, s.settings.pet)) b += pet[prop];
      if (s && s.settings && s.settings.visual && C.visual) b += bonusVisual(s, prop);
      return b;
    }

    // ---------- Estado ----------
    // O que continua de uma loja para a outra
    const PERSISTENTE = ['punishments', 'achievements', 'stats', 'wins', 'stars', 'settings', 'tutorialDone', 'daily', 'skills', 'nomeLoja', 'rede', 'familiaDia', 'alfa', 'series', 'secretas', 'score', 'resistenciaPiso', 'uso'];

    const SETTINGS_PADRAO = { som: true, musica: false, pet: 'gato', petNome: '', escuro: false, letraMaior: false, menosAnimacao: false, rapidoModo: 'melhor', conquistasVistas: 0, titulo: '' };

    // ---------- Boosts ----------
    const BOOSTS = Object.keys(C.boosts || {});
    function boostsLimpos() { return { panfletagem: 0, vip: 0, turno: false, seguro: 0, compras: {} }; }
    function boostAtivo(s, k) {
      const b = s.boosts; if (!b) return false;
      return k === 'turno' ? !!b.turno : s.lastTick < (Number(b[k]) || 0);
    }
    function boostRestaMs(s, k) { return k === 'turno' || !s.boosts ? 0 : Math.max(0, (Number(s.boosts[k]) || 0) - s.lastTick); }
    function boostCost(s, k) {
      const n = (s.boosts && s.boosts.compras && s.boosts.compras[k]) || 0;
      return Math.max(100, Math.round(baseSalesPerMin(s) * C.boosts[k].custoMin * Math.pow(C.boostPrecoSobe || 1, n)));
    }
    function canBuyBoost(s, k) {
      return !!C.boosts[k] && !s.crisis && !s.bankrupt && !boostAtivo(s, k) && s.cash >= boostCost(s, k);
    }
    function buyBoost(s, k, now) {
      if (!canBuyBoost(s, k)) return false;
      const t = now || s.lastTick, b = C.boosts[k];
      s.cash -= boostCost(s, k);
      if (!s.boosts) s.boosts = boostsLimpos();
      s.boosts.compras = s.boosts.compras || {}; s.boosts.compras[k] = (s.boosts.compras[k] || 0) + 1;
      if (k === 'turno') s.boosts.turno = true;
      else s.boosts[k] = t + b.minutos * MIN;
      if (k === 'seguro') s.nextProblemAt = Math.max(s.nextProblemAt, t + b.minutos * MIN);
      s.stats.boosts = (s.stats.boosts || 0) + 1;
      return true;
    }
    const multBoost = (s, k) => boostAtivo(s, k) ? C.boosts[k].multiplicador : 1;

    function newGame(now, carry) {
      carry = carry ? JSON.parse(JSON.stringify(carry)) : {};
      const achievements = carry.achievements || {};
      const skills = carry.skills || {};
      const novato = !carry.run; // jogo novo de verdade, não a loja seguinte
      const s = {
        v: SAVE_VERSION,
        run: carry.run || 1,
        cash: C.caixaInicial + bonus(null, 'caixaExtra', achievements, skills),
        lastTick: now,
        startedAt: now,
        upgrades: Object.fromEntries(MELHORIAS.map((k) => [k, 0])),
        frenzy: { until: 0, readyAt: 0 },
        problems: [],
        nextId: 1,
        nextProblemAt: now + (novato ? C.novato : C.problemas).primeiroProblemaEm * MIN,
        primeiros: novato ? 0 : null, // primeiros passos: índice da meta atual (null = acabou ou não é jogo novo)
        earnedThisRun: 0,
        crisis: null,       // { used: {acao: true}, startedAt }
        bankrupt: false,    // falência: espera o recomeço
        punishments: { boleto: 0, calote: 0, fiscal: 0, fiado: 0, ...(carry.punishments || {}) },
        resistenciaPiso: carry.resistenciaPiso || {}, // resistência de quem jogava antes da curva nova (17/12): ninguém perde
        achievements,
        stats: carry.stats || { problemsResolved: 0, crisesSurvived: 0, bankruptcies: 0, perfects: 0, totalEarned: 0 },
        wins: carry.wins || 0,          // lojas vendidas (metas batidas)
        metaRitmo: 1,
        uso: carry.uso || novoUso(),    // contadores de uso (só no save; vão junto no backup da enquete)
        ordemLoja: [],                  // evoluções na ordem em que entraram nesta loja                   // 1 = meta do ritmo novo (17/12); 0 = loja aberta antes, meta antiga
        stars: carry.stars || 0,        // estrelas ganhas (gastas na árvore de talentos)
        skills,                         // talentos comprados { id: nível }
        nomeLoja: carry.nomeLoja || '', // nome que o jogador deu
        rede: carry.rede || [], // lojas vendidas que viraram filiais
        divida: carry.divida || 0, // saldo do empréstimo, pago com parte das vendas (passa para a loja nova)
        dividaJuros: carry.dividaJuros || 0, // quanto da dívida é juros (para o desconto de quitar)
        aVista: carry.aVista || null,        // empréstimo à vista { saldo, ate } (passa para a loja nova)
        rival: null,                         // concorrente da loja atual { nome, desde, ate, tentarEm, status } (só desta loja)
        agiota: carry.agiota || null,        // dívida com o agiota { principal, desde, proximaVisita } (nunca some)
        familiaDia: carry.familiaDia || '', // último dia em que a família ajudou
        crisesSeguidas: 0, ultimaCriseFim: 0,
        settings: { ...SETTINGS_PADRAO, ...(carry.settings || {}) },
        alfa: !!carry.alfa,           // jogou o teste com amigos (Faísca)
        score: typeof carry.score === 'number' ? carry.score : C.credito.inicial, // score de crédito do dono (0–1000)
        scoreHoraMs: 0,               // tempo jogado sem atraso desde o último ponto por hora
        series: carry.series || {},     // conquistas em séries { serie: nível 1..3 }
        secretas: carry.secretas || {}, // conquistas secretas ganhas
        tutorialDone: !!carry.tutorialDone,
        daily: carry.daily || { day: null, lastDay: null, streak: 0, bonusPendente: 0, missions: [], missionsAt: 0 },
        event: null,                    // { type, until }
        debuffs: {},
        staff: {},                      // funcionários contratados nesta loja
        equipe: {},                     // nível e cansaço { caixa: { xp (min), energia 0–1, cafeEm } } (só desta loja)
        ramo: carry.ramo && C.ramos[carry.ramo] ? carry.ramo : 'loja',
        nextEventAt: now + C.eventos.primeiroEm * MIN,
        gerenteTreino: 0,               // treino do gerente (0–6), só desta loja (zera na venda, como as evoluções)
        boosts: boostsLimpos(),         // boosts ligados { panfletagem: até, vip: até, turno: bool, seguro: até } (zeram na venda)
        order: null,                    // encomenda { cliente, itens, meta, feitos, status, ate, recompensa }
        nextOrderAt: now + (novato ? C.novato.primeiraEncomendaEm : C.encomendas.primeiraEm) * MIN,
      };
      s.upgrades.estoque = Math.min(C.melhorias.estoque.nivelMaximo, bonus(s, 'estoqueInicial'));
      s.startGranted = bonusInicial(s); // talentos de começo já aplicados nesta loja
      s.prateleira = shelfCapacity(s); s.prateleiraRepondo = false; s.prateleiraAcc = 0;
      s.peca = pecaLimpa();
      s.faisca = { ...faiscaLimpo(), guardiaoDia: (carry.faisca && carry.faisca.guardiaoDia) || '' };
      registrarRamo(s);
      return s;
    }

    function carryOf(s) {
      const c = { run: s.run + 1, ramo: s.ramo };
      for (const k of PERSISTENTE) c[k] = s[k];
      c.faisca = { guardiaoDia: (s.faisca && s.faisca.guardiaoDia) || '' };
      return c;
    }

    // Recomeço depois da falência
    function restart(s, now, ramo) {
      const c = carryOf(s);
      c.agiota = s.agiota ? { ...s.agiota } : null; // o agiota não perdoa nem a falência
      if (ramo && ramoLiberado(s, ramo)) c.ramo = ramo;
      return newGame(now, c);
    }

    // ---------- Ramos ----------
    function ramoLiberado(s, k, winsExtra) {
      return !!C.ramos[k] && ((s.wins || 0) + (winsExtra || 0)) >= C.ramos[k].lojasVendidasParaLiberar;
    }
    const ramoMod = (s, prop) => { const r = C.ramos[s.ramo] || C.ramos.loja; return r[prop] == null ? 1 : r[prop]; };
    // Regra da hora (pizzaria): multiplicador de clientes pela hora local do celular
    function ramoHourBand(s, t) {
      const faixas = (C.ramos[s.ramo] || C.ramos.loja).picoPorHora;
      if (!faixas) return null;
      const h = new Date(t == null ? s.lastTick : t).getHours();
      // de > ate: a faixa atravessa a meia-noite (ex.: 17h às 3h)
      return faixas.find((x) => (x.de < x.ate ? h >= x.de && h < x.ate : h >= x.de || h < x.ate)) || null;
    }
    function ramoHourFactor(s, t) { const f = ramoHourBand(s, t); return f ? f.x : 1; }
    // Regra do dia da semana (bar): multiplicador pelo dia local do celular (getDay: 0 = domingo)
    function ramoDayFactor(s, t) {
      const d = (C.ramos[s.ramo] || C.ramos.loja).porDiaDaSemana;
      if (!d) return 1;
      const x = d[new Date(t == null ? s.lastTick : t).getDay()];
      return x == null ? 1 : x;
    }
    const ramoTimeFactor = (s, t) => ramoHourFactor(s, t) * ramoDayFactor(s, t);
    const isPeakHour = (s) => ramoHourFactor(s) > 1;
    // Menor movimento entre agora e o fim de um prazo (encomenda não fica impossível na virada da hora)
    function minHourFactor(s, de, ate) {
      let m = ramoTimeFactor(s, de);
      for (let t = de + MIN; t < ate; t += MIN) m = Math.min(m, ramoTimeFactor(s, t));
      return Math.min(m, ramoTimeFactor(s, ate));
    }
    // Frenesi do ramo: a farmácia aproveita só parte do ganho extra
    function frenzyRamoMult(s, m) {
      const r = C.ramos[s.ramo] || C.ramos.loja;
      return 1 + (m - 1) * (r.frenesiRende == null ? 1 : r.frenesiRende);
    }
    const frenzyMult = (s, m) => (frenzyActive(s) ? frenzyRamoMult(s, m) : 1);
    const frenzyClientsMultiplier = (s) => frenzyRamoMult(s, C.frenesi.multiplicadorClientes);

    // ---------- Funcionários ----------
    const FUNC = Object.keys(C.funcionarios || {});
    function staffEffect(s, prop) {
      let b = 0;
      const sal = prop === 'salarioPorMinuto'; // o nível e o cansaço não mexem no salário
      for (const k of FUNC) if (s.staff && s.staff[k]) b += (C.funcionarios[k][prop] || 0) * (sal ? 1 : staffRende(s, k));
      if (prop === 'salarioPorMinuto') b *= Math.max(0.2, 1 - bonus(s, 'salarioMenor'));
      if (prop === 'maisClientes' && s.staff && s.staff.caixa) b += (C.funcionarios.caixa.maisClientes || 0) * bonus(s, 'caixaRapido') * staffRende(s, 'caixa');
      return b;
    }
    // ---------- Nível e cansaço da equipe ----------
    const novoMembro = () => ({ xp: 0, energia: 1, cafeEm: 0 });
    const membro = (s, k) => (s.staff && s.staff[k] && s.equipe && s.equipe[k]) || null;
    const nivelDoXp = (xp) => 1 + C.equipe.niveisMin.filter((m) => xp >= m).length;
    const estaCansado = (m) => m.energia < C.equipe.cansadoAbaixo;
    // Quanto a pessoa rende em relação ao bônus base (nível 1 e descansada = 1)
    function staffRende(s, k) {
      const m = membro(s, k);
      return m ? (1 + C.equipe.bonusPorNivel * (nivelDoXp(m.xp) - 1)) * (estaCansado(m) ? C.equipe.cansadoRende : 1) : 1;
    }
    function staffRepoe(s) { // velocidade do Estoquista
      const m = membro(s, 'estoquista');
      return m ? (1 + C.equipe.reporPorNivel * (nivelDoXp(m.xp) - 1)) * (estaCansado(m) ? C.equipe.cansadoRende : 1) : 1;
    }
    // Um pouco de serviço: min = minutos de movimento da loja; peso = quanto conta para a experiência
    function trabalhou(s, k, min, peso = 1) {
      const m = membro(s, k);
      if (!m || !(min > 0)) return;
      m.xp += min * peso;
      m.energia = Math.max(0, m.energia - min * (frenzyActive(s) ? C.equipe.frenesiCansa : 1) / C.equipe.energiaMin);
    }
    function staffInfo(s, k) {
      const m = membro(s, k);
      if (!m) return null;
      const N = C.equipe.niveisMin, nivel = nivelDoXp(m.xp), de = N[nivel - 2] || 0, ate = N[nivel - 1];
      return { nivel, max: N.length + 1, progresso: ate == null ? 1 : (m.xp - de) / (ate - de), energia: m.energia, cansado: estaCansado(m),
        rende: staffRende(s, k), repoe: k === 'estoquista' ? staffRepoe(s) : 1, cafeEmMs: Math.max(0, m.cafeEm - s.lastTick), podeCafe: podeCafe(s, k) };
    }
    function podeCafe(s, k) {
      const m = membro(s, k);
      return !!m && !s.crisis && !s.bankrupt && m.energia < 0.95 && s.lastTick >= m.cafeEm;
    }
    function darCafe(s, k) {
      if (!podeCafe(s, k)) return false;
      const m = membro(s, k);
      m.energia = Math.min(1, m.energia + C.equipe.cafe);
      m.cafeEm = s.lastTick + C.equipe.cafeEsperaMin * MIN;
      s.stats.cafes = (s.stats.cafes || 0) + 1;
      return true;
    }

    const hireCost = (s, k) => Math.round(C.funcionarios[k].custo * storeSize(s) * Math.max(0.2, 1 - bonus(s, 'contratoMenor')));
    function staffCount(s) { return FUNC.filter((k) => s.staff && s.staff[k]).length; }
    function canHire(s, k) {
      return !s.crisis && !s.bankrupt && !!C.funcionarios[k] && !s.staff[k] && (s.wins || 0) >= (C.funcionarios[k].libera || 0)
        && s.cash >= hireCost(s, k);
    }
    function hire(s, k) {
      if (!canHire(s, k)) return false;
      s.cash -= hireCost(s, k);
      s.staff[k] = true;
      if (C.equipe.quem.includes(k)) s.equipe[k] = novoMembro();
      s.stats.hires = (s.stats.hires || 0) + 1;
      return true;
    }
    // ---------- Gerente (resolve com o jogo fechado) ----------
    const TREINO_MAX = () => C.gerente.treinoMinutos.length;
    function gerenteChance(s) { return C.gerente.chanceBase + C.gerente.chancePorNivel * Math.min(TREINO_MAX(), s.gerenteTreino || 0); }
    function treinoCost(s) {
      const n = s.gerenteTreino || 0;
      return n >= TREINO_MAX() ? null : Math.max(100, Math.round(baseSalesPerMin(s) * C.gerente.treinoMinutos[n]));
    }
    function canTrain(s) { const c = treinoCost(s); return c != null && !s.crisis && !s.bankrupt && s.cash >= c; }
    function trainGerente(s) {
      if (!canTrain(s)) return false;
      s.cash -= treinoCost(s);
      s.gerenteTreino = (s.gerenteTreino || 0) + 1;
      return true;
    }
    // Momento em que o gerente pode atender este problema (Infinity: não atende)
    function vezDoGerente(p, saiuEm) {
      if (p.cobrador) return Infinity;
      let vez = Math.max(p.createdAt || 0, saiuEm) + C.gerente.esperaMin * MIN;
      // boleto perto do protesto: o gerente corre antes do prazo (mas não antes de o jogador sair)
      if (p.type === 'boleto' && !p.protestado && isFinite(Number(p.jurosDesde))) {
        vez = Math.min(vez, Math.max(saiuEm, Number(p.jurosDesde) + C.boleto.protestoHoras * 60 * MIN - MIN));
      }
      return Math.max(vez, Number(p.gerenteEspera) || 0);
    }
    function proximaAcaoGerente(s, saiuEm) {
      if (!(s.staff && s.staff.gerente) || s.crisis || s.bankrupt) return Infinity;
      return s.problems.reduce((m, p) => Math.min(m, vezDoGerente(p, saiuEm)), Infinity);
    }
    function gerenteAge(s, t, saiuEm, report) {
      if (!(s.staff && s.staff.gerente) || s.crisis || s.bankrupt) return;
      for (const p of s.problems.slice()) {
        if (t < vezDoGerente(p, saiuEm)) continue;
        // paga com o relógio da hora do pagamento (juros e bônus de boleto rápido)
        const relogio = s.lastTick; s.lastTick = Math.max(relogio, t);
        if (s.cash <= problemCost(s, p, 0).total) { s.lastTick = relogio; p.gerenteEspera = t + C.gerente.esperaMin * MIN; continue; } // nunca zera o caixa
        const negociou = rng() < gerenteChance(s);
        const c = resolveProblem(s, p.id, negociou ? C.gerente.desconto : 0);
        s.lastTick = relogio;
        delete p.gerenteEspera;
        if (!c) continue;
        const g = report.gerente || (report.gerente = { negociados: 0, cheios: 0, total: 0, gasto: 0 });
        g[negociou ? 'negociados' : 'cheios']++; g.total++; g.gasto += c.total;
        if (s.crisis || s.bankrupt) break;
        s.stats.gerente = (s.stats.gerente || 0) + 1;
      }
    }

    function dismiss(s, k) {
      if (!s.staff[k] || s.bankrupt) return false;
      delete s.staff[k];
      delete s.equipe[k];
      return true;
    }

    // ---------- Meta da loja ----------
    // ---------- Contadores de uso (para equilibrar o jogo com os saves da enquete) ----------
    function novoUso() { return { botoes: {}, evolucoes: {}, ordemMedia: {}, ordemN: {}, abasMs: {} }; }
    function somar(mapa, k, v) {
      if (!k || Object.keys(mapa).length >= 300 && !(k in mapa)) return; // nunca cresce sem limite
      mapa[k] = (mapa[k] || 0) + v;
    }
    function registrarToque(s, acao) { somar(s.uso.botoes, String(acao).slice(0, 40), 1); }
    function registrarAba(s, aba, ms) { if (ms > 0 && ms < 3600e3) somar(s.uso.abasMs, String(aba).slice(0, 20), Math.round(ms)); }
    function contarEvolucao(s, key) {
      const u = s.uso;
      somar(u.evolucoes, key, 1);
      s.ordemLoja = s.ordemLoja || [];
      if (s.ordemLoja.includes(key)) return;
      s.ordemLoja.push(key);
      const n = (u.ordemN[key] || 0) + 1, pos = s.ordemLoja.length;
      u.ordemMedia[key] = ((u.ordemMedia[key] || 0) * (n - 1) + pos) / n;
      u.ordemN[key] = n;
    }
    function limparUso(o) {
      const u = novoUso();
      if (!o || typeof o !== 'object') return u;
      for (const campo of Object.keys(u)) {
        const m = o[campo];
        if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
        for (const [k, v] of Object.entries(m).slice(0, 300)) if (typeof v === 'number' && isFinite(v) && v >= 0) u[campo][k] = v;
      }
      return u;
    }

    // Meta da loja. Lojas abertas antes do ritmo novo (17/12) ficam com a meta antiga até a venda.
    function goalForWins(wins, ritmoNovo) {
      const M = C.metas, R = M.ritmo, w = wins || 0;
      const fator = ritmoNovo && R ? Math.pow(Math.min(R.maxDias, 1 + R.porLoja * w), R.expoente) : 1;
      return Math.round(M.faturamentoInicial * Math.pow(M.crescimento, w) * fator);
    }
    function goal(s) { return goalForWins(s.wins, s.metaRitmo !== 0); }
    function goalProgress(s) { return Math.min(1, s.earnedThisRun / goal(s)); }
    function canSell(s) { return !s.crisis && !s.bankrupt && s.earnedThisRun >= goal(s); }
    // Vender a loja: ganha estrelas e abre outra, com meta maior
    function sellStore(s, now, ramo) {
      if (!canSell(s)) return null;
      const c = carryOf(s);
      c.wins = (s.wins || 0) + 1;
      c.stars = (s.stars || 0) + C.metas.estrelasPorVenda;
      const nome = s.nomeLoja || `${(C.ramos[s.ramo] || C.ramos.loja).nome} nº ${s.run}`;
      c.divida = s.divida || 0; // vender não perdoa a dívida
      c.dividaJuros = s.dividaJuros || 0;
      c.aVista = s.aVista ? { ...s.aVista } : null;
      c.agiota = s.agiota ? { ...s.agiota } : null;
      c.stats = { ...s.stats, vendasSemCrise: s.teveCrise ? 0 : (s.stats.vendasSemCrise || 0) + 1 };
      if (s.cash < goal(s) * 0.01) c.stats.vendaApertada = true;
      c.rede = [...(s.rede || []), { nome, ramo: s.ramo, porMin: baseSalesPerMin(s) * C.rede.fracao }];
      if (ramo && ramoLiberado(s, ramo, 1)) c.ramo = ramo;
      return newGame(now, c);
    }

    // Quantas lojas de cada ramo já foram vendidas (vira a etiqueta na escolha do próximo negócio)
    function historicoRamos(s) {
      const h = {};
      for (const f of s.rede || []) if (f && C.ramos[f.ramo]) h[f.ramo] = (h[f.ramo] || 0) + 1;
      return h;
    }

    // ---------- Nome da loja ----------
    function cleanStoreName(nome) {
      return String(nome || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, C.nomeLoja.maximoLetras).trim();
    }
    // Dado do nome: sorteia um nome do ramo (nunca igual a "evitar")
    function storeNameIdea(ramo, evitar) {
      const N = C.nomes, R = N.porRamo[ramo] || N.porRamo.loja;
      const pega = (l) => l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
      for (let i = 0; i < 30; i++) {
        const r = rng();
        const n = r < 0.2 ? pega(R.especiais) : `${pega(R.tipos)} ${pega(r < 0.6 ? R.estilos : N.donos)}`;
        if (n.length <= C.nomeLoja.maximoLetras && n !== evitar) return n;
      }
      return R.especiais.find((n) => n !== evitar) || R.especiais[0];
    }
    function setStoreName(s, nome) {
      const n = cleanStoreName(nome);
      if (!n) return false;
      s.nomeLoja = n;
      return true;
    }

    // ---------- Pets e alfa (Atualização 3a) ----------
    function markAlfa(s, dayKey) {
      const ate = C.alfa && C.alfa.ate;
      if (!s.alfa && (!ate || String(dayKey) <= ate)) s.alfa = true;
      return !!s.alfa;
    }
    function petOptions(s) {
      return [...Object.keys(C.pets.tipos).filter((k) => petGanho(s, k)), 'nenhum'];
    }
    function setPet(s, tipo) {
      if (!petOptions(s).includes(tipo)) return false;
      s.settings.pet = tipo;
      return true;
    }
    function cleanPetName(nome) {
      return String(nome || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, C.pets.maximoLetras).trim();
    }
    function petNameIdea(tipo, evitar) {
      const lista = C.pets.nomes[tipo] || C.pets.nomes.gato;
      const pega = (l) => l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
      for (let i = 0; i < 30; i++) {
        const n = rng() < 0.7 ? pega(lista) : `${pega(lista)} ${pega(C.pets.apelidos)}`;
        if (n.length <= C.pets.maximoLetras && n !== evitar) return n;
      }
      return lista.find((n) => n !== evitar) || lista[0];
    }
    // Faísca: toque (cliente dourado) e guardião
    function faiscaLimpo() { return { pedeAte: 0, proximoPedido: 0, dourado: false, guardiaoDia: '' }; }
    function faiscaAtivo(s) { return !!s.alfa && !!s.settings && s.settings.pet === 'faisca'; }
    function faiscaState(s) {
      if (!faiscaAtivo(s)) return null;
      const f = s.faisca || faiscaLimpo();
      return { pedindo: !!f.pedeAte && s.lastTick < f.pedeAte, dourado: !!f.dourado };
    }
    function faiscaInterval() { const [a, b] = C.faisca.intervaloSeg; return between(a, b) * 1000; }
    function faiscaTick(s, now) {
      if (!faiscaAtivo(s)) return;
      const f = s.faisca;
      if (f.pedeAte && now >= f.pedeAte) { f.pedeAte = 0; f.proximoPedido = now + faiscaInterval(); }
      if (!f.proximoPedido) f.proximoPedido = now + faiscaInterval();
      if (!f.pedeAte && now >= f.proximoPedido) f.pedeAte = now + C.faisca.janelaSeg * 1000;
    }
    function tapFaisca(s) {
      const st = faiscaState(s);
      if (!st || !st.pedindo || s.crisis || s.bankrupt) return { ok: false };
      s.faisca.pedeAte = 0;
      s.faisca.proximoPedido = s.lastTick + faiscaInterval();
      s.faisca.dourado = true;
      s.stats.faiscaToques = (s.stats.faiscaToques || 0) + 1;
      return { ok: true };
    }
    // Guardião: no 1º problema do dia (dia = s.daily.day), o problema nem nasce
    function guardiaoEspanta(s, report) {
      if (!faiscaAtivo(s) || !s.daily.day || s.faisca.guardiaoDia === s.daily.day) return false;
      s.faisca.guardiaoDia = s.daily.day;
      report.guardiao = pickType(s);
      s.stats.faiscaEspantou = (s.stats.faiscaEspantou || 0) + 1;
      return true;
    }
    function setPetName(s, nome) {
      const n = cleanPetName(nome);
      if (!n) return false;
      s.settings.petNome = n;
      return true;
    }

    // ---------- Árvore de talentos ----------
    function skillLevel(s, k) { return (s.skills && s.skills[k]) || 0; }
    function starsSpent(s) {
      let t = 0;
      for (const k of Object.keys(s.skills || {})) if (TALENTOS[k]) t += TALENTOS[k].custo * s.skills[k];
      const m = (s.skills && s.skills.maestria) || 0;
      return t + m * (m + 1) / 2; // Maestria: nível n custa n estrelas
    }
    // Tem estrela e algum talento (ou a Maestria) que dá para comprar agora
    const podeGastarEstrelas = (s) => starsAvailable(s) > 0 && (Object.keys(TALENTOS).some((k) => canBuySkill(s, k)) || canBuySkill(s, 'maestria'));
    const maestriaAberta = (s) => Object.keys(TALENTOS).every((k) => skillLevel(s, k) >= TALENTOS[k].max);
    const skillCost = (s, k) => (k === 'maestria' ? skillLevel(s, 'maestria') + 1 : TALENTOS[k] ? TALENTOS[k].custo : Infinity);
    function starsAvailable(s) { return Math.max(0, (s.stars || 0) - starsSpent(s)); }
    function skillUnlocked(s, k) {
      if (k === 'maestria') return maestriaAberta(s);
      const d = TALENTOS[k];
      if (!d) return false;
      return Object.keys(d.requer || {}).every((r) => skillLevel(s, r) >= d.requer[r]);
    }
    function canBuySkill(s, k) {
      if (k === 'maestria') return !!C.maestria && !s.bankrupt && !s.crisis && maestriaAberta(s) && starsAvailable(s) >= skillCost(s, k);
      const d = TALENTOS[k];
      return !!d && !s.bankrupt && !s.crisis && skillLevel(s, k) < d.max && skillUnlocked(s, k) && starsAvailable(s) >= d.custo;
    }
    // Bônus de começo de loja que vêm dos talentos (sem contar conquistas)
    function bonusInicial(s) {
      return { caixa: bonus(s, 'caixaExtra', {}, s.skills || {}), estoque: bonus(s, 'estoqueInicial', {}, s.skills || {}) };
    }
    function buySkill(s, k) {
      if (!canBuySkill(s, k)) return false;
      s.skills = s.skills || {};
      s.skills[k] = skillLevel(s, k) + 1;
      // Talento de começo comprado agora já vale nesta loja (uma vez por loja:
      // refazer a árvore e comprar de novo não dá o bônus outra vez)
      const b = bonusInicial(s), g = s.startGranted || (s.startGranted = { caixa: 0, estoque: 0 });
      if (b.caixa > g.caixa) { s.cash += b.caixa - g.caixa; g.caixa = b.caixa; }
      if (b.estoque > g.estoque) {
        s.upgrades.estoque = Math.max(s.upgrades.estoque, Math.min(C.melhorias.estoque.nivelMaximo, s.upgrades.estoque + b.estoque - g.estoque));
        g.estoque = b.estoque;
      }
      return true;
    }
    // Talento de começo de loja (caixa ou estoque): o bônus já foi pago, então não volta no refazer
    const ehDeComeco = (k) => !!(TALENTOS[k] && (TALENTOS[k].caixaExtra || TALENTOS[k].estoqueInicial));
    // Devolve as estrelas dos outros talentos; os de começo de loja ficam
    function resetSkills(s) {
      if (s.crisis || s.bankrupt) return 0;
      const fica = {};
      for (const k of Object.keys(s.skills || {})) if (ehDeComeco(k) && s.skills[k] > 0) fica[k] = s.skills[k];
      const v = starsSpent(s) - starsSpent({ skills: fica });
      if (!v) return 0;
      s.skills = fica;
      return v;
    }
    const canResetSkills = (s) => !s.crisis && !s.bankrupt && Object.keys(s.skills || {}).some((k) => !ehDeComeco(k) && s.skills[k] > 0);

    // ---------- Economia ----------
    const achievementSalesBonus = (s) => bonus(s, 'bonusVendas');

    // Vendas sem o efeito dos problemas pendentes
    // Tamanho do ponto: 1 na 1ª loja; cada venda multiplica pelo fator da config
    function sizeForWins(wins) {
      const P = C.ponto;
      let t = 1;
      for (let i = 0; i < (wins || 0); i++) t *= P.crescimento[i] != null ? P.crescimento[i] : P.depois;
      return t;
    }
    const storeSize = (s) => sizeForWins(s.wins);
    // Rede de lojas: as filiais rendem um pouco (param junto com a loja na crise e na falência)
    function networkPerMin(s) {
      if (s.crisis || s.bankrupt) return 0;
      return (s.rede || []).reduce((t, f) => t + (Number(f.porMin) || 0), 0);
    }
    function baseSalesPerMin(s) {
      let m = C.vendasPorMinuto * storeSize(s);
      for (const k of MELHORIAS) m *= 1 + nivelEfeito(s, k, 'bonusVendas');
      return m * (1 + achievementSalesBonus(s)) * (1 + staffEffect(s, 'bonusVendas')) * ramoMod(s, 'vendas');
    }

    function debuffActive(s, tipo) { return !!(s.debuffs && s.lastTick < (s.debuffs[tipo] || 0)); }
    function debuffFactor(s, tipo, prop) {
      if (!debuffActive(s, tipo)) return 1;
      const a = Object.values(C.crise.acoes).concat(C.calote ? [C.calote.satisfacao] : [], C.agiota ? [C.agiota] : []).find((x) => x.penalidade && x.penalidade.tipo === tipo);
      if (!a) return 1;
      const v = a.penalidade[prop];
      if (!Array.isArray(v)) return v;
      const i = Number(s.debuffs[tipo + 'Nivel']) || 0;
      return v[Math.max(0, Math.min(v.length - 1, i))];
    }

    // t: instante da conta (o tempo fora do jogo anda em trechos com s.lastTick parado)
    function salesPerMin(s, t = s.lastTick) {
      const cut = Math.min(1, s.problems.length * C.problemas.quedaVendasPorPendente);
      const mens = (C.ramos[s.ramo] || C.ramos.loja).mensalidades || 0; // Academia: essa parte não cai com pendências
      const rival = rivalAberto(s) ? 1 - C.concorrente.roubaClientes : 1; // o rival leva o movimento, aberto ou fechado
      return baseSalesPerMin(s) * (mens + (1 - mens) * (1 - cut)) * rival * multBoost(s, 'panfletagem') * multNatal(t);
    }
    // Parte das vendas que vai para a dívida do empréstimo (por minuto)
    function debtPerMin(s, t = s.lastTick) {
      if (!(s.divida > 0)) return 0;
      return salesPerMin(s, t) * (C.crise.acoes.emprestimo.divida.parteDasVendas + bonus(s, 'dividaMaisRapida'));
    }

    // ---------- Clientes ----------
    // Clientes por minuto sem frenesi nem evento
    function baseClientsPerMin(s) {
      return C.clientes.porMinuto * (1 + nivelEfeito(s, 'divulgacao', 'maisClientes'))
        * (1 + staffEffect(s, 'maisClientes') + bonus(s, 'clientesExtra')) * ramoMod(s, 'clientes') * ramoTimeFactor(s)
        * debuffFactor(s, 'medo', 'clientes') * debuffFactor(s, 'agiota', 'clientes')
        * (rivalAberto(s) ? 1 - C.concorrente.roubaClientes : 1);
    }
    function clientsPerMin(s) {
      if (s.crisis || s.bankrupt) return 0;
      return baseClientsPerMin(s) * frenzyMult(s, C.frenesi.multiplicadorClientes) * (eventEffect(s, 'clientes') || 1)
        * pieceMult(s, 'clientes') * multBoost(s, 'panfletagem') * multNatal(s.lastTick);
    }

    // ---------- Eventos ----------
    function eventActive(s) { return s.event && s.lastTick < s.event.until ? s.event : null; }
    // Efeito de um evento no ramo da loja (a Chuva pesa mais em alguns ramos)
    function eventPropFor(s, e, prop) {
      const T = C.eventos.tipos[e.type];
      if (!T) return 0;
      const r = C.ramos[s.ramo];
      if (e.type === 'chuva' && prop === 'clientes' && r && r.chuvaClientes != null) return r.chuvaClientes;
      return T[prop] || 0;
    }
    function eventEffect(s, prop) {
      const e = eventActive(s);
      if (!e) return 0;
      const T = C.eventos.tipos[e.type];
      if (e.type === 'chuva' && prop === 'clientes') return eventPropFor(s, e, prop);
      if (e.real && T.dataReal && T.dataReal[prop] != null) return T.dataReal[prop];
      return T[prop] || 0;
    }
    function eventInterval() { return between(C.eventos.intervaloMinimo, C.eventos.intervaloMaximo) * MIN; }
    // Eventos de um ramo só (ex.: data especial da Loja de roupas) entram no sorteio só nele
    function pickEvent(s, now) {
      const tipos = C.eventos.tipos;
      const quando = new Date(now != null ? now : s ? s.lastTick : Date.now()), dow = quando.getDay();
      const ks = Object.keys(tipos).filter((k) => (!tipos[k].ramo || (s && tipos[k].ramo === s.ramo))
        && (!tipos[k].fimDeSemana || dow === 0 || dow === 6)
        && (!tipos[k].horas || (quando.getHours() >= tipos[k].horas[0] && quando.getHours() < tipos[k].horas[1])));
      const peso = (k) => tipos[k].peso * (s && tipos[k].dataReal && realDateFor(k, quando) ? tipos[k].dataReal.peso : 1);
      let r = rng() * ks.reduce((a, k) => a + peso(k), 0);
      for (const k of ks) { r -= peso(k); if (r < 0) return k; }
      return ks[ks.length - 1];
    }
    // Enfeites de Natal na cena: vale de C.temaNatal.de até a virada para C.temaNatal.ate (hora do aparelho)
    function temaNatal(d) {
      const t = C.temaNatal; if (!t) return false;
      const dia = ([a, m, x]) => new Date(a, m - 1, x).getTime();
      return d.getTime() >= dia(t.de) && d.getTime() < dia(t.ate);
    }
    const multNatal = (t) => (temaNatal(new Date(t)) ? C.temaNatal.clientesEVendas || 1 : 1);
    const natalAcabaEm = (t) => { const [a, m, x] = C.temaNatal.ate; return new Date(a, m - 1, x).getTime() - t; };
    // Virada do Natal (começo ou fim) depois de t: o tempo fora corta o trecho ali
    function proximaViradaNatal(t) {
      if (!C.temaNatal) return Infinity;
      const v = [C.temaNatal.de, C.temaNatal.ate].map(([a, m, x]) => new Date(a, m - 1, x).getTime()).filter((x) => x > t);
      return v.length ? v[0] : Infinity;
    }
    // Datas reais (hora do aparelho): o bônus da data especial aumenta
    function realSpecialDate(d) {
      const m = d.getMonth() + 1, dia = d.getDate(), sem = d.getDay();
      const nDomingo = Math.floor((dia - 1) / 7) + 1; // 1º, 2º... daquele dia da semana no mês
      if (m === 5 && sem === 0 && nDomingo === 2) return 'Dia das Mães';
      if (m === 6 && dia === 12) return 'Dia dos Namorados';
      if (m === 8 && sem === 0 && nDomingo === 2) return 'Dia dos Pais';
      if (m === 11 && sem === 5 && dia + 7 > 30) return 'Black Friday';
      if (m === 12 && dia >= 18 && dia <= 24) return 'Natal';
      return null;
    }
    // Datas reais da Floricultura (5b)
    function realFlowerDate(d) {
      const m = d.getMonth() + 1, dia = d.getDate(), sem = d.getDay();
      const nDomingo = Math.floor((dia - 1) / 7) + 1;
      if (m === 3 && dia === 8) return 'Dia da Mulher';
      if (m === 5 && sem === 0 && nDomingo === 2) return 'Dia das Mães';
      if (m === 6 && dia === 12) return 'Dia dos Namorados';
      if (m === 11 && dia === 2) return 'Finados';
      return null;
    }
    function realDateFor(type, d) {
      const T = C.eventos.tipos[type];
      return T && T.datas === 'flores' ? realFlowerDate(d) : realSpecialDate(d);
    }
    // Evento com nomes sorteados (data especial da Loja de roupas, datas das flores)
    function makeSpecialEvent(s, now, type) {
      type = type || 'dataEspecial';
      const T = C.eventos.tipos[type];
      return { type, until: now + T.duracaoSeg * 1000,
        nome: T.nomes[Math.min(T.nomes.length - 1, Math.floor(rng() * T.nomes.length))], real: realDateFor(type, new Date(now)) };
    }

    function vipChance(s) {
      return Math.min(0.9, (C.clientes.chanceVip + nivelEfeito(s, 'atendimento', 'vipMaisComum') + bonus(s, 'vipExtra'))
        * (eventEffect(s, 'vip') || 1) * ramoMod(s, 'vip') * pieceMult(s, 'vip') * multBoost(s, 'vip'));
    }

    // Multiplicador do gasto de cada cliente (melhorias, conquistas, pendências)
    function spendMultiplier(s) {
      const cut = Math.min(1, s.problems.length * C.problemas.quedaVendasPorPendente);
      return (1 + nivelEfeito(s, 'atendimento', 'gastoClientes'))
        * (1 + achievementSalesBonus(s) + bonus(s, 'gastoExtra')) * (1 - cut)
        * frenzyMult(s, C.frenesi.multiplicadorGasto) * debuffFactor(s, 'corte', 'gasto')
        * (1 + staffEffect(s, 'gastoClientes')) * ramoMod(s, 'gasto') * storeSize(s) * pieceMult(s, 'gasto');
    }

    // ---------- Frenesi ----------
    // Usa s.lastTick como "agora" (o relógio do jogo).
    function frenzyDurationMs(s) {
      return (C.frenesi.duracaoSeg + nivelEfeito(s, 'megafone', 'frenesiSegExtra')
        + bonus(s, 'frenesiSegExtra')) * 1000;
    }
    function frenzyCooldownMs(s) {
      return C.frenesi.recargaSeg * Math.max(0.2, 1 - nivelEfeito(s, 'megafone', 'frenesiRecargaMenor')
        - bonus(s, 'frenesiRecargaMenor')) * 1000;
    }
    function frenzyActive(s) { return !!s.frenzy && s.lastTick < s.frenzy.until; }
    function frenzyState(s) {
      const f = s.frenzy || { until: 0, readyAt: 0 };
      if (s.lastTick < f.until) return { status: 'ativo', restanteMs: f.until - s.lastTick, totalMs: frenzyDurationMs(s) };
      if (s.lastTick < f.readyAt) return { status: 'recarregando', restanteMs: f.readyAt - s.lastTick, totalMs: frenzyCooldownMs(s) };
      return { status: 'pronto', restanteMs: 0, totalMs: 0 };
    }
    function activateFrenzy(s) {
      if (s.crisis || s.bankrupt || frenzyState(s).status !== 'pronto') return false;
      const dur = frenzyDurationMs(s);
      s.frenzy = { until: s.lastTick + dur, readyAt: s.lastTick + dur + frenzyCooldownMs(s) };
      s.stats.frenzies = (s.stats.frenzies || 0) + 1;
      return true;
    }

    // ---------- Peça do ramo (só com o jogo aberto) ----------
    // A peça pede toque de vez em quando (janela curta); tocar dá um bônus aos próximos clientes.
    // O poder é ativado pelo jogador, dura um tempo e recarrega (como o Frenesi).
    function pecaLimpa() { return { pedeAte: 0, proximoPedido: 0, bonus: null, poderAte: 0, poderProntoEm: 0 }; }
    function pieceOf(s) { const r = C.ramos[s.ramo]; return (r && r.peca) || null; }
    // Melhoria da peça: efeito por nível (só a do ramo atual conta)
    const pecaEfeito = (s, prop) => MELHORIAS.reduce((t, k) => t + (C.melhorias[k].ramo === s.ramo ? nivelEfeito(s, k, prop) : 0), 0);
    const reforca = (s, m) => (m > 1 ? 1 + (m - 1) * (1 + pecaEfeito(s, 'bonusMaior')) : m); // só o que já é bônus
    function pieceIntervalRange(s) {
      const t = pieceOf(s).toque.intervaloSeg, f = Math.max(0.2, 1 - pecaEfeito(s, 'intervaloMenor'));
      return [t[0] * f, t[1] * f];
    }
    function pieceInterval(s) {
      const [a, b] = pieceIntervalRange(s);
      return between(a, b) * 1000;
    }
    function piecePowerActive(s) { return !!pieceOf(s) && !!s.peca && s.lastTick < s.peca.poderAte; }
    function pieceMult(s, prop) {
      if (!piecePowerActive(s)) return 1;
      const v = pieceOf(s).poder[prop];
      return v == null ? 1 : reforca(s, v);
    }
    function itemsForNextCustomer(s) {
      if (!pieceOf(s) || !s.peca) return 1;
      const doPoder = piecePowerActive(s) ? (pieceOf(s).poder.itens || 1) : 1;
      const doBonus = s.peca.bonus ? (s.peca.bonus.itens || 1) : 1;
      return Math.max(1, doPoder, doBonus);
    }
    function pieceState(s) {
      const p = pieceOf(s);
      if (!p) return null;
      const q = s.peca || pecaLimpa(), now = s.lastTick;
      const durMs = p.poder.duracaoSeg * 1000, recMs = poderRecargaMs(s);
      let poder;
      if (now < q.poderAte) poder = { status: 'ativo', restanteMs: q.poderAte - now, totalMs: durMs };
      else if (now < q.poderProntoEm) poder = { status: 'recarregando', restanteMs: q.poderProntoEm - now, totalMs: recMs };
      else poder = { status: 'pronto', restanteMs: 0, totalMs: 0 };
      return { pedindo: !!q.pedeAte && now < q.pedeAte, bonusRestam: q.bonus ? q.bonus.restam : 0, poder };
    }
    function pieceTick(s, now) {
      if (!pieceOf(s)) return;
      const q = s.peca;
      if (q.pedeAte && now >= q.pedeAte) { q.pedeAte = 0; q.proximoPedido = now + pieceInterval(s); } // passou sem toque
      if (!q.proximoPedido) q.proximoPedido = now + pieceInterval(s);
      if (!q.pedeAte && now >= q.proximoPedido) q.pedeAte = now + pieceOf(s).toque.janelaSeg * 1000;
    }
    function tapPiece(s) {
      const p = pieceOf(s), st = p && pieceState(s);
      if (!p || s.crisis || s.bankrupt || !st.pedindo) return { ok: false, clientesNovos: 0, venda: 0 };
      s.peca.pedeAte = 0;
      s.peca.proximoPedido = s.lastTick + pieceInterval(s);
      const b = p.toque.bonus;
      const restam = b.restam > 0 ? b.restam + Math.round(pecaEfeito(s, 'restamMais')) : 0;
      const tm = bonus(s, 'toqueMaior');
      // Mãos de fada: nas peças sem bônus de gasto (VIP, itens, clientes novos) os clientes do toque gastam +tm
      if (restam > 0) s.peca.bonus = { restam, gasto: b.gasto > 1 ? reforcaToque(s, b.gasto) : 1 + tm, itens: b.itens || 1, vip: !!b.vip };
      else if (b.clientesNovos > 0 && tm > 0) s.peca.bonus = { restam: b.clientesNovos, gasto: 1 + tm, itens: 1, vip: false };
      s.stats.pecaToques = (s.stats.pecaToques || 0) + 1;
      // Venda sem cliente (moto da Pizzaria): n compras normais direto no caixa
      let venda = 0;
      if (b.vendaDireta > 0) {
        const r = spendRange(s);
        for (let i = 0; i < b.vendaDireta; i++) venda += between(r.min, r.max);
        venda = Math.round(venda * (1 + bonus(s, 'toqueMaior')) * 100) / 100;
        receivePurchase(s, { valor: venda, vip: false, itens: 1 });
      }
      return { ok: true, clientesNovos: b.clientesNovos || 0, venda };
    }
    function poderRecargaMs(s) { return pieceOf(s).poder.recargaSeg * 1000 * Math.max(0.2, 1 - bonus(s, 'poderRecargaMenor')); }
    // Mãos de fada: só o que já é bônus do toque cresce
    const reforcaToque = (s, m) => { const r = reforca(s, m); return r > 1 ? 1 + (r - 1) * (1 + bonus(s, 'toqueMaior')) : r; };
    function activatePiecePower(s) {
      const p = pieceOf(s);
      if (!p || s.crisis || s.bankrupt || pieceState(s).poder.status !== 'pronto') return false;
      const dur = p.poder.duracaoSeg * 1000;
      s.peca.poderAte = s.lastTick + dur;
      s.peca.poderProntoEm = s.peca.poderAte + poderRecargaMs(s);
      s.stats.pecaPoderes = (s.stats.pecaPoderes || 0) + 1;
      return true;
    }

    function spendRange(s) {
      const m = spendMultiplier(s);
      return { min: C.clientes.gastoMinimo * m, max: C.clientes.gastoMaximo * m };
    }

    // Sorteia o próximo cliente: quanto vai gastar e se é VIP
    function rollCustomer(s) {
      const r = spendRange(s);
      let valor = between(r.min, r.max);
      const b = s.peca && s.peca.bonus;
      const dourado = !!(s.faisca && s.faisca.dourado && faiscaAtivo(s));
      const vip = (rng() < vipChance(s)) || !!(b && b.vip) || dourado; // o rng é sorteado sempre
      if (vip) valor *= between(C.clientes.vipMultiplicadorMin, C.clientes.vipMultiplicadorMax);
      if (dourado) { valor = Math.max(valor * (C.faisca.douradoVip || 1), C.faisca.douradoMinutos * salesPerMin(s)); s.faisca.dourado = false; } // nunca menos que um VIP
      // Peça: itens a mais (poder ou bônus do toque) e gasto do bônus do toque
      const itens = itemsForNextCustomer(s);
      if (b) {
        valor *= b.gasto || 1;
        b.restam -= 1;
        if (b.restam <= 0) s.peca.bonus = null;
      }
      valor *= itens;
      const c = { valor: Math.round(valor * 100) / 100, vip, itens };
      if (dourado) c.dourado = true;
      return c;
    }

    // Cliente atendido: o dinheiro entra no caixa
    function receivePurchase(s, cliente) {
      if (s.crisis || s.bankrupt || !(cliente.valor > 0)) return 0;
      s.cash += cliente.valor;
      s.earnedThisRun += cliente.valor;
      s.stats.totalEarned += cliente.valor;
      const grupo = Math.max(1, Math.floor(Number(cliente.grupo)) || 1); // cena lotada: 1 boneco vale por vários clientes
      s.stats.customers = (s.stats.customers || 0) + grupo;
      const minutos = grupo / Math.max(0.1, clientsPerMin(s));
      trabalhou(s, 'vendedor', minutos, cliente.vip ? C.equipe.vipVale : 1);
      trabalhou(s, 'caixa', minutos);
      if (cliente.vip) {
        s.stats.vips = (s.stats.vips || 0) + 1;
        s.stats.biggestVip = Math.max(s.stats.biggestVip || 0, cliente.valor);
      }
      // Encomenda em andamento: cada compra conta
      const o = s.order;
      if (o && o.status === 'ativa' && s.lastTick < o.ate) {
        const meta = orderMeta(s, o);
        o.feitos = Math.min(meta, o.feitos + (cliente.vip ? C.encomendas.vipVale : 1) + grupo - 1);
        if (o.feitos >= meta) concluirEncomenda(s, o);
      }
      return cliente.valor;
    }

    // ---------- Prateleira (só com o jogo aberto) ----------
    const shelfCapacity = (s) => Math.round((C.prateleira.capacidade + Math.min(nivel(s, 'estoque'), C.melhorias.estoque.nivelMaximo) * C.prateleira.porNivelEstoque)
      * ((C.ramos[s.ramo] && C.ramos[s.ramo].prateleira) || 1));
    // Tira até n itens: { resultado: 'pegou'|'vazia'|'desistiu', levou }
    function shelfTakeMany(s, n = 1) {
      if (s.crisis || s.bankrupt) return { resultado: 'pegou', levou: n };
      if (s.prateleira <= 0) return { resultado: 'vazia', levou: 0 };
      if (s.prateleira <= C.prateleira.baixa && rng() < C.prateleira.chanceDesistirBaixa) return { resultado: 'desistiu', levou: 0 };
      const levou = Math.min(n, s.prateleira);
      s.prateleira -= levou;
      return { resultado: 'pegou', levou };
    }
    function shelfTake(s) { return shelfTakeMany(s, 1).resultado; }
    // O cliente pega os itens dele; se faltar, leva menos e paga só pelo que levou
    // (Mercadinho: cada item comprado ocupa itensPorCliente lugares na prateleira — o carrinho)
    function takeForCustomer(s, cliente) {
      if (cliente.dourado && s.prateleira <= 0) return 'pegou'; // o cliente do Faísca não desiste
      const quer = Math.max(1, Math.floor(cliente.itens) || 1), porItem = ramoMod(s, 'itensPorCliente');
      const r = shelfTakeMany(s, quer * porItem);
      const levou = Math.ceil(r.levou / porItem);
      if (r.resultado === 'pegou' && levou < quer) {
        cliente.valor = Math.round(cliente.valor * levou / quer * 100) / 100;
        cliente.itens = levou;
      }
      return r.resultado;
    }
    function shelfRestock(s, n = 1) {
      const add = Math.max(0, Math.min(n, shelfCapacity(s) - s.prateleira));
      s.prateleira += add;
      return add;
    }
    const shelfRefiller = (s) => (s.prateleiraRepondo ? (s.staff.estoquista ? 'estoquista' : 'dono') : null);
    // A cena avisa se quem repõe já está na prateleira (sem cena, como no simulador, conta como sim).
    // Não fica no save: é só o estado da tela agora.
    let repositorNaPrateleira = true;
    function setShelfWorking(sim) { repositorNaPrateleira = !!sim; }
    function shelfTick(s, dt) {
      const P = C.prateleira, cap = shelfCapacity(s), est = !!s.staff.estoquista;
      if (!s.prateleiraRepondo && s.prateleira < cap
        && (est ? s.prateleira <= cap * P.estoquistaApartirDe : s.prateleira <= P.donoApartirDe * ramoMod(s, 'itensPorCliente'))) {
        s.prateleiraRepondo = true;
        s.prateleiraAcc = 0;
      }
      if (!s.prateleiraRepondo || !repositorNaPrateleira) return; // quem repõe ainda está no caixa ou a caminho
      // Mercadinho: repõe em caixas (cada cliente leva itensPorCliente); o que pesa é o movimento maior
      const ipc = ramoMod(s, 'itensPorCliente');
      const por = (est ? P.estoquistaSegPorItem / ((1 + bonus(s, 'reposicaoRapida')) * staffRepoe(s)) : P.donoSegPorItem) / ipc * 1000;
      s.prateleiraAcc += dt;
      let repostos = 0;
      while (s.prateleiraAcc >= por && s.prateleira < cap) { s.prateleira += 1; s.prateleiraAcc -= por; repostos++; }
      if (est) trabalhou(s, 'estoquista', repostos / Math.max(0.1, clientsPerMin(s) * ipc));
      if (s.prateleira >= cap) { s.prateleiraRepondo = false; s.prateleiraAcc = 0; }
    }

    // ---------- Encomendas ----------
    function orderInterval() { return between(C.encomendas.intervaloMinimo, C.encomendas.intervaloMaximo) * MIN; }
    function makeOrder(s, now) {
      const E = C.encomendas;
      const fim = now + (E.ofertaSeg + E.prazoSeg) * 1000;
      const ritmo = baseClientsPerMin(s) / ramoTimeFactor(s, s.lastTick) * minHourFactor(s, now, fim);
      const meta = Math.max(E.metaMinima, Math.round(ritmo * E.prazoSeg / 60 * E.fatorMeta));
      return {
        cliente: E.clientes[Math.min(E.clientes.length - 1, Math.floor(rng() * E.clientes.length))],
        itens: E.itens[s.ramo] || E.itens.loja,
        meta, ritmo, desconto: 0, feitos: 0, status: 'oferta',
        ate: now + E.ofertaSeg * 1000,
        recompensa: Math.round(baseSalesPerMin(s) * E.minutosDeVenda * (1 + bonus(s, 'encomendaExtra'))),
      };
    }
    function concluirEncomenda(s, o) {
      o.status = 'concluida';
      s.cash += o.recompensa;
      s.earnedThisRun += o.recompensa;
      s.stats.totalEarned += o.recompensa;
      s.stats.orders = (s.stats.orders || 0) + 1;
      s.nextOrderAt = s.lastTick + orderInterval();
    }
    // Pedido atual: eventos que tiram clientes (Chuva) descontam o que se perdeu
    function orderMeta(s, o) {
      if (!o) return 0;
      return Math.max(Math.min(C.encomendas.metaMinima, o.meta), Math.round(o.meta - (o.desconto || 0)));
    }
    // Desconta da encomenda ativa os clientes perdidos para eventos entre "de" e "ate"
    function orderRainTick(s, de, ate) {
      const o = s.order, e = s.event;
      if (!o || o.status !== 'ativa' || !e || !(o.ritmo > 0)) return;
      const ef = eventPropFor(s, e, 'clientes');
      if (!(ef > 0 && ef < 1)) return;
      const ini = Math.max(de, e.until - C.eventos.tipos[e.type].duracaoSeg * 1000);
      const fim = Math.min(ate, e.until, o.ate);
      if (fim > ini) o.desconto = (o.desconto || 0) + o.ritmo * (1 - ef) * (fim - ini) / MIN;
      if (o.feitos >= orderMeta(s, o) && s.lastTick < o.ate) concluirEncomenda(s, o); // a chuva baixou o pedido até o já feito
    }
    function acceptOrder(s) {
      const o = s.order;
      if (!o || o.status !== 'oferta' || s.crisis || s.bankrupt || s.lastTick >= o.ate) return false;
      o.status = 'ativa';
      o.ate = s.lastTick + C.encomendas.prazoSeg * 1000;
      return true;
    }
    function declineOrder(s) {
      if (!s.order || s.order.status !== 'oferta') return false;
      s.order = null;
      s.nextOrderAt = s.lastTick + orderInterval();
      return true;
    }
    // A tela já mostrou o resultado: tira a encomenda encerrada
    function clearOrder(s) {
      if (s.order && s.order.status !== 'oferta' && s.order.status !== 'ativa') s.order = null;
    }
    function orderTick(s, now, report) {
      const o = s.order;
      if (o && (o.status === 'oferta' || o.status === 'ativa') && now >= o.ate) {
        o.status = o.status === 'oferta' ? 'expirada' : 'falhou';
        o.fimEm = now;
        s.nextOrderAt = now + orderInterval();
        report.order = o.status;
      } else if (o && o.status !== 'oferta' && o.status !== 'ativa') {
        if (!o.fimEm) o.fimEm = now;
        if (now - o.fimEm > 15000) s.order = null; // ninguém viu: limpa sozinho
      } else if (!o && now >= s.nextOrderAt) {
        s.order = makeOrder(s, now);
        report.order = 'oferta';
      }
    }

    function expensesPerMin(s, t = s.lastTick) {
      const red = bonus(s, 'reducaoDespesas') + nivelEfeito(s, 'contador', 'menosDespesas');
      const fixa = (C.despesasPorMinuto + staffEffect(s, 'salarioPorMinuto')) * Math.pow(storeSize(s), C.despesa.aluguelExpoente) * ramoMod(s, 'despesas');
      return (fixa + taxPerMin(s, t)) * Math.max(0.1, 1 - red);
    }
    // Impostos e taxas: parte das vendas da loja atual (não da rede), da 3ª loja em diante
    function taxPerMin(s, t = s.lastTick) {
      if ((s.wins || 0) < C.despesa.impostoAPartirDeWins) return 0;
      return salesPerMin(s, t) * C.despesa.imposto;
    }

    function maxOfflineHours(s) {
      return C.horasMaximasFora + nivelEfeito(s, 'lojaOnline', 'horasForaExtra') + bonus(s, 'horasForaExtra')
        + ((C.ramos[s.ramo] || C.ramos.loja).horasForaExtra || 0) + (boostAtivo(s, 'turno') ? C.boosts.turno.horas : 0);
    }

    function netPerMin(s) { return salesPerMin(s) + networkPerMin(s) - expensesPerMin(s) - debtPerMin(s); }

    function resistance(s, type) {
      const n = Math.max(0, Number(s.punishments[type]) || 0);
      // cada punição chega um pouco mais perto do máximo, cada vez mais devagar
      const curva = C.resistenciaMaxima * (1 - Math.pow(C.resistenciaCurva, n));
      const piso = Number((s.resistenciaPiso || {})[type]) || 0;
      return Math.min(C.resistenciaMaxima, Math.max(curva, piso));
    }

    // ---------- Problemas ----------
    function problemInterval(s) {
      const p = C.problemas;
      const rarer = 1 + nivelEfeito(s, 'atendimento', 'problemasMaisRaros') + bonus(s, 'problemasMaisRaros');
      const ramoRaro = 1 + ((C.ramos[s.ramo] || C.ramos.loja).problemasMaisRaros || 0);
      return between(p.intervaloMinimo, p.intervaloMaximo) * rarer * ramoRaro * MIN;
    }

    // Problema sorteado pelo peso; tipos com "ramo" só saem naquele ramo (a conta pendurada só no Bar)
    function pickType(s) {
      const tipos = C.problemas.tipos;
      const ok = TIPOS.filter((t) => tipos[t] && (!tipos[t].ramo || (s && s.ramo === tipos[t].ramo)));
      const total = ok.reduce((a, t) => a + tipos[t].peso, 0);
      let r = rng() * total;
      for (const t of ok) { r -= tipos[t].peso; if (r < 0) return t; }
      return ok[ok.length - 1];
    }

    function maxPending(s) { return C.problemas.maximoPendentes + bonus(s, 'pendenciasExtra'); }

    function makeProblem(s, t, type) {
      type = type || pickType(s);
      const def = C.problemas.tipos[type];
      const amount = Math.round(baseSalesPerMin(s) * def.valorEmMinutosDeVenda);
      const p = { id: s.nextId++, type, amount, createdAt: t };
      if (type === 'boleto') { p.juros = Math.round(amount * def.juros); p.jurosDesde = t; }
      return p;
    }

    // Problema que chega sozinho. O 1º de quem nunca jogou cabe no bolso (o valor cheio é uma parte do caixa).
    function problemaNovo(s, t) {
      const estreia = s.primeiros != null && s.nextId === 1;
      const p = makeProblem(s, t);
      if (estreia) {
        const total = Math.max(C.novato.problemaMinimo, s.cash * C.novato.problemaFracaoCaixa);
        const f = total / (p.amount + (p.juros || 0));
        if (f < 1) { p.amount = Math.round(p.amount * f); if (p.juros) p.juros = Math.round(p.juros * f); }
      }
      return p;
    }
    // ---------- Primeiros passos (7.8) ----------
    function primeiroPasso(s) {
      const m = s.primeiros == null ? null : C.primeirosPassos[s.primeiros];
      if (!m) return null;
      const feito = m.stat === 'melhorias' ? MELHORIAS.reduce((a, k) => a + (s.upgrades[k] || 0), 0) : s.stats[m.stat] || 0;
      return { ...m, n: s.primeiros + 1, de: C.primeirosPassos.length, feito: Math.min(m.meta, feito) };
    }
    // Paga a meta atual, se foi cumprida, e passa para a próxima (uma por chamada)
    function avancarPrimeiros(s) {
      const m = primeiroPasso(s);
      if (!m || m.feito < m.meta || s.crisis || s.bankrupt) return null;
      s.cash += m.premio;
      const fim = m.n >= m.de;
      s.primeiros = fim ? null : s.primeiros + 1;
      return { texto: m.texto, premio: m.premio, fim };
    }

    // Boleto: juros que crescem a cada hora parado (até o teto)
    function jurosAtuais(s, p) {
      const b = C.boleto, desde = Number(p.jurosDesde);
      const horas = isFinite(desde) ? Math.max(0, Math.min(b.jurosMaxHoras, (s.lastTick - desde) / (60 * MIN))) : 0;
      return (p.juros || 0) * (1 + b.taxaPorHora * horas);
    }
    // Boletos parados há protestoHoras viram protesto (uma vez; também fechado e na crise)
    function protestoTick(s, now, report) {
      const b = C.boleto;
      for (const p of s.problems) {
        if (p.type !== 'boleto' || p.protestado || !isFinite(Number(p.jurosDesde))) continue;
        if (now - p.jurosDesde < b.protestoHoras * 60 * MIN) continue;
        p.protestado = true;
        p.multa = Math.round(p.amount * b.multaProtesto);
        mudarScore(s, -C.credito.perdas.protesto, 'boleto protestado');
        report.protestos = (report.protestos || 0) + 1;
      }
    }

    // Quanto o jogador perde ao resolver (o desconto vem dos minigames)
    function problemCost(s, p, discount) {
      discount = discount || 0;
      const res = resistance(s, p.type);
      const leve = 1 - bonus(s, 'danoMenor');
      const contador = 1 - nivelEfeito(s, 'contador', 'multasMenores');
      if (p.type === 'boleto') {
        const juros = jurosAtuais(s, p) * (1 - res) * (1 - discount) * leve;
        const multa = Number(p.multa) || 0; // protesto: a multa não tem desconto
        return { total: (p.amount + juros + multa) * contador, punishment: (juros + multa) * contador };
      }
      const dano = p.amount * (1 - res) * leve * (1 - discount) * contador;
      return { total: dano, punishment: dano };
    }

    function applyProblem(s, p, discount) {
      const c = problemCost(s, p, discount);
      s.cash -= c.total;
      if (c.punishment > 0.5) s.punishments[p.type] += 1;
      s.problems = s.problems.filter((x) => x.id !== p.id);
      return c;
    }

    function resolveProblem(s, id, discount) {
      if (s.crisis || s.bankrupt) return null;
      const p = s.problems.find((x) => x.id === id);
      if (!p || p.cobrador) return null; // com o cobrador a caminho, só ele resolve
      const c = applyProblem(s, p, discount);
      if (p.type === 'boleto') {
        const g = C.credito.ganhos;
        mudarScore(s, g.boletoPago + (s.lastTick - p.createdAt < g.boletoRapidoHoras * 60 * MIN ? g.boletoRapido : 0), 'boleto pago');
      }
      s.stats.problemsResolved += 1;
      checkCrisis(s);
      return c;
    }

    // ---------- Score de crédito (5a) ----------
    function scoreFaixa(s) {
      const f = C.credito.faixas, v = s.score;
      return v >= f.limpo ? 'limpo' : v >= f.sujo ? 'atencao' : 'sujo';
    }
    function mudarScore(s, delta, motivo) {
      if (!isFinite(delta) || !delta) return;
      const faixaAntes = scoreFaixa(s);
      const base = isFinite(s.score) ? s.score : C.credito.inicial;
      s.score = Math.max(0, Math.min(1000, Math.round(base + delta)));
      s.scoreUltimo = { delta, motivo, faixaAntes, faixa: scoreFaixa(s) };
    }
    // Algo atrasado que segura o ganho de score por hora
    function temAtraso(s) { return s.problems.some((p) => p.protestado); }

    // ---------- Banco a qualquer hora (5a) ----------
    function fatorJuros(s) {
      const b = C.banco;
      return Math.max(b.fatorJurosMin, Math.min(b.fatorJurosMax, 1 + (C.credito.inicial - s.score) * b.jurosPorPontoScore));
    }
    function bankOffer(s) {
      const b = C.banco, f = fatorJuros(s);
      const o = { disponivel: true, motivo: '', limite: 0, jurosParcelado: b.jurosParcelado * f, jurosAVista: b.jurosAVista * f, prazoHoras: b.prazoHoras };
      const bruto = baseSalesPerMin(s) * b.limiteMinutos * (s.score / C.credito.inicial);
      o.limite = Math.max(0, Math.floor(bruto - (s.divida || 0) - (s.aVista ? s.aVista.saldo : 0)));
      const nega = (m) => { o.disponivel = false; o.motivo = m; return o; };
      if (s.bankrupt) return nega('A loja faliu');
      if (s.crisis) return nega('Na crise, use as opções da crise');
      if (scoreFaixa(s) === 'sujo') return nega('O banco não empresta para nome sujo');
      if (s.problems.some((p) => p.protestado)) return nega('Boleto protestado: pague antes de pedir');
      if (s.aVista) return nega('Pague o empréstimo à vista antes de pedir outro');
      if (o.limite < 1) return nega('Sem limite agora');
      return o;
    }
    function takeLoan(s, valor, forma) {
      const o = bankOffer(s);
      valor = Math.floor(Number(valor));
      if (!o.disponivel || !isFinite(valor) || valor < 1 || valor > o.limite) return false;
      if (forma === 'parcelado') {
        const juros = valor * o.jurosParcelado;
        s.divida = (s.divida || 0) + valor + juros;
        s.dividaJuros = (s.dividaJuros || 0) + juros;
      } else if (forma === 'avista') {
        s.aVista = { saldo: valor * (1 + o.jurosAVista), ate: s.lastTick + o.prazoHoras * 60 * MIN };
      } else return false;
      s.cash += valor;
      s.stats.emprestimos = (s.stats.emprestimos || 0) + 1;
      return true;
    }
    function payAVista(s) {
      if (!s.aVista || s.bankrupt || s.cash < s.aVista.saldo) return false;
      s.cash -= s.aVista.saldo;
      s.aVista = null;
      mudarScore(s, C.credito.ganhos.pagarAVista, 'à vista pago');
      return true;
    }
    function quitarPreco(s) { return Math.max(0, (s.divida || 0) - Math.min(s.divida || 0, s.dividaJuros || 0) * C.banco.quitarDescontoJuros); }
    function quitarDivida(s) {
      if (!(s.divida > 0) || s.bankrupt || s.crisis) return false;
      const preco = quitarPreco(s);
      if (s.cash < preco) return false;
      s.cash -= preco;
      s.divida = 0; s.dividaJuros = 0;
      mudarScore(s, C.credito.ganhos.quitarEmprestimo, 'dívida quitada');
      return true;
    }
    // À vista vencido: o score cai e o saldo vira dívida parcelada com multa (uma vez)
    function aVistaVence(s, now, report) {
      if (!s.aVista || now < s.aVista.ate) return;
      const multa = s.aVista.saldo * C.banco.multaEstouro;
      s.divida = (s.divida || 0) + s.aVista.saldo + multa;
      s.dividaJuros = (s.dividaJuros || 0) + multa;
      s.aVista = null;
      mudarScore(s, -C.credito.perdas.aVistaEstourado, 'à vista estourou');
      report.aVistaVenceu = true;
    }

    // ---------- Agiota (5b) ----------
    // ---------- Concorrente na rua ----------
    function rivalAberto(s) { return !!(s.rival && s.rival.status === 'aberto' && s.lastTick < s.rival.ate); }
    function rivalTick(s, now, report) {
      const K = C.concorrente, r = s.rival;
      if (r) {
        if (r.status === 'aberto' && now >= r.ate) { r.status = 'desistiu'; report.rivalDesistiu = r.nome; }
        return;
      }
      if (s.crisis || s.bankrupt || (s.run || 1) < K.aPartirDaLoja || goalProgress(s) < K.metaPct) return;
      const nome = storeNameIdea(s.ramo, s.nomeLoja);
      s.rival = { nome, desde: now, ate: now + K.desisteHoras * 60 * MIN, tentarEm: now, status: 'aberto' };
      report.rivalAbriu = nome;
    }
    // Dificuldade da disputa: cresce com o número da loja até o limite
    function rivalDificuldade(s) {
      const D = C.concorrente.disputa, n = Math.max(0, (s.run || 1) - C.concorrente.aPartirDaLoja);
      const f = ([base, passo, lim]) => (passo >= 0 ? Math.min(lim, base + passo * n) : Math.max(lim, base + passo * n));
      return { segundos: D.segundos, porSegundo: f(D.porSegundo), travessiaSeg: f(D.travessiaSeg), apressado: D.apressado };
    }
    function rivalPodeDisputar(s, now) {
      return rivalAberto(s) && !s.crisis && !s.bankrupt && now >= s.rival.tentarEm;
    }
    // Resultado do minigame: meus = clientes puxados para a sua loja, dele = os que foram para o rival
    function rivalDisputa(s, meus, dele, now) {
      if (!rivalPodeDisputar(s, now)) return null;
      const d = rivalDificuldade(s), total = 2 * Math.ceil(d.segundos * d.porSegundo) + 2; // apressados em dupla: até 2 por vez
      const limpa = (x) => { const v = Math.floor(Number(x)); return isFinite(v) ? Math.max(0, Math.min(total, v)) : 0; };
      meus = limpa(meus); dele = limpa(dele);
      if (meus > dele) {
        const premio = baseSalesPerMin(s) * C.concorrente.premioMinutos;
        s.cash += premio; s.earnedThisRun += premio; s.stats.totalEarned += premio;
        s.rival.status = 'vencido';
        s.stats.rivaisVencidos = (s.stats.rivaisVencidos || 0) + 1;
        return { venceu: true, premio };
      }
      s.rival.tentarEm = now + C.concorrente.tentarDeNovoMin * MIN;
      return { venceu: false, tentarEm: s.rival.tentarEm };
    }

    function agiotaOffer(s) {
      const a = C.agiota;
      const o = { disponivel: true, motivo: '', limite: Math.max(1, Math.floor(baseSalesPerMin(s) * a.limiteMinutos)), juros: a.jurosInicial, jurosPorHora: a.jurosPorHora };
      if (s.bankrupt) { o.disponivel = false; o.motivo = 'A loja faliu'; }
      else if (s.agiota) { o.disponivel = false; o.motivo = 'Você já deve para ele'; }
      return o;
    }
    function agiotaSaldo(s) {
      if (!s.agiota) return 0;
      const a = C.agiota, horas = Math.max(0, Math.min(a.jurosMaxHoras, (s.lastTick - s.agiota.desde) / (60 * MIN)));
      return s.agiota.principal * (1 + a.jurosInicial + a.jurosPorHora * horas);
    }
    // Tudo o que o jogador deve e que passa para a loja nova ao vender (aviso na venda)
    function dividasPendentes(s) {
      const itens = [];
      if ((s.divida || 0) > 0) itens.push({ tipo: 'divida', valor: s.divida });
      if (s.aVista) itens.push({ tipo: 'aVista', valor: s.aVista.saldo });
      if (s.agiota) itens.push({ tipo: 'agiota', valor: agiotaSaldo(s) });
      return { itens, total: itens.reduce((t, i) => t + i.valor, 0) };
    }
    function takeAgiota(s, valor) {
      const o = agiotaOffer(s);
      valor = Math.floor(Number(valor));
      if (!o.disponivel || !isFinite(valor) || valor < 1 || valor > o.limite) return false;
      s.agiota = { principal: valor, desde: s.lastTick, proximaVisita: s.lastTick + C.agiota.visitaHoras * 60 * MIN };
      s.cash += valor;
      mudarScore(s, -C.agiota.scorePerda, 'agiota');
      s.stats.agiotaEmprestimos = (s.stats.agiotaEmprestimos || 0) + 1;
      if (s.crisis && s.cash > 0) { // na crise é uma saída extra: tira da crise sem gastar ação
        s.crisis = null;
        s.stats.crisesSurvived += 1;
        s.crisesSeguidas = crisesSeguidas(s) + 1;
        s.ultimaCriseFim = s.lastTick;
      }
      return true;
    }
    function pagarAgiota(s) {
      const saldo = agiotaSaldo(s);
      if (!s.agiota || s.bankrupt || s.cash < saldo) return false;
      s.cash -= saldo;
      s.agiota = null;
      return true;
    }
    // Quantos níveis a próxima visita leva: piora enquanto a mesma dívida não é paga
    function agiotaLeva(s) { const l = C.agiota.niveisVisita; return l[Math.min(l.length - 1, (s.agiota && s.agiota.visitas) || 0)]; }
    // Visita: leva níveis (agiotaLeva) da maior evolução e assusta os clientes; volta em repeteHoras se continuar devendo
    function agiotaTick(s, now, report) {
      if (!s.agiota || now < s.agiota.proximaVisita) return;
      const k = maiorEvolucao(s), niveis = k ? Math.min(nivel(s, k), agiotaLeva(s)) : 0;
      if (k) s.upgrades[k] -= niveis;
      s.agiota.visitas = (s.agiota.visitas || 0) + 1;
      const pen = C.agiota.penalidade;
      s.debuffs = s.debuffs || {};
      s.debuffs[pen.tipo] = now + pen.minutos * MIN;
      s.agiota.proximaVisita = now + C.agiota.repeteHoras * 60 * MIN;
      s.stats.agiotaVisitas = (s.stats.agiotaVisitas || 0) + 1;
      report.agiotaVisita = { evolucao: k || null, niveis };
    }

    // ---------- Cliente que não paga: cobrador e tirar satisfação (5a) ----------
    function chamarCobrador(s, id) {
      if (s.crisis || s.bankrupt) return false;
      const p = s.problems.find((x) => x.id === id);
      if (!p || p.type !== 'calote' || p.cobrador) return false;
      const cc = C.calote.cobrador;
      p.cobrador = { volta: s.lastTick + cc.minutos * MIN, recupera: between(cc.recupera[0], cc.recupera[1]) };
      return true;
    }
    function proximaVoltaCobrador(s) {
      let v = Infinity;
      for (const p of s.problems) if (p.cobrador && p.cobrador.volta < v) v = p.cobrador.volta;
      return v;
    }
    // Resolve os cobradores que já voltaram até "t" (o dinheiro que faltava sai do caixa com a comissão)
    function cobradoresVoltam(s, t, report) {
      for (const p of s.problems.filter((x) => x.cobrador && x.cobrador.volta <= t)) {
        const c = applyProblem(s, p, p.cobrador.recupera * (1 - C.calote.cobrador.comissao));
        s.stats.problemsResolved += 1;
        s.stats.cobradores = (s.stats.cobradores || 0) + 1;
        (report.cobrador = report.cobrador || []).push({ id: p.id, total: c.total });
      }
    }
    function tirarSatisfacao(s, id) {
      if (s.crisis || s.bankrupt) return null;
      const p = s.problems.find((x) => x.id === id);
      if (!p || p.type !== 'calote' || p.cobrador) return null;
      const sat = C.calote.satisfacao;
      s.problems = s.problems.filter((x) => x.id !== p.id);
      s.stats.problemsResolved += 1;
      if (rng() < sat.chance) {
        const valor = p.amount * sat.ganho;
        s.cash += valor;
        s.stats.satisfacoes = (s.stats.satisfacoes || 0) + 1;
        return { ok: true, valor };
      }
      const valor = problemCost(s, p, 0).total + p.amount * sat.multa;
      s.cash -= valor;
      s.punishments.calote += 1;
      s.debuffs = s.debuffs || {};
      s.debuffs[sat.penalidade.tipo] = s.lastTick + sat.penalidade.minutos * MIN;
      checkCrisis(s);
      return { ok: false, valor };
    }

    function checkCrisis(s) {
      if (!s.crisis && !s.bankrupt && s.cash <= 0) {
        s.crisis = { used: {}, startedAt: s.lastTick };
        s.teveCrise = true; s.stats.vendasSemCrise = 0;
        return true;
      }
      return false;
    }

    // ---------- Tempo ----------
    // Quanto falta para a hora do aparelho alcançar a do save (0 = está certa)
    function relogioAtrasadoMs(s, now) { return Math.max(0, s.lastTick - now); }
    // A hora esteve muito no futuro (ex.: data errada): traz todos os prazos do save para mais perto, sem mexer em dinheiro.
    const NAO_E_HORA = /^(cash|earned|divida|saldo|goal|amount|juros|multa|valor|porMin|total|melhor|recorde|premio|custo|caixa|meta)/i;
    function recuarRelogio(s, ms) {
      const de = s.lastTick - 400 * 24 * 60 * MIN, ate = s.lastTick + 400 * 24 * 60 * MIN;
      const andar = (o) => {
        for (const k of Object.keys(o)) {
          const v = o[k];
          if (v && typeof v === 'object') andar(v);
          else if (typeof v === 'number' && v > de && v < ate && (!NAO_E_HORA.test(k) || k === 'jurosDesde')) o[k] = v - ms;
        }
      };
      andar(s);
    }
    // Avança o relógio até "now". Pausa longa = tempo fora (limitado).
    function advance(s, now) {
      const report = { offline: false, elapsedMs: 0, simulatedMs: 0, sales: 0, expenses: 0,
        newProblems: 0, forced: [], crisis: false };
      const dt = now - s.lastTick;
      if (dt <= 0) {
        const max = Math.max(C.relogio.esperaMaxHoras, maxOfflineHours(s)) * 60 * MIN;
        if (-dt > max) recuarRelogio(s, -dt - max);
        return report;
      }
      report.elapsedMs = dt;
      report.offline = dt > C.segundosParaContarComoFora * 1000;
      if (!report.offline) s.stats.playMs = (s.stats.playMs || 0) + dt; // tempo com o jogo aberto
      if (!report.offline && !s.crisis && !s.bankrupt && !temAtraso(s)) { // cada hora jogada sem atraso sobe o score
        s.scoreHoraMs = (s.scoreHoraMs || 0) + dt;
        const horas = Math.floor(s.scoreHoraMs / (60 * MIN));
        if (horas > 0) { s.scoreHoraMs -= horas * 60 * MIN; mudarScore(s, horas * C.credito.ganhos.porHoraJogada, 'hora jogada'); }
      }

      if (s.crisis || s.bankrupt) { // empresa parada esperando o jogador
        s.nextProblemAt += dt;
        s.nextEventAt += dt;
        s.nextOrderAt += dt;
        if (s.order) s.order.ate += dt;
        for (const p of s.problems) if (p.cobrador) p.cobrador.volta += dt; // loja parada: o cobrador espera
        if (s.aVista) s.aVista.ate += dt; // e o prazo do banco também
        protestoTick(s, now, report);     // o cartório não espera
        s.lastTick = now;
        agiotaTick(s, now, report);       // nem o agiota
        rivalTick(s, now, report);        // o rival continua contando o prazo para desistir
        return report;
      }

      if (report.offline && s.boosts) { // Panfletagem e Noite VIP são para o jogo aberto: acabam quando o jogador sai
        s.boosts.panfletagem = 0; s.boosts.vip = 0;
      }
      const sim = report.offline ? Math.min(dt, maxOfflineHours(s) * 60 * MIN) : dt;
      if (report.offline && s.boosts && s.boosts.turno && dt > (maxOfflineHours(s) - C.boosts.turno.horas) * 60 * MIN) { // saída curta não gasta
        s.boosts.turno = false; report.turno = true; } // o turno da noite foi usado
      const dividaAntes = s.divida || 0;
      report.simulatedMs = sim;
      const saiuEm = s.lastTick;
      const antesEquipe = {};
      if (report.offline) for (const k of C.equipe.quem) { // fechado: a equipe descansa e rende descansada desde o começo
        const m = membro(s, k);
        if (m) { antesEquipe[k] = { energia: m.energia, nivel: nivelDoXp(m.xp) }; m.energia = 1; }
      }
      let t = s.lastTick, vendasLoja = 0; // vendasLoja: só a loja atual, sem a rede
      const end = s.lastTick + sim;

      while (t < end) {
        const debt = debtPerMin(s, t);
        // a dívida acaba no meio do trecho: corta o trecho ali
        const fimDivida = debt > 0 ? t + (s.divida / debt) * MIN : Infinity;
        const fimRival = rivalAberto(s) ? s.rival.ate : Infinity; // o rival desiste no meio do trecho
        const fimGerente = report.offline ? proximaAcaoGerente(s, saiuEm) : Infinity; // o gerente atende no meio do trecho
        const segEnd = Math.min(end, s.nextProblemAt, Math.max(t, fimDivida), Math.max(t, proximaVoltaCobrador(s)), Math.max(t, fimRival), Math.max(t, fimGerente), proximaViradaNatal(t));
        const mins = (segEnd - t) / MIN;
        const daLoja = salesPerMin(s, t), sales = daLoja + networkPerMin(s), exp = expensesPerMin(s, t), net = sales - exp - debt;

        if (net < 0 && s.cash + net * mins <= 0) { // caixa zera no meio do trecho
          const minsToZero = Math.max(0, s.cash / -net);
          if (debt > 0) { s.divida = Math.max(0, s.divida - debt * minsToZero); report.divida = (report.divida || 0) + debt * minsToZero; }
          report.sales += sales * minsToZero;
          vendasLoja += daLoja * minsToZero;
          report.expenses += exp * minsToZero;
          s.earnedThisRun += sales * minsToZero;
          s.stats.totalEarned += sales * minsToZero;
          s.cash = 0;
          t += minsToZero * MIN;
          checkCrisis(s);
          report.crisis = true;
          break;
        }
        report.sales += sales * mins;
        vendasLoja += daLoja * mins;
        report.expenses += exp * mins;
        s.earnedThisRun += sales * mins;
        s.stats.totalEarned += sales * mins;
        s.cash += net * mins;
        if (debt > 0) {
          // chegou ao fim da dívida: zera de vez (evita resto de arredondamento que trava o tempo)
          const pago = segEnd >= fimDivida ? s.divida : Math.min(s.divida, debt * mins);
          s.divida = segEnd >= fimDivida ? 0 : s.divida - pago;
          report.divida = (report.divida || 0) + pago;
        }
        t = segEnd;
        if (s.rival) rivalTick(s, t, report);

        if (proximaVoltaCobrador(s) <= t) {
          cobradoresVoltam(s, t, report);
          if (checkCrisis(s)) { report.crisis = true; break; }
        }
        if (t >= s.nextProblemAt) {
          const resolvidosFora = report.offline && report.gerente ? report.gerente.total : 0; // fora do jogo, o limite conta os que o gerente já resolveu
          if (!(report.offline && s.problems.length + resolvidosFora >= maxPending(s)) && guardiaoEspanta(s, report)) {
            // o Faísca espantou: o problema não nasce
          } else if (s.problems.length + resolvidosFora >= maxPending(s)) {
            if (!report.offline) {
              // Presente e sem espaço: o problema mais antigo cobra sozinho
              const old = s.problems.find((x) => !x.cobrador) || s.problems[0];
              const c = applyProblem(s, old);
              report.forced.push({ type: old.type, total: c.total });
              s.problems.push(problemaNovo(s, t));
              report.newProblems++;
            }
            // Fora do jogo: acumula só até o limite
          } else {
            s.problems.push(problemaNovo(s, t));
            report.newProblems++;
          }
          s.nextProblemAt = t + problemInterval(s);
          if (checkCrisis(s)) { report.crisis = true; break; }
        }
        if (report.offline) {
          gerenteAge(s, t, saiuEm, report);
          if (s.crisis || s.bankrupt) { report.crisis = true; break; }
        }
      }
      // Loja online: as horas além do limite normal + a parte dos +5% por nível nas outras horas
      // (só a loja atual: a rede não conta)
      const vendeuMs = t - s.lastTick, alemMs = Math.max(0, vendeuMs - C.horasMaximasFora * 60 * MIN);
      const fatorOnline = 1 + nivelEfeito(s, 'lojaOnline', 'bonusVendas'), extra = vendeuMs > 0 ? alemMs / vendeuMs : 0;
      report.lojaOnline = report.offline && nivel(s, 'lojaOnline') > 0
        ? vendasLoja * extra + vendasLoja * (1 - extra) * (1 - 1 / fatorOnline) : 0;
      if (report.offline) {
        report.equipeSubiu = [];
        for (const k in antesEquipe) {
          const m = membro(s, k), a = antesEquipe[k];
          if (!m) continue;
          m.energia = Math.min(1, a.energia + dt / MIN / C.equipe.descansoForaMin);
          m.xp += vendeuMs / MIN * C.equipe.foraConta;
          if (nivelDoXp(m.xp) > a.nivel) report.equipeSubiu.push({ k, nivel: nivelDoXp(m.xp) });
        }
      }
      // O cobrador trabalha também além do limite de horas fora; na crise ele espera
      if (s.crisis || s.bankrupt) { for (const p of s.problems) if (p.cobrador) p.cobrador.volta += now - t; }
      else if (proximaVoltaCobrador(s) <= now) { cobradoresVoltam(s, now, report); if (checkCrisis(s)) report.crisis = true; }
      // Dívida paga com as vendas: os juros diminuem junto; se acabou, conta como quitada
      if (dividaAntes > 0 && s.divida < dividaAntes) {
        s.dividaJuros = (s.dividaJuros || 0) * (s.divida / dividaAntes);
        if (s.divida <= 0) { s.dividaJuros = 0; mudarScore(s, C.credito.ganhos.quitarEmprestimo, 'dívida quitada'); }
      }
      if (s.crisis || s.bankrupt) { if (s.aVista) s.aVista.ate += now - t; }
      else aVistaVence(s, now, report);
      // Boleto que nasceu com o jogo fechado: o relógio dos juros começa quando o jogador volta
      if (report.offline && !s.crisis && !s.bankrupt) gerenteAge(s, now, saiuEm, report); // última passada antes do cartório
      if (report.offline) for (const p of s.problems) if (p.type === 'boleto' && p.createdAt > now - dt && p.jurosDesde < now) p.jurosDesde = now;
      protestoTick(s, now, report);
      agiotaTick(s, now, report);
      rivalTick(s, now, report);
      // Tempo além do limite (ou após a crise) não conta: desloca o agendamento
      s.nextProblemAt += now - t;
      s.lastTick = now;

      // Eventos e encomendas: só acontecem com o jogador presente
      if (report.offline) {
        s.prateleira = shelfCapacity(s); s.prateleiraRepondo = false; s.prateleiraAcc = 0;
        // fora do jogo a peça não faz nada; a recarga do poder segue no relógio (como o Frenesi)
        s.peca = { ...pecaLimpa(), poderProntoEm: s.peca ? s.peca.poderProntoEm : 0 };
        s.faisca = { ...faiscaLimpo(), guardiaoDia: s.faisca ? s.faisca.guardiaoDia : '' };
        s.event = null;
        const voltou = report.elapsedMs >= C.eventos.voltaRapidaMin * MIN; // sessão curta também vê o Faísca e um evento
        if (voltou && faiscaAtivo(s)) s.faisca.proximoPedido = now + between(...C.faisca.voltaSeg) * 1000;
        s.nextEventAt = now + (voltou ? between(...C.eventos.voltaMin) * MIN : eventInterval());
        s.order = null;
        s.nextOrderAt = now + C.encomendas.primeiraEm * MIN;
      } else if (!s.crisis && !s.bankrupt) {
        orderRainTick(s, now - dt, now);
        orderTick(s, now, report);
        shelfTick(s, dt);
        pieceTick(s, now);
        faiscaTick(s, now);
      }
      if (!report.offline && !s.crisis && !s.bankrupt && now >= s.nextEventAt) {
        const type = pickEvent(s, now);
        const dur = C.eventos.tipos[type].duracaoSeg * 1000;
        s.event = C.eventos.tipos[type].nomes ? makeSpecialEvent(s, now, type) : { type, until: now + dur };
        s.nextEventAt = now + dur + eventInterval();
        report.event = type;
      }
      return report;
    }

    // ---------- Melhorias ----------
    function custoDoNivel(s, key, n) { // de n para n + 1
      const m = C.melhorias[key];
      const normal = Math.min(n, m.nivelMaximo - 1), est = n - normal; // ⭐: ×2,2 por nível depois do último normal
      const multE = (C.melhoriasEstrela && C.melhoriasEstrela.multiplicadorCusto) || m.multiplicadorCusto;
      return m.custoBase * Math.pow(m.multiplicadorCusto, normal) * Math.pow(multE, est) * storeSize(s);
    }
    function upgradeCost(s, key) {
      return Math.round(custoDoNivel(s, key, s.upgrades[key] || 0) * (1 - eventEffect(s, 'descontoMelhorias')));
    }

    const LIMITE_ESTRELAS = 200; // na prática sem fim; só protege o save
    function upgradesForRamo(s) { return MELHORIAS.filter((k) => !C.melhorias[k].ramo || C.melhorias[k].ramo === s.ramo); }
    function canBuy(s, key) {
      if (C.melhorias[key] && C.melhorias[key].ramo && C.melhorias[key].ramo !== s.ramo) return false;
      return !!C.melhorias[key] && !s.crisis && !s.bankrupt && s.upgrades[key] < C.melhorias[key].nivelMaximo + LIMITE_ESTRELAS
        && s.cash >= upgradeCost(s, key);
    }

    function buyUpgrade(s, key) {
      if (!canBuy(s, key)) return false;
      s.cash -= upgradeCost(s, key);
      s.upgrades[key] += 1;
      contarEvolucao(s, key);
      s.stats.upgradesBought = (s.stats.upgradesBought || 0) + 1;
      const recentes = (s.comprasRecentes || []).filter((t) => s.lastTick - t < 60000);
      recentes.push(s.lastTick); s.comprasRecentes = recentes.slice(-10);
      if (recentes.length >= 10) s.stats.maratona = true;
      return true;
    }

    // Botão rápido: a evolução que mais rende pelo preço (lucro por minuto de base, sem Frenesi, evento ou poder).
    // Megafone e melhoria da peça não mexem nesse lucro: entram quando custam até C.rapidoApoio da escolhida, a mais barata primeiro.
    // Lucro por minuto com o jogo aberto: vendas automáticas + clientes na loja (gasto médio, com VIPs) − despesas
    function openProfitPerMin(s) {
      if (s.crisis || s.bankrupt) return 0;
      const r = spendRange(s), vipMed = (C.clientes.vipMultiplicadorMin + C.clientes.vipMultiplicadorMax) / 2;
      const porCliente = (r.min + r.max) / 2 * (1 + vipChance(s) * (vipMed - 1));
      return netPerMin(s) + baseClientsPerMin(s) * porCliente;
    }
    const MODOS_RAPIDO = ['melhor', 'barato'];
    function setRapidoModo(s, modo) {
      if (!MODOS_RAPIDO.includes(modo)) return false;
      s.settings.rapidoModo = modo; return true;
    }
    function bestUpgrade(s, modo) {
      if (s.crisis || s.bankrupt) return null;
      modo = modo || (s.settings && s.settings.rapidoModo) || 'melhor';
      const base = (u) => ({ ...s, frenzy: null, event: null, peca: s.peca && { ...s.peca, poderAte: 0, bonus: null }, upgrades: u });
      const net0 = openProfitPerMin(base({ ...s.upgrades }));
      const abertas = upgradesForRamo(s).filter((k) => s.upgrades[k] < C.melhorias[k].nivelMaximo + LIMITE_ESTRELAS);
      if (!abertas.length) return { tudoMax: true };
      let melhor = null, razao = -1;
      const apoio = [];
      if (modo !== 'barato') for (const k of abertas) {
        const g = openProfitPerMin(base({ ...s.upgrades, [k]: s.upgrades[k] + 1 })) - net0;
        if (g > 1e-9 && g / upgradeCost(s, k) > razao) { razao = g / upgradeCost(s, k); melhor = k; }
        else if (g <= 1e-9 && nivelEfeito(s, k, 'intervaloMenor') < 0.8) apoio.push(k); // 0,8 é o teto da peça mais rápida
      }
      const barata = apoio.sort((a, b) => upgradeCost(s, a) - upgradeCost(s, b))[0];
      if (melhor && barata && upgradeCost(s, barata) <= upgradeCost(s, melhor) * (C.rapidoApoio || 0)) melhor = null;
      if (!melhor && barata) melhor = barata;
      const grupo = modo === 'barato' ? 0 : melhor && melhor !== barata ? 1 : 2;
      if (!melhor) melhor = abertas.reduce((a, k) => (upgradeCost(s, k) < upgradeCost(s, a) ? k : a));
      const custo = upgradeCost(s, melhor);
      return { key: melhor, custo, nivel: s.upgrades[melhor] + 1, pode: canBuy(s, melhor), falta: Math.max(0, custo - s.cash), grupo };
    }

    // ---------- Minigame ----------
    function contarPerfeito(s, foi) { if (foi) s.stats.perfects = (s.stats.perfects || 0) + 1; return foi; }
    // distance: 0 (centro) a 1 (borda)
    function minigameResult(s, distance) {
      const g = C.minigame;
      const d = Math.abs(distance);
      const perfect = d <= g.zonaPerfeita;
      let discount = perfect ? 1 : Math.max(0, 1 - (d - g.zonaPerfeita) / (g.distanciaSemDesconto - g.zonaPerfeita));
      if (!perfect) discount = Math.min(g.tetoSemPerfeito || 1, discount + bonus(s, 'descontoExtra')); // 100% só na perfeita
      contarPerfeito(s, perfect);
      s.stats.negotiations = (s.stats.negotiations || 0) + 1;
      return { discount, perfect };
    }

    // Cliente que não paga: toques rápidos convencem o cliente
    function cobrancaResult(s, toques) {
      const g = C.minigames.cobranca;
      const discount = Math.min(g.tetoComBonus || 1, Math.min(1, toques / g.toquesParaMaximo) * g.descontoMaximo + bonus(s, 'descontoExtra'));
      s.stats.negotiations = (s.stats.negotiations || 0) + 1;
      return { discount, perfect: contarPerfeito(s, toques >= g.toquesParaMaximo) };
    }

    // Fiscalização: achar o papel certo em cada rodada
    function papeladaResult(s, acertos) {
      const g = C.minigames.papelada;
      const discount = Math.min(g.tetoComBonus || 1, (acertos / g.rodadas) * g.descontoMaximo + bonus(s, 'descontoExtra'));
      s.stats.negotiations = (s.stats.negotiations || 0) + 1;
      return { discount, perfect: contarPerfeito(s, acertos >= g.rodadas) };
    }

    // Conta pendurada: achar o nome do freguês no caderninho em cada rodada
    function caderninhoResult(s, acertos) {
      const g = C.minigames.caderninho;
      if (acertos > 0) s.stats.fiadosCobrados = (s.stats.fiadosCobrados || 0) + 1;
      const discount = Math.min(g.tetoComBonus || 1, (acertos / g.rodadas) * g.descontoMaximo + bonus(s, 'descontoExtra'));
      s.stats.negotiations = (s.stats.negotiations || 0) + 1;
      return { discount, perfect: contarPerfeito(s, acertos >= g.rodadas) };
    }

    // Evento "Entrega chegou": cada caixa arrumada vale dinheiro
    // Abriu o minigame: a entrega espera ele acabar (senão, tocada no fim, pagava R$ 0)
    function segurarEntrega(s, lendoSeg) { // lendoSeg: tempo para ler a tela antes do "Começar!"
      const e = eventActive(s);
      if (!e || e.type !== 'entrega') return false;
      e.until = Math.max(e.until, s.lastTick + (C.minigames.estoque.segundos + 5 + (lendoSeg || 0)) * 1000);
      return true;
    }
    function estoqueResult(s, caixas) {
      const e = eventActive(s);
      if (!e || e.type !== 'entrega' || s.crisis || s.bankrupt) return 0;
      const valor = Math.round(baseSalesPerMin(s) * C.minigames.estoque.minutosDeVendaPorCaixa * Math.max(0, caixas));
      s.cash += valor;
      s.earnedThisRun += valor;
      s.stats.totalEarned += valor;
      s.event = null;
      return valor;
    }

    // ---------- Crise ----------
    function maiorEvolucao(s) {
      let melhor = null;
      for (const k of MELHORIAS) if (nivel(s, k) > 0 && (!melhor || nivel(s, k) > nivel(s, melhor))) melhor = k;
      return melhor;
    }
    // quanto custou o último nível comprado (mesma conta da compra, sem o desconto de evento)
    function custoPago(s, k) { return Math.round(custoDoNivel(s, k, nivel(s, k) - 1)); }

    // O que cada ação pode render (para mostrar antes de escolher)
    // Quantas crises seguidas (sem a folga de esqueceHoras entre elas)
    function crisesSeguidas(s) {
      const S = C.crise.seguidas;
      const agora = s.crisis && s.crisis.startedAt ? s.crisis.startedAt : s.lastTick; // tempo parado na crise não conta como folga
      if (!(s.crisesSeguidas > 0) || agora - (s.ultimaCriseFim || 0) >= S.esqueceHoras * 60 * MIN) return 0;
      return s.crisesSeguidas;
    }
    function crisisPreview(s, key, dayKey) {
      const a = C.crise.acoes[key];
      if (a.vendeEquipamento) {
        const k = maiorEvolucao(s);
        const v = k ? Math.round(custoPago(s, k) * a.fracaoDoCusto) : 0;
        return { min: v, max: v, chance: 1, disponivel: !!k, evolucao: k };
      }
      const b = baseSalesPerMin(s) * Math.pow(1 - C.crise.seguidas.perda, crisesSeguidas(s));
      const r = { min: Math.round(b * a.minimo), max: Math.round(b * a.maximo), chance: a.chanceSucesso, disponivel: true };
      const dia = dayKey || (s.daily && s.daily.day);
      if (a.divida && scoreFaixa(s) === 'sujo') { r.disponivel = false; r.motivo = 'O banco não empresta para nome sujo'; }
      else if (a.divida && s.divida > 0) { r.disponivel = false; r.motivo = 'O banco não empresta com dívida aberta'; }
      else if (a.umaVezPorDia && dia && s.familiaDia === dia) { r.disponivel = false; r.motivo = 'A família já ajudou hoje'; }
      return r;
    }

    function crisisActionsLeft(s, dayKey) {
      if (!s.crisis) return 0;
      const usadas = Object.keys(s.crisis.used).length;
      const disponiveis = Object.keys(C.crise.acoes).filter((k) => !s.crisis.used[k] && crisisPreview(s, k, dayKey).disponivel).length;
      return Math.min(C.crise.maximoAcoes + bonus(s, 'acoesCriseExtra') - usadas, disponiveis);
    }

    function crisisAction(s, key, dayKey) {
      if (!s.crisis || s.crisis.used[key] || crisisActionsLeft(s, dayKey) <= 0) return null;
      const a = C.crise.acoes[key];
      const prev = crisisPreview(s, key, dayKey);
      if (!prev.disponivel) return null;
      s.crisis.used[key] = true;
      const dia = dayKey || (s.daily && s.daily.day);
      if (a.umaVezPorDia && dia) s.familiaDia = dia; // pediu: conta o dia mesmo se não der certo
      const success = rng() < a.chanceSucesso;
      let amount = 0;
      if (success) {
        if (a.vendeEquipamento) {
          amount = prev.min;
          s.upgrades[prev.evolucao] -= 1;
        } else {
          amount = Math.round(baseSalesPerMin(s) * Math.pow(1 - C.crise.seguidas.perda, crisesSeguidas(s)) * between(a.minimo, a.maximo));
          if (a.perdeNivelEstoque && s.upgrades.estoque > 0) s.upgrades.estoque -= 1;
        }
        s.cash += amount;
        if (a.divida) { s.divida = (s.divida || 0) + Math.round(amount * a.divida.fator); s.dividaJuros = (s.dividaJuros || 0) + Math.round(amount * (a.divida.fator - 1)); }
        if (a.penalidade) {
          s.debuffs = s.debuffs || {};
          s.debuffs[a.penalidade.tipo] = s.lastTick + a.penalidade.minutos * MIN;
          s.debuffs[a.penalidade.tipo + 'Nivel'] = crisesSeguidas(s);
        }
      }
      const result = { success, amount, recovered: false, bankrupt: false };
      if (s.cash > 0) {
        s.crisis = null;
        s.stats.crisesSurvived += 1;
        s.crisesSeguidas = crisesSeguidas(s) + 1;
        s.ultimaCriseFim = s.lastTick;
        result.recovered = true;
      } else if (crisisActionsLeft(s) <= 0) {
        s.crisis = null;
        s.bankrupt = true;
        s.stats.bankruptcies += 1;
        result.bankrupt = true;
      }
      return result;
    }

    // ---------- Dia: bônus de retorno e missões ----------
    function diaAnterior(dayKey) {
      const d = new Date(dayKey + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() - 1);
      return d.toISOString().slice(0, 10);
    }
    function minutosDeVenda(s, m) { return Math.round(baseSalesPerMin(s) * m); }

    // Em que semana e dia da roda do presente cai a sequência, e quantos minutos de vendas ele vale.
    // Nunca diminui: depois do 7º dia, cada dia seguido soma bonusDiarioPorDia minutos.
    function diaDoPresente(streak) {
      const tab = C.bonusDiario, n = tab.length, k = Math.max(1, streak || 1), i = k - 1;
      const minutos = k <= n ? tab[i] : tab[n - 1] + (k - n) * (C.bonusDiarioPorDia || 0);
      return { semana: Math.floor(i / n) + 1, dia: (i % n) + 1, minutos };
    }

    // Chamar ao abrir o jogo (dayKey = data local 'AAAA-MM-DD')
    function startDay(s, dayKey) {
      const d = s.daily;
      if (d.day === dayKey) return null;
      if (d.lastDay && dayKey < d.lastDay) return null; // relógio do celular voltou: nada muda
      d.streak = d.lastDay && d.lastDay === diaAnterior(dayKey) ? d.streak + 1 : 1;
      s.stats.melhorSequencia = Math.max(s.stats.melhorSequencia || 0, d.streak);
      d.lastDay = dayKey;
      s.stats.daysPlayed = (s.stats.daysPlayed || 0) + 1;
      if (!s.stats.firstDay) s.stats.firstDay = dayKey;
      d.day = dayKey;
      const p = diaDoPresente(d.streak);
      d.bonusPendente = Math.round(minutosDeVenda(s, p.minutos) * (1 + bonus(s, 'presenteExtra')));
      return { streak: d.streak, bonus: d.bonusPendente };
    }

    // Missões: rodada nova a cada renovaHoras (a nova substitui a anterior, terminada ou não)
    function nextMissionsAt(s) { return (s.daily.missionsAt || 0) + C.missoes.renovaHoras * 60 * MIN; }
    function refreshMissions(s, now) {
      const d = s.daily;
      if (d.missions && d.missions.length && typeof d.missionsAt === 'number' && now < nextMissionsAt(s)) return false;
      const resto = Object.keys(C.missoes.tipos);
      const escolhidas = [];
      while (escolhidas.length < C.missoes.porDia && resto.length) {
        escolhidas.push(resto.splice(Math.min(resto.length - 1, Math.floor(rng() * resto.length)), 1)[0]);
      }
      d.missions = escolhidas.map((k) => {
        const def = C.missoes.tipos[k];
        const meta = def.metaEmMinutosDeVenda ? minutosDeVenda(s, def.metaEmMinutosDeVenda) : def.meta;
        return { tipo: k, meta, base: s.stats[def.stat] || 0, recompensa: minutosDeVenda(s, def.minutosDeVenda), claimed: false };
      });
      d.missionsAt = now;
      return true;
    }

    // Missões semanais: a semana começa na segunda-feira (dia local)
    function weekKey(dayKey) {
      const d = new Date(dayKey + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      return d.toISOString().slice(0, 10);
    }
    const statSemana = (s, k) => (k === 'wins' ? s.wins || 0 : (s.stats[k] || 0));
    function metaSemana(s, def) {
      if (!def.metaPorVitorias) return def.meta;
      return def.metaPorVitorias.filter(([v]) => (s.wins || 0) >= v).pop()[1];
    }
    // O prêmio acompanha a loja durante a semana e nunca diminui (missões antigas, sem minutos, ficam no valor sorteado)
    function weeklyReward(s, m) { return m.claimed || !(m.minutos > 0) ? m.recompensa : Math.max(m.recompensa, minutosDeVenda(s, m.minutos)); }
    function refreshWeekly(s, dayKey) {
      const key = weekKey(dayKey), d = s.daily;
      if (d.semana && d.semana.key === key && Array.isArray(d.semana.missions)) return false;
      const T = C.missoesSemana.tipos, resto = Object.keys(T), escolhidas = [];
      while (escolhidas.length < C.missoesSemana.porSemana && resto.length) {
        escolhidas.push(resto.splice(Math.min(resto.length - 1, Math.floor(rng() * resto.length)), 1)[0]);
      }
      d.semana = { key, estrela: false, missions: escolhidas.map((k) => ({
        tipo: k, meta: metaSemana(s, T[k]), base: statSemana(s, T[k].stat), minutos: T[k].minutosDeVenda,
        recompensa: minutosDeVenda(s, T[k].minutosDeVenda), claimed: false })) };
      return true;
    }
    function weeklyProgress(s, m) {
      const def = C.missoesSemana.tipos[m.tipo];
      const feito = def ? Math.max(0, statSemana(s, def.stat) - m.base) : 0;
      return { feito: Math.min(feito, m.meta), meta: m.meta, pronto: !!def && feito >= m.meta };
    }
    function claimWeekly(s, i) {
      const m = s.daily.semana && s.daily.semana.missions[i];
      if (!m || m.claimed || s.crisis || s.bankrupt || !weeklyProgress(s, m).pronto) return 0;
      m.recompensa = weeklyReward(s, m);
      m.claimed = true;
      s.cash += m.recompensa;
      s.stats.semanais = (s.stats.semanais || 0) + 1;
      return m.recompensa;
    }
    function claimWeeklyStar(s) {
      const w = s.daily.semana;
      if (!w || w.estrela || !w.missions.length || !w.missions.every((m) => m.claimed)) return false;
      w.estrela = true;
      s.stars = (s.stars || 0) + C.missoesSemana.estrelas;
      return true;
    }

    // Bolinhas de aviso das abas (a de novidades é da interface)
    function marcarCrescerVisto(s) { s.settings.crescerVisto = { run: s.run, caixa: Math.max(0, s.cash) }; }
    function marcarConquistasVistas(s) { s.settings.conquistasVistas = Object.keys(s.achievements || {}).length; }
    function avisosAbas(s) {
      // Crescer: só acende quando dá para comprar uma evolução que não dava na última visita à aba (nesta loja)
      const v = s.settings.crescerVisto, viu = v && typeof v === 'object' && v.run === s.run && isFinite(v.caixa) ? v.caixa : -Infinity;
      const crescer = !s.crisis && !s.bankrupt && upgradesForRamo(s).some((k) => canBuy(s, k) && upgradeCost(s, k) > viu);
      const diaria = (s.daily.missions || []).some((m) => !m.claimed && C.missoes.tipos[m.tipo] && missionProgress(s, m).pronto);
      const sem = s.daily.semana;
      const semanal = !!sem && Array.isArray(sem.missions) && (sem.missions.some((m) => !m.claimed && weeklyProgress(s, m).pronto)
        || (!sem.estrela && sem.missions.length > 0 && sem.missions.every((m) => m.claimed)));
      const conquista = Object.keys(s.achievements || {}).length > (s.settings.conquistasVistas || 0);
      const equipe = C.equipe.quem.some((k) => podeCafe(s, k) && estaCansado(membro(s, k)));
      return { crescer, equipe, progresso: podeGastarEstrelas(s) || diaria || semanal || conquista, ajustes: false };
    }

    // Cada vez que o jogador abre (ou volta para) o jogo
    function registerSession(s, hora) {
      s.stats.sessions = (s.stats.sessions || 0) + 1;
      if (typeof hora === 'number' && hora >= 0 && hora < 4) s.stats.madrugada = true;
    }

    // ---------- Conquistas em séries, secretas e títulos (Atualização 4a) ----------
    function registrarRamo(s) {
      const l = Array.isArray(s.stats.ramosJogados) ? s.stats.ramosJogados : [];
      if (!l.includes(s.ramo)) l.push(s.ramo);
      s.stats.ramosJogados = l;
    }
    function valorSerie(s, k) {
      const st = s.stats || {};
      switch (k) {
        case 'clientes': return st.customers || 0;
        case 'vips': return st.vips || 0;
        case 'faturamento': return st.totalEarned || 0;
        case 'frenesi': return st.frenzies || 0;
        case 'problemas': return st.problemsResolved || 0;
        case 'crises': return st.crisesSurvived || 0;
        case 'lojas': return s.wins || 0;
        case 'ramos': return (st.ramosJogados || []).length;
        case 'encomendas': return st.orders || 0;
        case 'pecas': return st.pecaToques || 0;
        case 'rivais': return st.rivaisVencidos || 0;
        case 'fiados': return st.fiadosCobrados || 0;
        case 'sequencia': return Math.max(st.melhorSequencia || 0, (s.daily && s.daily.streak) || 0);
        default: return 0;
      }
    }
    function seriesProgress(s, k) {
      const m = C.series[k].metas, nv = (s.series && s.series[k]) || 0;
      return { nivel: nv, atual: valorSerie(s, k), meta: nv < 3 ? m[nv] : m[2], max: nv >= 3 };
    }
    function premioBronze(s) {
      const P = C.seriesPremios;
      return Math.max(Math.round(baseSalesPerMin(s) * P.bronzeMinutos), Math.round(P.bronzeMinimo * storeSize(s)));
    }
    function checkSeries(s) {
      const novos = [];
      if (s.bankrupt) return novos;
      s.series = s.series || {};
      for (const k of Object.keys(C.series)) {
        let nv = s.series[k] || 0;
        while (nv < 3 && valorSerie(s, k) >= C.series[k].metas[nv]) {
          nv += 1; s.series[k] = nv;
          const premio = {};
          if (nv === 1) { premio.dinheiro = premioBronze(s); s.cash += premio.dinheiro; }
          else if (nv === 2) { premio.estrelas = C.seriesPremios.prataEstrelas; s.stars = (s.stars || 0) + premio.estrelas; }
          else {
            premio.titulo = C.series[k].titulo;
            const pet = Object.keys(C.pets.tipos).find((p) => C.pets.tipos[p].serie === k);
            if (pet) premio.pet = pet;
          }
          novos.push({ serie: k, nivel: nv, premio });
        }
      }
      return novos;
    }
    function petCarinho(s) { s.stats.petToques = (s.stats.petToques || 0) + 1; }
    function registrarVipDuplo(s) { s.stats.vipDuplo = true; }
    function checkSecretas(s) {
      const S = C.secretas, st = s.stats, novas = [];
      const test = {
        madrugada: () => !!st.madrugada,
        petCarinho: () => (st.petToques || 0) >= S.petCarinho.meta,
        vendaApertada: () => !!st.vendaApertada,
        maratona: () => !!st.maratona,
        semCrise: () => (st.vendasSemCrise || 0) >= S.semCrise.meta,
        vipDuplo: () => !!st.vipDuplo,
      };
      if (C.temaNatal && C.temaNatal.conquista) test[C.temaNatal.conquista] = () => temaNatal(new Date(s.lastTick));
      s.secretas = s.secretas || {};
      for (const k of Object.keys(S)) if (!s.secretas[k] && test[k] && test[k]()) { s.secretas[k] = true; novas.push(k); }
      return novas;
    }
    function titulos(s) {
      const l = [];
      for (const k of Object.keys(C.series)) if ((s.series || {})[k] >= 3) l.push({ id: k, nome: C.series[k].titulo });
      for (const k of Object.keys(C.secretas)) if ((s.secretas || {})[k]) l.push({ id: k, nome: C.secretas[k].titulo });
      return l;
    }
    function setTitulo(s, id) {
      if (id && !titulos(s).some((t) => t.id === id)) return false;
      s.settings.titulo = id || ''; return true;
    }
    function tituloAtual(s) { const t = titulos(s).find((x) => x.id === s.settings.titulo); return t ? t.nome : ''; }
    // ---------- 🎨 Personalização: dono e loja ----------
    const LADOS = ['dono', 'loja'];
    function visualGanho(s, lado, esp, id) {
      const d = C.visual[lado] && C.visual[lado][esp];
      const it = d && d.itens && d.itens[id];
      if (!it) return false;
      if (it.basico) return true;
      const l = it.libera || {};
      if (l.serie) return ((s.series || {})[l.serie] || 0) >= l.nivel;
      if (l.secreta) return !!(s.secretas || {})[l.secreta];
      return false;
    }
    function visualValido(s, lado, esp, v) {
      const d = C.visual[lado] && C.visual[lado][esp];
      if (!d || typeof v !== 'string') return false;
      if (d.cor) return C.visual.cores[d.cor].includes(v);
      if (d.lista) return C.visual[d.lista].includes(v);
      return visualGanho(s, lado, esp, v);
    }
    // Escolhas válidas de agora (o que não vale cai no padrão do espaço: save antigo, item que deixou de ser ganho)
    function visualAtual(s) {
      const v = (s.settings && s.settings.visual) || {}, out = {};
      for (const lado of LADOS) {
        out[lado] = {};
        for (const [esp, d] of Object.entries(C.visual[lado])) {
          const x = v[lado] && v[lado][esp];
          out[lado][esp] = visualValido(s, lado, esp, x) ? x : d.padrao;
        }
      }
      return out;
    }
    function setVisual(s, lado, esp, valor) {
      if (!visualValido(s, lado, esp, valor)) return false;
      const v = s.settings.visual = (s.settings.visual && typeof s.settings.visual === 'object') ? s.settings.visual : {};
      v[lado] = (v[lado] && typeof v[lado] === 'object') ? v[lado] : {};
      v[lado][esp] = valor;
      return true;
    }
    function bonusVisual(s, prop) {
      const a = visualAtual(s); let b = 0;
      for (const lado of LADOS) for (const [esp, id] of Object.entries(a[lado])) {
        const d = C.visual[lado][esp], it = d.itens && d.itens[id];
        if (it && !it.basico && it[prop]) b += it[prop];
      }
      return b;
    }
    function visualEspeciais() {
      const l = [];
      for (const lado of LADOS) for (const [esp, d] of Object.entries(C.visual[lado])) for (const [id, it] of Object.entries(d.itens || {})) if (!it.basico) l.push({ lado, espaco: esp, id });
      return l;
    }
    function visualNovos(s) {
      const visto = Array.isArray(s.settings.visualVisto) ? s.settings.visualVisto : [];
      return visualEspeciais().filter((x) => visualGanho(s, x.lado, x.espaco, x.id) && !visto.includes(`${x.lado}.${x.espaco}.${x.id}`));
    }
    function marcarVisualVisto(s) {
      s.settings.visualVisto = visualEspeciais().filter((x) => visualGanho(s, x.lado, x.espaco, x.id)).map((x) => `${x.lado}.${x.espaco}.${x.id}`);
    }

    function petGanho(s, tipo) {
      const p = C.pets.tipos[tipo];
      if (!p) return false;
      if (p.alfa) return !!s.alfa;
      if (p.especial) return ((s.series || {})[p.serie] || 0) >= 3;
      return true;
    }
    function petBloqueados(s) {
      return Object.keys(C.pets.tipos).filter((k) => C.pets.tipos[k].especial && !petGanho(s, k))
        .map((k) => { const p = C.pets.tipos[k], se = C.series[p.serie]; return { tipo: k, dica: `Ouro em ${se.nome}: ${fmtMeta(se, se.metas[2])}` }; });
    }
    function fmtMeta(se, v) { return `${se.dinheiro ? 'R$ ' : ''}${Number(v).toLocaleString('pt-BR')} ${se.unidade}`; }

    // 🤝 Presente de amigo: 10 min de vendas da loja de quem recebe; no máximo 5 contam por dia (o resto vira só abraço)
    function receberPresentesAmigos(s, n, dia) {
      const lim = C.amigos.presentesPorDia;
      const p = s.daily.presentesAmigos && s.daily.presentesAmigos.dia === dia ? s.daily.presentesAmigos : { dia, n: 0 };
      const contados = Math.max(0, Math.min(Math.floor(n) || 0, lim - p.n));
      s.daily.presentesAmigos = { dia, n: p.n + contados };
      if (!contados) return { contados: 0, valor: 0 };
      const valor = baseSalesPerMin(s) * C.amigos.presenteMin * contados;
      s.cash += valor;
      return { contados, valor };
    }

    function claimDailyBonus(s) {
      const v = s.daily.bonusPendente;
      if (!v || s.crisis || s.bankrupt) return 0;
      s.cash += v;
      s.daily.bonusPendente = 0;
      return v;
    }

    function missionProgress(s, m) {
      const def = C.missoes.tipos[m.tipo];
      const feito = Math.max(0, (s.stats[def.stat] || 0) - m.base);
      return { feito: Math.min(feito, m.meta), meta: m.meta, pronto: feito >= m.meta };
    }

    function claimMission(s, i) {
      const m = s.daily.missions[i];
      if (!m || m.claimed || s.crisis || s.bankrupt || !missionProgress(s, m).pronto) return 0;
      m.claimed = true;
      s.cash += m.recompensa;
      s.stats.missions = (s.stats.missions || 0) + 1;
      return m.recompensa;
    }

    // ---------- Conquistas ----------
    function checkAchievements(s) {
      const A = C.conquistas, got = [];
      const test = {
        faturamento: () => s.earnedThisRun >= A.faturamento.meta,
        bombeiro: () => s.stats.problemsResolved >= A.bombeiro.meta,
        fenix: () => s.stats.crisesSurvived >= 1,
        negociador: () => s.stats.perfects >= 1,
        expansao: () => ['estoque', 'divulgacao', 'atendimento'].every((k) => nivel(s, k) >= A.expansao.meta),
        tapeteVermelho: () => (s.stats.vips || 0) >= A.tapeteVermelho.meta,
        freguesia: () => (s.stats.customers || 0) >= A.freguesia.meta,
        blackFriday: () => (s.stats.frenzies || 0) >= A.blackFriday.meta,
        cascaGrossa: () => TIPOS.some((t) => resistance(s, t) >= (A.cascaGrossa.meta || C.resistenciaMaxima) - 1e-9),
        voltaPorCima: () => s.run >= A.voltaPorCima.meta,
        cofreCheio: () => s.cash >= A.cofreCheio.meta,
        lojaCompleta: () => MELHORIAS.every((k) => C.melhorias[k].ramo || nivel(s, k) >= A.lojaCompleta.meta), // peças não contam
        sempreNoPrazo: () => (s.stats.orders || 0) >= A.sempreNoPrazo.meta,
      };
      for (const k of Object.keys(test)) {
        if (!s.achievements[k] && A[k] && test[k]()) { s.achievements[k] = true; got.push(k); }
      }
      return got;
    }

    // ---------- Salvar / backup ----------
    function serialize(s) { return JSON.stringify(s); }

    function deserialize(text, now) {
      const o = JSON.parse(text);
      if (!o || typeof o !== 'object' || typeof o.cash !== 'number' || !isFinite(o.cash)
        || typeof o.lastTick !== 'number' || !o.upgrades || !Array.isArray(o.problems)) {
        throw new Error('Dados de jogo inválidos');
      }
      const base = newGame(now);
      const s = { ...base, ...o };
      s.upgrades = { ...base.upgrades, ...o.upgrades };
      for (const k of Object.keys(s.upgrades)) {
        const m = C.melhorias[k], v = Math.floor(Number(s.upgrades[k]) || 0);
        s.upgrades[k] = m ? Math.max(0, Math.min(m.nivelMaximo + LIMITE_ESTRELAS, v)) : v;
      }
      s.punishments = { ...base.punishments, ...o.punishments };
      // Save de antes da curva nova: guarda a resistência da regra antiga como piso (ninguém perde)
      const pisoVelho = o.resistenciaPiso && typeof o.resistenciaPiso === 'object' ? o.resistenciaPiso : null;
      s.resistenciaPiso = {};
      for (const t of TIPOS) {
        const v = pisoVelho ? Number(pisoVelho[t]) : Math.min(C.resistenciaMaxima, (Number(s.punishments[t]) || 0) * C.resistenciaPorPunicaoAntiga);
        if (isFinite(v) && v > 0) s.resistenciaPiso[t] = Math.min(C.resistenciaMaxima, v);
      }
      s.primeiros = Number.isInteger(o.primeiros) && o.primeiros >= 0 && o.primeiros < C.primeirosPassos.length ? o.primeiros : null;
      s.uso = limparUso(o.uso);
      s.ordemLoja = Array.isArray(o.ordemLoja) ? o.ordemLoja.filter((k) => typeof k === 'string').slice(0, 50) : [];
      const bo = o.boosts && typeof o.boosts === 'object' ? o.boosts : {};
      s.boosts = boostsLimpos();
      for (const k of ['panfletagem', 'vip', 'seguro']) {
        const v = Number(bo[k]);
        if (isFinite(v) && v > 0) s.boosts[k] = Math.min(v, s.lastTick + C.boosts[k].minutos * MIN);
      }
      s.boosts.turno = !!bo.turno;
      for (const k of BOOSTS) { const n = Math.floor(Number(bo.compras && bo.compras[k])); if (n > 0 && n < 1000) s.boosts.compras[k] = n; }
      s.gerenteTreino = Math.max(0, Math.min(C.gerente.treinoMinutos.length, Math.floor(Number(o.gerenteTreino)) || 0));
      s.metaRitmo = o.metaRitmo === 1 ? 1 : 0; // loja aberta antes do ritmo novo segue com a meta antiga
      s.stats = { ...base.stats, ...o.stats };
      s.frenzy = { ...base.frenzy, ...(o.frenzy || {}) };
      s.daily = { ...base.daily, ...(o.daily || {}) };
      const sem = s.daily.semana;
      if (sem && (typeof sem !== 'object' || typeof sem.key !== 'string' || !Array.isArray(sem.missions))) delete s.daily.semana;
      const ma = o.daily && o.daily.missionsAt;
      if (typeof ma !== 'number' || !isFinite(ma)) s.daily.missionsAt = now; // save de antes da renovação
      s.debuffs = { ...(o.debuffs || {}) };
      delete s.debuffs.parcelas; // as parcelas viraram dívida
      s.divida = Math.max(0, Number(o.divida) || 0);
      const sc = Number(o.score);
      s.score = o.score != null && o.score !== '' && isFinite(sc) ? Math.max(0, Math.min(1000, Math.round(sc))) : C.credito.inicial;
      s.scoreHoraMs = Math.max(0, Number(o.scoreHoraMs) || 0);
      s.dividaJuros = Math.max(0, Math.min(s.divida, Number(o.dividaJuros) || 0));
      const rv = o.rival, num = (x) => isFinite(Number(x)) ? Number(x) : null;
      s.rival = rv && typeof rv === 'object' && ['aberto', 'vencido', 'desistiu'].includes(rv.status) && num(rv.ate) != null
        ? { nome: cleanStoreName(rv.nome) || 'Loja rival', desde: num(rv.desde) ?? now, ate: num(rv.ate), tentarEm: num(rv.tentarEm) ?? now, status: rv.status } : null;
      const ag = o.agiota;
      s.agiota = ag && typeof ag === 'object' && isFinite(Number(ag.principal)) && Number(ag.principal) > 0
        ? { principal: Number(ag.principal), desde: isFinite(Number(ag.desde)) ? Number(ag.desde) : now,
          proximaVisita: isFinite(Number(ag.proximaVisita)) ? Number(ag.proximaVisita) : now + C.agiota.visitaHoras * 60 * MIN,
          visitas: Math.max(0, Math.floor(Number(ag.visitas)) || 0) } : null;
      const av = o.aVista;
      s.aVista = av && typeof av === 'object' && isFinite(Number(av.saldo)) && Number(av.saldo) > 0 && isFinite(Number(av.ate))
        ? { saldo: Number(av.saldo), ate: Number(av.ate) } : null;
      for (const p of s.problems) {
        if (p && p.type === 'boleto') {
          // save de antes dos juros crescentes: começa a contar agora (sem protesto retroativo)
          if (!isFinite(Number(p.jurosDesde)) || p.jurosDesde === null) p.jurosDesde = now;
          p.jurosDesde = Number(p.jurosDesde);
          p.multa = Math.max(0, Number(p.multa) || 0);
          p.protestado = p.protestado === true;
        }
        if (!p || !p.cobrador) continue;
        const v = Number(p.cobrador.volta), r = Number(p.cobrador.recupera);
        if (p.type !== 'calote' || !isFinite(v)) delete p.cobrador;
        else p.cobrador = { volta: v, recupera: isFinite(r) ? Math.max(0, Math.min(1, r)) : C.calote.cobrador.recupera[0] };
      }
      s.familiaDia = typeof o.familiaDia === 'string' ? o.familiaDia : '';
      s.crisesSeguidas = Math.max(0, Math.floor(Number(o.crisesSeguidas) || 0));
      s.ultimaCriseFim = Number(o.ultimaCriseFim) || 0;
      s.staff = { ...(o.staff || {}) };
      const eq = o.equipe && typeof o.equipe === 'object' ? o.equipe : {};
      s.equipe = {};
      for (const k of C.equipe.quem) if (s.staff[k]) { // quem já tinha equipe começa no nível 1, descansado
        const m = eq[k] || {}, en = Number(m.energia);
        s.equipe[k] = { xp: Math.max(0, Number(m.xp) || 0), energia: m.energia != null && isFinite(en) ? Math.max(0, Math.min(1, en)) : 1,
          cafeEm: Math.min(Number(m.cafeEm) || 0, s.lastTick + C.equipe.cafeEsperaMin * MIN) };
      }
      if (!C.ramos[s.ramo]) s.ramo = 'loja';
      if (s.crisis && !s.crisis.used) s.crisis.used = {};
      s.achievements = { ...(o.achievements || {}) };
      s.settings = { ...base.settings, ...(o.settings || {}) };
      s.alfa = o.alfa === true;
      for (const k of ['escuro', 'letraMaior', 'menosAnimacao', 'musica']) s.settings[k] = s.settings[k] === true;
      s.series = o.series && typeof o.series === 'object' ? { ...o.series } : {};
      s.secretas = {};
      if (o.secretas && typeof o.secretas === 'object') for (const k of Object.keys(o.secretas)) if (C.secretas[k] && o.secretas[k] === true) s.secretas[k] = true;
      if (s.crisis || s.bankrupt) s.teveCrise = true;
      if (!Array.isArray(o.stats && o.stats.ramosJogados)) {
        s.stats.ramosJogados = [...new Set(['loja', ...(s.rede || []).map((f) => f && f.ramo), s.ramo])].filter((r) => C.ramos[r]);
      }
      for (const k of Object.keys(s.series)) if (!C.series[k] || ![1, 2, 3].includes(s.series[k])) delete s.series[k];
      s.settings.petNome = cleanPetName(s.settings.petNome);
      if (!MODOS_RAPIDO.includes(s.settings.rapidoModo)) s.settings.rapidoModo = 'melhor';
      if (typeof s.settings.titulo !== 'string' || (s.settings.titulo && !titulos(s).some((t) => t.id === s.settings.titulo))) s.settings.titulo = '';
      registrarRamo(s);
      const cv = o.settings && o.settings.conquistasVistas;
      s.settings.conquistasVistas = typeof cv === 'number' && isFinite(cv) ? cv : Object.keys(s.achievements).length;
      if (!petOptions(s).includes(s.settings.pet)) s.settings.pet = 'gato';
      // Personalização: só strings nos lugares certos (o resto cai no padrão em visualAtual)
      const vis = s.settings.visual;
      if (vis && typeof vis === 'object') {
        const limpo = {};
        for (const lado of LADOS) if (vis[lado] && typeof vis[lado] === 'object') {
          limpo[lado] = {};
          for (const esp of Object.keys(C.visual[lado])) if (typeof vis[lado][esp] === 'string') limpo[lado][esp] = vis[lado][esp];
        }
        s.settings.visual = limpo;
      } else delete s.settings.visual;
      if ('visualVisto' in s.settings && !Array.isArray(s.settings.visualVisto)) delete s.settings.visualVisto;
      else if (s.settings.visualVisto) s.settings.visualVisto = s.settings.visualVisto.filter((x) => typeof x === 'string').slice(0, 100);
      if (o.skills === undefined && (o.stars || 0) > 0) {
        // save de antes da árvore: a estrela antiga valia bem mais que uma estrela de talento
        s.stars = o.stars * C.metas.estrelasPorEstrelaAntiga;
      }
      s.skills = {};
      for (const k of Object.keys(o.skills || {})) if (TALENTOS[k]) s.skills[k] = Math.min(TALENTOS[k].max, Math.max(0, Math.floor(o.skills[k]) || 0));
      if (o.skills && o.skills.maestria > 0 && maestriaAberta(s)) s.skills.maestria = Math.min(10000, Math.max(0, Math.floor(o.skills.maestria) || 0));
      s.nomeLoja = cleanStoreName(o.nomeLoja);
      if (Array.isArray(o.rede)) {
        s.rede = o.rede.filter((f) => f && typeof f === 'object').map((f) => ({
          nome: cleanStoreName(f.nome) || 'Filial', ramo: C.ramos[f.ramo] ? f.ramo : 'loja',
          porMin: Math.max(0, Number(f.porMin) || 0) }));
      } else {
        // save de antes da rede: as lojas já vendidas viram filiais genéricas
        s.rede = [];
        for (let i = 1; i <= (s.wins || 0); i++) {
          s.rede.push({ nome: 'Loja nº ' + i, ramo: 'loja', porMin: C.vendasPorMinuto * sizeForWins(i - 1) * C.rede.fracao });
        }
      }
      if (!o.startGranted) s.startGranted = bonusInicial(s);
      if (o.order && (typeof o.order !== 'object' || typeof o.order.meta !== 'number')) s.order = null;
      for (const k of ['nextProblemAt', 'nextEventAt']) if (typeof s[k] !== 'number' || !isFinite(s[k]) || s[k] <= 0) s[k] = base[k];
      if (typeof s.nextOrderAt !== 'number' || !isFinite(s.nextOrderAt)) s.nextOrderAt = base.nextOrderAt;
      if (typeof o.prateleira !== 'number' || !isFinite(o.prateleira)) { s.prateleira = shelfCapacity(s); s.prateleiraRepondo = false; s.prateleiraAcc = 0; }
      else s.prateleira = Math.max(0, Math.min(shelfCapacity(s), Math.floor(o.prateleira)));
      s.prateleiraRepondo = !!s.prateleiraRepondo; s.prateleiraAcc = Number(s.prateleiraAcc) || 0;
      const q = o.peca && typeof o.peca === 'object' ? o.peca : {};
      s.peca = pecaLimpa();
      for (const k of ['pedeAte', 'proximoPedido', 'poderAte', 'poderProntoEm']) if (isFinite(Number(q[k]))) s.peca[k] = Number(q[k]) || 0;
      if (q.bonus && Number(q.bonus.restam) > 0) {
        s.peca.bonus = { restam: Math.floor(Number(q.bonus.restam)), gasto: Number(q.bonus.gasto) || 1, itens: Math.max(1, Math.floor(Number(q.bonus.itens) || 1)), vip: q.bonus.vip === true };
      }
      const fq = o.faisca && typeof o.faisca === 'object' ? o.faisca : {};
      s.faisca = faiscaLimpo();
      for (const k of ['pedeAte', 'proximoPedido']) if (isFinite(Number(fq[k]))) s.faisca[k] = Number(fq[k]) || 0;
      s.faisca.dourado = fq.dourado === true;
      s.faisca.guardiaoDia = typeof fq.guardiaoDia === 'string' ? fq.guardiaoDia.slice(0, 10) : '';
      if (o.tutorialDone === undefined) s.tutorialDone = true; // quem já jogava não vê o tutorial
      if (s.stats.daysPlayed === undefined && s.daily.day) s.stats.daysPlayed = 1; // save de antes da contagem
      return s;
    }

    function exportBackup(s) {
      const json = serialize(s);
      const b64 = typeof btoa === 'function'
        ? btoa(unescape(encodeURIComponent(json)))
        : Buffer.from(json, 'utf8').toString('base64');
      return 'EMPREENDEDOR1:' + b64;
    }

    function importBackup(text, now) {
      let t = String(text || '').trim();
      if (t.startsWith('{')) return deserialize(t, now);
      if (!t.startsWith('EMPREENDEDOR1:')) throw new Error('Este texto não é um backup do jogo');
      t = t.slice('EMPREENDEDOR1:'.length).replace(/\s+/g, '');
      const json = typeof atob === 'function'
        ? decodeURIComponent(escape(atob(t)))
        : Buffer.from(t, 'base64').toString('utf8');
      return deserialize(json, now);
    }

    return {
      newGame, restart, receberPresentesAmigos, ramoLiberado, rivalAberto, rivalTick, rivalDificuldade, rivalPodeDisputar, rivalDisputa, staffCount, staffInfo, darCafe, canHire, hire, dismiss, goal, goalProgress, canSell, sellStore, advance, salesPerMin, baseSalesPerMin, networkPerMin, expensesPerMin, taxPerMin, debtPerMin, debuffFactor, netPerMin,
      clientsPerMin, vipChance, eventActive, startDay, refreshMissions, nextMissionsAt, registerSession, claimDailyBonus, missionProgress, claimMission, weekKey, refreshWeekly, weeklyReward, weeklyProgress, claimWeekly, claimWeeklyStar, frenzyState, frenzyActive, activateFrenzy, maxOfflineHours, bonus, spendRange, rollCustomer, receivePurchase,
      resistance, problemCost, resolveProblem, upgradeCost, storeSize, sizeForWins, hireCost, canBuy, buyUpgrade,
      goalForWins, caderninhoResult, registrarToque, registrarAba, minigameResult, cobrancaResult, chamarCobrador, tirarSatisfacao, scoreFaixa, mudarScore, bankOffer, agiotaLeva, takeLoan, jurosAtuais, agiotaOffer, agiotaSaldo, dividasPendentes, takeAgiota, pagarAgiota, payAVista, quitarPreco, quitarDivida, papeladaResult, estoqueResult, debuffActive,
      crisisPreview, primeiroPasso, avancarPrimeiros, segurarEntrega, relogioAtrasadoMs, crisisActionsLeft, crisisAction, checkAchievements, serialize, deserialize,
      exportBackup, importBackup, historicoRamos, boostAtivo, boostRestaMs, boostCost, canBuyBoost, buyBoost, BOOSTS, gerenteChance, treinoCost, canTrain, trainGerente, nivelEfeito, estrelas, maxOfflineHours, frenzyDurationMs, frenzyCooldownMs, makeProblem, MIN, TIPOS, MELHORIAS,
      diaDoPresente, setStoreName, cleanStoreName, storeNameIdea, markAlfa, petOptions, setPet, petNameIdea, setPetName, faiscaAtivo, faiscaState, tapFaisca, TALENTOS, skillLevel, skillCost, maestriaAberta, podeGastarEstrelas, starsSpent, starsAvailable, skillUnlocked, canBuySkill, buySkill, resetSkills, canResetSkills,
      acceptOrder, declineOrder, clearOrder, makeOrder, orderMeta, maxPending, baseClientsPerMin,
      shelfCapacity, shelfTake, shelfTakeMany, takeForCustomer, shelfRestock,
      pickEvent, temaNatal, natalAcabaEm, realSpecialDate, realFlowerDate, makeSpecialEvent,
      pieceOf, pieceState, pieceIntervalRange, upgradesForRamo, bestUpgrade, setRapidoModo, avisosAbas, marcarConquistasVistas, marcarCrescerVisto,
      checkSeries, seriesProgress, visualGanho, visualAtual, setVisual, visualNovos, marcarVisualVisto, visualEspeciais, checkSecretas, petCarinho, registrarVipDuplo, titulos, setTitulo, tituloAtual, petBloqueados, petGanho, checkCrisis, openProfitPerMin, tapPiece, activatePiecePower, itemsForNextCustomer, spendMultiplier, shelfRefiller, setShelfWorking,
      ramoHourFactor, ramoDayFactor, ramoHourBand, isPeakHour, eventEffect, problemInterval, frenzyClientsMultiplier,
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { createEngine };
  else root.createEngine = createEngine;
})(typeof self !== 'undefined' ? self : this);
