// Rodar com:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const T0 = 1_700_000_000_000;

// Sorteio previsível para os testes
function seq(...vals) { let i = 0; return () => vals[i++ % vals.length]; }
const meio = () => 0.5;

function engine(rng = meio, config = CONFIG) { return createEngine(config, rng); }

// ---------------- Tempo fora ----------------
test('tempo fora curto (até 60s) conta como presente', () => {
  const E = engine();
  const s = E.newGame(T0);
  const r = E.advance(s, T0 + 30 * 1000);
  assert.equal(r.offline, false);
  assert.ok(Math.abs(s.cash - (1000 + 6 * 0.5)) < 1e-9); // (12-6)/min * 0,5 min
});

test('1 hora fora rende vendas menos despesas, com problemas acumulando', () => {
  const E = engine();
  const s = E.newGame(T0);
  const r = E.advance(s, T0 + HORA);
  assert.equal(r.offline, true);
  assert.equal(r.simulatedMs, HORA);
  // problema em 2 min, depois a cada 37,5 min (meio de 25-50) → 2 problemas
  assert.equal(s.problems.length, 2);
  assert.ok(r.sales > 0 && r.expenses > 0);
  assert.ok(Math.abs(s.cash - (1000 + r.sales - r.expenses)) < 1e-6);
});

test('tempo fora é limitado a 8 horas', () => {
  const E1 = engine(), E2 = engine();
  const a = E1.newGame(T0), b = E2.newGame(T0);
  E1.advance(a, T0 + 8 * HORA);
  const r = E2.advance(b, T0 + 72 * HORA);
  assert.equal(r.simulatedMs, 8 * HORA);
  assert.ok(Math.abs(a.cash - b.cash) < 1e-6, 'renda de 72h = renda de 8h');
  assert.equal(b.lastTick, T0 + 72 * HORA);
});

test('fora do jogo os problemas param no limite de 3 e nada é cobrado à força', () => {
  const E = engine();
  const s = E.newGame(T0);
  const r = E.advance(s, T0 + 8 * HORA);
  assert.equal(s.problems.length, 3);
  assert.equal(r.forced.length, 0);
  assert.equal(s.punishments.boleto + s.punishments.calote + s.punishments.fiscal, 0);
});

test('presente e com 3 pendentes, o mais antigo é cobrado sozinho', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.advance(s, T0 + 8 * HORA); // enche
  let forced = 0, t = T0 + 8 * HORA;
  for (let i = 0; i < 60 * 60; i++) { t += 1000; forced += E.advance(s, t).forced.length; } // 1h presente
  assert.ok(forced >= 1);
  assert.equal(s.problems.length, 3);
});

test('o próximo problema continua agendado depois do tempo fora', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.advance(s, T0 + 30 * HORA);
  assert.ok(s.nextProblemAt > T0 + 30 * HORA);
});

test('fora do jogo a empresa não quebra: no máximo entra em crise e espera', () => {
  const cfg = { ...CONFIG, despesasPorMinuto: 20 }; // dá prejuízo
  const E = engine(meio, cfg);
  const s = E.newGame(T0);
  const r = E.advance(s, T0 + 8 * HORA);
  assert.equal(r.crisis, true);
  assert.equal(s.cash, 0);
  assert.ok(s.crisis);
  assert.equal(s.bankrupt, false);
  // continua esperando, sem mudar nada
  E.advance(s, T0 + 20 * HORA);
  assert.equal(s.cash, 0);
  assert.equal(s.bankrupt, false);
});

// ---------------- Problemas e resistência ----------------
test('cada punição resolvida aumenta a resistência daquele tipo', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 1e9;
  const danos = [];
  for (let i = 0; i < 7; i++) {
    const p = E.makeProblem(s, T0, 'fiscal');
    s.problems.push(p);
    danos.push(E.resolveProblem(s, p.id).total / p.amount);
  }
  const esperado = danos.map((_, i) => 1 - 0.5 * (1 - Math.pow(0.97, i)));
  danos.forEach((d, i) => assert.ok(Math.abs(d - esperado[i]) < 1e-9, `punição ${i + 1}`));
});

test('boleto negociado com perfeição não cobra juros nem conta como punição', () => {
  const E = engine();
  const s = E.newGame(T0);
  const p = E.makeProblem(s, T0, 'boleto');
  s.problems.push(p);
  const { discount, perfect } = E.minigameResult(s, 0.02);
  assert.equal(perfect, true);
  const c = E.resolveProblem(s, p.id, discount);
  assert.equal(c.total, p.amount);
  assert.equal(s.punishments.boleto, 0);
});

test('minigame: desconto cai com a distância do centro', () => {
  const E = engine();
  const s = E.newGame(T0);
  const a = E.minigameResult(s, 0.3).discount;
  const b = E.minigameResult(s, 0.6).discount;
  const c = E.minigameResult(s, 0.9).discount;
  assert.ok(a > b && b > c);
  assert.equal(c, 0);
});

test('problemas pendentes reduzem as vendas', () => {
  const E = engine();
  const s = E.newGame(T0);
  const antes = E.salesPerMin(s);
  s.problems.push(E.makeProblem(s, T0, 'calote'));
  assert.ok(Math.abs(E.salesPerMin(s) - antes * (1 - CONFIG.problemas.quedaVendasPorPendente)) < 1e-9);
});

// ---------------- Crise e falência ----------------
test('resolver um problema sem caixa abre a crise', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 50;
  const p = E.makeProblem(s, T0, 'fiscal');
  s.problems.push(p);
  E.resolveProblem(s, p.id);
  assert.ok(s.cash <= 0);
  assert.ok(s.crisis);
});

test('na crise a empresa fica parada', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = -100;
  s.crisis = { used: {}, startedAt: T0 };
  E.advance(s, T0 + HORA);
  assert.equal(s.cash, -100);
  assert.equal(E.buyUpgrade(s, 'estoque'), false);
});

test('crise: uma ação que volta ao positivo recupera a empresa', () => {
  const E = engine(meio);
  const s = E.newGame(T0);
  s.cash = -100;
  s.crisis = { used: {}, startedAt: T0 };
  const r = E.crisisAction(s, 'emprestimo');
  assert.equal(r.success, true);
  assert.equal(r.recovered, true);
  assert.equal(s.crisis, null);
  assert.equal(s.stats.crisesSurvived, 1);
  assert.deepEqual(E.checkAchievements(s), ['fenix']);
});

test('crise: cada ação só pode ser usada uma vez', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = -1e6;
  s.crisis = { used: {}, startedAt: T0 };
  assert.ok(E.crisisAction(s, 'cortarCustos'));
  assert.equal(E.crisisAction(s, 'cortarCustos'), null);
});

test('crise: as 3 ações sem voltar ao positivo levam à falência', () => {
  const E = engine(seq(0.9, 0.5));
  const s = E.newGame(T0);
  s.upgrades.estoque = 2;
  s.cash = -1e6;
  s.crisis = { used: {}, startedAt: T0 };
  E.crisisAction(s, 'emprestimo');
  E.crisisAction(s, 'liquidacao');
  assert.equal(s.upgrades.estoque, 1, 'liquidação perde 1 nível de estoque');
  const r = E.crisisAction(s, 'cortarCustos');
  assert.equal(r.bankrupt, true);
  assert.equal(s.bankrupt, true);
  assert.equal(s.stats.bankruptcies, 1);
});

// ---------------- Recomeço ----------------
test('recomeço zera a empresa e mantém resistências e conquistas', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = -5;
  s.bankrupt = true;
  s.upgrades = { estoque: 4, divulgacao: 2, atendimento: 1 };
  s.punishments = { boleto: 3, calote: 1, fiscal: 0 };
  s.achievements = { fenix: true, faturamento: true };
  s.stats.bankruptcies = 1;
  s.problems.push(E.makeProblem(s, T0, 'calote'));
  const n = E.restart(s, T0 + HORA);
  assert.equal(n.run, 2);
  assert.equal(n.cash, 1000 + 300, 'caixa inicial + bônus da Fênix');
  assert.ok(Object.values(n.upgrades).every((v) => v === 0) && Object.keys(n.upgrades).length === E.MELHORIAS.length);
  assert.equal(n.problems.length, 0);
  assert.equal(n.bankrupt, false);
  assert.deepEqual(n.punishments, { boleto: 3, calote: 1, fiscal: 0, fiado: 0 });
  assert.deepEqual(n.achievements, { fenix: true, faturamento: true });
  assert.equal(n.stats.bankruptcies, 1);
  assert.ok(Math.abs(E.resistance(n, 'boleto') - 0.5 * (1 - Math.pow(0.97, 3))) < 1e-12);
  // bônus de vendas da conquista vale na nova empresa
  assert.ok(Math.abs(E.salesPerMin(n) - 12 * 1.05) < 1e-9);
});

// ---------------- Melhorias e conquistas ----------------
test('melhoria custa mais a cada nível e aumenta as vendas', () => {
  const E = engine();
  const s = E.newGame(T0);
  const v0 = E.salesPerMin(s);
  const m = CONFIG.melhorias.estoque;
  assert.equal(E.upgradeCost(s, 'estoque'), m.custoBase);
  assert.ok(E.buyUpgrade(s, 'estoque'));
  assert.equal(s.cash, 1000 - m.custoBase);
  assert.equal(E.upgradeCost(s, 'estoque'), Math.round(m.custoBase * m.multiplicadorCusto));
  assert.ok(Math.abs(E.salesPerMin(s) - v0 * (1 + m.bonusVendas)) < 1e-9);
});

test('conquista de expansão com as 3 melhorias no nível 3', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.upgrades = { estoque: 3, divulgacao: 3, atendimento: 3 };
  assert.ok(E.checkAchievements(s).includes('expansao'));
  assert.deepEqual(E.checkAchievements(s), [], 'não repete');
});

// ---------------- Backup ----------------
test('exportar e importar backup preserva o jogo', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.advance(s, T0 + 3 * HORA);
  s.achievements.negociador = true;
  const txt = E.exportBackup(s);
  assert.ok(txt.startsWith('EMPREENDEDOR1:'));
  const back = E.importBackup(txt, T0);
  assert.deepEqual(back, s);
});

test('importar texto inválido dá erro claro', () => {
  const E = engine();
  assert.throws(() => E.importBackup('oi', T0), /não é um backup/);
  assert.throws(() => E.importBackup('EMPREENDEDOR1:e30=', T0), /inválidos/); // "{}"
});

// ---------------- Clientes ----------------
test('cliente comum gasta pouco no começo, dentro da faixa', () => {
  const E = engine(Math.random);
  const s = E.newGame(T0);
  for (let i = 0; i < 500; i++) {
    const c = E.rollCustomer(s);
    if (!c.vip) assert.ok(c.valor >= 1.5 && c.valor <= 4, `valor ${c.valor}`);
  }
});

test('atendimento faz os clientes gastarem mais', () => {
  const E = engine();
  const s = E.newGame(T0);
  const antes = E.rollCustomer(s).valor;
  s.upgrades.atendimento = 3;
  const depois = E.rollCustomer(s).valor;
  assert.ok(Math.abs(depois - antes * 1.6) < 0.02);
});

test('divulgação traz mais clientes por minuto', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(E.clientsPerMin(s), 6);
  s.upgrades.divulgacao = 2;
  assert.ok(Math.abs(E.clientsPerMin(s) - 7.8) < 1e-9);
});

test('cliente VIP aparece por sorte e gasta 15x a 30x', () => {
  const E = engine(seq(0.5, 0.01, 0.5)); // gasto médio, sorte de VIP, multiplicador médio
  const s = E.newGame(T0);
  const c = E.rollCustomer(s);
  assert.equal(c.vip, true);
  assert.ok(Math.abs(c.valor - 2.75 * 22.5) < 0.01);
  const comum = engine(seq(0.5, 0.9)).rollCustomer(s);
  assert.equal(comum.vip, false);
});

test('atendimento deixa o VIP mais comum', () => {
  const E = engine();
  const s = E.newGame(T0);
  const base = E.vipChance(s);
  s.upgrades.atendimento = 5;
  assert.ok(Math.abs(E.vipChance(s) - (base + 0.05)) < 1e-9);
});

test('compra do cliente entra no caixa de verdade', () => {
  const E = engine();
  const s = E.newGame(T0);
  const ganho = E.receivePurchase(s, { valor: 42.5, vip: true });
  assert.equal(ganho, 42.5);
  assert.equal(s.cash, 1042.5);
  assert.equal(s.earnedThisRun, 42.5);
  assert.equal(s.stats.vips, 1);
});

test('na crise não entram clientes nem dinheiro de compras', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.clientsPerMin(s), 0);
  assert.equal(E.receivePurchase(s, { valor: 10, vip: false }), 0);
  assert.equal(s.cash, 1000);
});

test('pendências também reduzem o gasto dos clientes', () => {
  const E = engine();
  const s = E.newGame(T0);
  const antes = E.spendRange(s).max;
  s.problems.push(E.makeProblem(s, T0, 'calote'));
  assert.ok(Math.abs(E.spendRange(s).max - antes * 0.9) < 1e-9);
});

// ---------------- Frenesi ----------------
test('frenesi: traz 2,5x clientes e +30% de gasto enquanto dura', () => {
  const E = engine();
  const s = E.newGame(T0);
  const gasto = E.spendRange(s).max;
  assert.equal(E.activateFrenzy(s), true);
  assert.equal(E.frenzyState(s).status, 'ativo');
  assert.equal(E.clientsPerMin(s), 15);
  assert.ok(Math.abs(E.spendRange(s).max - gasto * 1.3) < 1e-9);
});

test('frenesi: acaba depois de 30s e recarrega por 5 min', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.activateFrenzy(s);
  E.advance(s, T0 + 31 * 1000); // passa como "fora" (>60s não) — 31s presente
  assert.equal(E.frenzyState(s).status, 'recarregando');
  assert.equal(E.clientsPerMin(s), 6);
  assert.equal(E.activateFrenzy(s), false);
  E.advance(s, T0 + 31 * 1000 + 5 * MIN);
  assert.equal(E.frenzyState(s).status, 'pronto');
  assert.equal(E.activateFrenzy(s), true);
});

test('frenesi: não funciona na crise', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.activateFrenzy(s), false);
});

test('megafone: frenesi mais longo e recarga menor', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.upgrades.megafone = 2;
  E.activateFrenzy(s);
  const st = E.frenzyState(s);
  assert.equal(st.totalMs, 42 * 1000);
  assert.equal(s.frenzy.readyAt - s.frenzy.until, 300 * 0.8 * 1000);
});

// ---------------- Novas evoluções ----------------
test('contador reduz as despesas', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.upgrades.contador = 3;
  assert.ok(Math.abs(E.expensesPerMin(s) - 6 * 0.76) < 1e-9);
});

test('loja online aumenta as horas que rendem fora do jogo', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.upgrades.lojaOnline = 2;
  const r = E.advance(s, T0 + 48 * HORA);
  assert.equal(r.simulatedMs, 10 * HORA);
});

test('save antigo ganha as evoluções novas no nível 0', () => {
  const E = engine();
  const velho = E.newGame(T0);
  velho.upgrades = { estoque: 2, divulgacao: 1, atendimento: 0 };
  delete velho.frenzy;
  const s = E.deserialize(JSON.stringify(velho), T0);
  assert.equal(s.upgrades.contador, 0);
  assert.equal(s.upgrades.estoque, 2);
  assert.equal(E.frenzyState(s).status, 'pronto');
});

// ---------------- Novas conquistas ----------------
test('novas conquistas e seus bônus', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stats.vips = 20; s.stats.customers = 600; s.stats.frenzies = 20;
  s.punishments.calote = 53; s.run = 4; s.cash = 50000;
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = 5;
  const got = E.checkAchievements(s);
  for (const k of ['tapeteVermelho', 'freguesia', 'blackFriday', 'cascaGrossa', 'voltaPorCima', 'cofreCheio', 'lojaCompleta']) {
    assert.ok(got.includes(k), k);
  }
  // Casca grossa: problemas 10% mais leves (e o Contador nível 5 tira mais 10%)
  const p = E.makeProblem(s, T0, 'fiscal');
  assert.ok(Math.abs(E.problemCost(s, p).total - p.amount * 0.9 * 0.9) < 1e-9);
  // Volta por cima + Fênix somam caixa inicial
  s.achievements.fenix = true;
  assert.equal(E.restart(s, T0).cash, 1000 + 300 + 200);
});

// ---------------- Meta da loja ----------------
test('meta: faturar a meta libera vender a loja', () => {
  const E = engine();
  const s = E.newGame(T0);
  const META = CONFIG.metas.faturamentoInicial;
  assert.equal(E.goal(s), META);
  assert.equal(E.canSell(s), false);
  assert.equal(E.sellStore(s, T0), null);
  s.earnedThisRun = META;
  assert.equal(E.goalProgress(s), 1);
  assert.equal(E.canSell(s), true);
});

test('vender a loja: ganha estrela, mantém o permanente e a próxima meta é maior', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.earnedThisRun = CONFIG.metas.faturamentoInicial;
  s.upgrades.estoque = 4;
  s.punishments.boleto = 2;
  s.achievements.fenix = true;
  s.settings.som = false;
  const n = E.sellStore(s, T0 + HORA);
  assert.equal(n.run, 2);
  assert.equal(n.wins, 1);
  assert.equal(n.stars, CONFIG.metas.estrelasPorVenda);
  assert.equal(n.upgrades.estoque, 0);
  assert.equal(n.earnedThisRun, 0);
  assert.equal(n.punishments.boleto, 2);
  assert.equal(n.achievements.fenix, true);
  assert.equal(n.settings.som, false);
  assert.equal(E.goal(n), E.goalForWins(1, true));
  assert.ok(E.goal(n) > Math.round(CONFIG.metas.faturamentoInicial * CONFIG.metas.crescimento), 'o ritmo novo deixa a meta maior');
  // estrela não dá bônus sozinha: só quando gasta na árvore
  assert.ok(Math.abs(E.salesPerMin(n) - 12 * E.storeSize(n)) < 1e-9); // a loja nova é um ponto maior
  assert.equal(E.starsAvailable(n), CONFIG.metas.estrelasPorVenda);
});

test('falência não dá estrela, mas mantém as que você já tem', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stars = 2; s.wins = 2; s.bankrupt = true;
  const n = E.restart(s, T0);
  assert.equal(n.stars, 2);
  assert.equal(n.wins, 2);
});

test('recomeço não compartilha objetos com a loja antiga', () => {
  const E = engine();
  const s = E.newGame(T0);
  const n = E.restart(s, T0);
  n.punishments.calote = 9;
  assert.equal(s.punishments.calote, 0);
});

test('maior compra VIP vai para as estatísticas', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.receivePurchase(s, { valor: 50, vip: true });
  E.receivePurchase(s, { valor: 30, vip: true });
  assert.equal(s.stats.biggestVip, 50);
});

test('save antigo não mostra tutorial; jogo novo mostra', () => {
  const E = engine();
  const novo = E.newGame(T0);
  assert.equal(novo.tutorialDone, false);
  const velho = { ...novo };
  delete velho.tutorialDone;
  assert.equal(E.deserialize(JSON.stringify(velho), T0).tutorialDone, true);
});

// ---------------- Dia: bônus e missões ----------------
test('bônus diário cresce com dias seguidos e zera se pular um dia', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.deepEqual(E.startDay(s, '2026-12-01'), { streak: 1, bonus: 120 });  // 10 min x R$12
  assert.equal(E.startDay(s, '2026-12-01'), null, 'mesmo dia não repete');
  assert.equal(E.startDay(s, '2026-12-02').streak, 2);
  assert.equal(s.daily.bonusPendente, 180);
  assert.equal(E.startDay(s, '2026-12-04').streak, 1, 'pulou um dia');
  // virada de mês
  E.startDay(s, '2026-12-31');
  assert.equal(E.startDay(s, '2027-01-01').streak, 2);
});

test('bônus diário: depois do 7º dia a tela vira semana nova e o presente nunca diminui', () => {
  const E = engine();
  const s = E.newGame(T0);
  const dia = (n) => `2026-12-${String(n).padStart(2, '0')}`;
  const r = [];
  for (let n = 1; n <= 31; n++) r.push(E.startDay(s, dia(n)));
  assert.equal(r[6].bonus, 1080, 'dia 7: 90 min x R$12');
  assert.equal(r[7].streak, 8);
  assert.equal(r[7].bonus, 1200, 'dia 8: 100 min x R$12');
  for (let i = 1; i < r.length; i++) assert.ok(r[i].bonus > r[i - 1].bonus, `dia ${i + 1} vale mais que o anterior`);
  assert.deepEqual(E.diaDoPresente(1), { semana: 1, dia: 1, minutos: 10 });
  assert.deepEqual(E.diaDoPresente(8), { semana: 2, dia: 1, minutos: 100 });
  assert.deepEqual(E.diaDoPresente(14), { semana: 2, dia: 7, minutos: 160 });
  assert.deepEqual(E.diaDoPresente(15), { semana: 3, dia: 1, minutos: 170 });
});

test('pegar o bônus diário põe dinheiro no caixa uma vez só', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.startDay(s, '2026-12-01');
  assert.equal(E.claimDailyBonus(s), 120);
  assert.equal(s.cash, 1120);
  assert.equal(E.claimDailyBonus(s), 0);
});

test('missões: 3 diferentes por dia, progresso e recompensa', () => {
  const E = engine(Math.random);
  const s = E.newGame(T0);
  E.startDay(s, '2026-12-01');
  E.refreshMissions(s, T0);
  const ms = s.daily.missions;
  assert.equal(ms.length, 3);
  assert.equal(new Set(ms.map((m) => m.tipo)).size, 3);
  const m = ms[0];
  assert.equal(E.claimMission(s, 0), 0, 'ainda não cumpriu');
  const stat = CONFIG.missoes.tipos[m.tipo].stat;
  s.stats[stat] = (s.stats[stat] || 0) + m.meta;
  assert.equal(E.missionProgress(s, m).pronto, true);
  const antes = s.cash;
  const r = E.claimMission(s, 0);
  assert.ok(r > 0);
  assert.equal(s.cash, antes + r);
  assert.equal(E.claimMission(s, 0), 0, 'não paga duas vezes');
});

test('missões e sequência continuam depois de vender a loja', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.startDay(s, '2026-12-01');
  E.refreshMissions(s, T0);
  s.earnedThisRun = 1e6;
  const n = E.sellStore(s, T0);
  assert.equal(n.daily.day, '2026-12-01');
  assert.equal(n.daily.missions.length, 3);
});

test('comprar evolução e negociar contam para as missões', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.buyUpgrade(s, 'estoque');
  E.minigameResult(s, 0.5);
  assert.equal(s.stats.upgradesBought, 1);
  assert.equal(s.stats.negotiations, 1);
});

// ---------------- Eventos ----------------
test('evento começa com o jogador presente e muda os clientes', () => {
  const E = engine(seq(0.01, 0.5)); // sorteia "chuva" (primeiro peso)
  const s = E.newGame(T0);
  let t = T0, ev = null;
  while (!ev && t < T0 + 10 * MIN) { t += 1000; ev = E.advance(s, t).event || null; }
  assert.equal(ev, 'chuva');
  assert.equal(t, T0 + 3 * MIN);
  assert.ok(E.eventActive(s));
  assert.equal(E.clientsPerMin(s), 3);
  E.advance(s, t + 30 * 1000);
  E.advance(s, t + 60 * 1000);
  E.advance(s, t + 91 * 1000);
  assert.equal(E.eventActive(s), null);
  assert.equal(E.clientsPerMin(s), 6);
});

test('evento não acontece fora do jogo', () => {
  const E = engine();
  const s = E.newGame(T0);
  const r = E.advance(s, T0 + 5 * HORA);
  assert.equal(r.event, undefined);
  assert.equal(s.event, null);
  assert.ok(s.nextEventAt > T0 + 5 * HORA);
});

test('promoção do fornecedor barateia as evoluções', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.event = { type: 'fornecedor', until: T0 + MIN };
  assert.equal(E.upgradeCost(s, 'estoque'), Math.round(150 * 0.75));
  s.event = { type: 'influenciador', until: T0 + MIN };
  assert.ok(Math.abs(E.vipChance(s) - 0.2) < 1e-9);
});

// ---------------- Crise com escolhas ----------------
test('crise: no máximo 3 ações entre 5 opções', () => {
  const E = engine(seq(0.9, 0.5)); // família falha (0,9 > 0,5)
  const s = E.newGame(T0);
  s.upgrades.divulgacao = 2;
  s.cash = -1e7;
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.crisisActionsLeft(s), 3);
  E.crisisAction(s, 'familia');
  E.crisisAction(s, 'cortarCustos');
  assert.equal(E.crisisActionsLeft(s), 1);
  const r = E.crisisAction(s, 'emprestimo');
  assert.equal(r.bankrupt, true);
  assert.equal(E.crisisAction(s, 'liquidacao'), null);
});

test('empréstimo: vira dívida paga com 20% das vendas, sem cortar a venda em si', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = -10;
  s.crisis = { used: {}, startedAt: T0 };
  const r = E.crisisAction(s, 'emprestimo');
  assert.equal(r.recovered, true);
  assert.ok(s.divida > 0);
  assert.ok(Math.abs(E.salesPerMin(s) - 12) < 1e-9);
  assert.ok(Math.abs(E.debtPerMin(s) - 12 * 0.2) < 1e-9);
  s.nextProblemAt = T0 + 1e12;
  E.advance(s, T0 + 10 * HORA);
  assert.equal(s.divida, 0);
});

test('cortar custos: clientes gastam 20% menos por 30 min', () => {
  const E = engine();
  const s = E.newGame(T0);
  const antes = E.spendRange(s).max;
  s.cash = -10;
  s.crisis = { used: {}, startedAt: T0 };
  E.crisisAction(s, 'cortarCustos');
  assert.ok(Math.abs(E.spendRange(s).max - antes * 0.8) < 1e-9);
});

test('vender equipamento: perde 1 nível da maior evolução e recebe metade do custo', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.crisisPreview(s, 'equipamento').disponivel, false, 'sem evoluções, sem venda');
  s.upgrades.estoque = 1; s.upgrades.divulgacao = 3;
  s.cash = -10;
  const prev = E.crisisPreview(s, 'equipamento');
  assert.equal(prev.evolucao, 'divulgacao');
  const d = CONFIG.melhorias.divulgacao;
  assert.equal(prev.min, Math.round(Math.round(d.custoBase * d.multiplicadorCusto ** 2) * 0.5));
  E.crisisAction(s, 'equipamento');
  assert.equal(s.upgrades.divulgacao, 2);
});

test('sem opções disponíveis suficientes, a falência vem antes de 3 ações', () => {
  const E = engine(seq(0.99));
  const s = E.newGame(T0);
  s.cash = -1e7;
  s.crisis = { used: { emprestimo: true, liquidacao: true }, startedAt: T0 };
  // restam cortarCustos e família; equipamento indisponível
  assert.equal(E.crisisActionsLeft(s), 1);
});

// ---------------- Minigames novos ----------------
test('cobrança: mais toques, menos prejuízo do calote', () => {
  const E = engine();
  const s = E.newGame(T0);
  const p = E.makeProblem(s, T0, 'calote');
  s.problems.push(p);
  const r = E.cobrancaResult(s, 16); // metade de 32 toques
  assert.ok(Math.abs(r.discount - 0.325) < 1e-9);
  const c = E.resolveProblem(s, p.id, r.discount);
  assert.ok(Math.abs(c.total - p.amount * 0.675) < 1e-9);
  assert.ok(Math.abs(E.cobrancaResult(s, 99).discount - 0.65) < 1e-9);
});

test('papelada: cada acerto reduz a multa', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.ok(Math.abs(E.papeladaResult(s, 2).discount - 0.5) < 1e-9);
  const r = E.papeladaResult(s, 3);
  assert.equal(r.perfect, true);
  assert.ok(Math.abs(r.discount - 0.75) < 1e-9);
  assert.equal(s.stats.negotiations, 2);
});

test('minigames: Lábia e Negociador ajudam, mas com teto', () => {
  const E = engine();
  const s = E.newGame(T0, { skills: { labia: 3 }, achievements: { negociador: true } }); // +15% e +10%
  const papel = (n) => E.papeladaResult(s, n).discount;
  [0.25, 0.5, 0.75, 0.85].forEach((v, n) => assert.ok(Math.abs(papel(n) - v) < 1e-9, `papelada ${n}`));
  // boleto: 100% só na parada perfeita; fora dela, no máximo 90%
  assert.equal(E.minigameResult(s, 0.02).discount, 1);
  assert.ok(Math.abs(E.minigameResult(s, 0.1).discount - 0.9) < 1e-9);
  const meio = E.minigameResult(s, 0.5).discount;
  assert.ok(meio > 0.6 && meio < 0.65, String(meio));
  // caloteiro continua com teto de 75%
  assert.ok(Math.abs(E.cobrancaResult(s, 100).discount - 0.75) < 1e-9);
});

test('estoque: caixas viram dinheiro e encerram o evento de entrega', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(E.estoqueResult(s, 5), 0, 'sem entrega, sem prêmio');
  s.event = { type: 'entrega', until: T0 + MIN };
  const v = E.estoqueResult(s, 5);
  assert.equal(v, Math.round(12 * 1.5 * 5));
  assert.equal(s.cash, 1000 + v);
  assert.equal(s.event, null);
});

// ---------------- Funcionários ----------------
test('contratar funcionário: custa, melhora e o salário entra nas despesas', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 5000;
  assert.ok(E.hire(s, 'caixa'));
  assert.equal(s.cash, 4200);
  assert.equal(E.hire(s, 'caixa'), false, 'só uma vez');
  assert.ok(Math.abs(E.clientsPerMin(s) - 6 * 1.25) < 1e-9);
  assert.equal(E.expensesPerMin(s), 8);
  E.hire(s, 'vendedor'); E.hire(s, 'estoquista');
  assert.equal(E.staffCount(s), 3);
  assert.ok(Math.abs(E.salesPerMin(s) - 12 * 1.3) < 1e-9);
  assert.ok(Math.abs(E.spendRange(s).max - 4 * 1.25) < 1e-9);
  assert.equal(E.expensesPerMin(s), 6 + 2 + 2.5 + 3);
});

test('dispensar funcionário corta o salário; loja nova começa sem equipe', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 5000;
  E.hire(s, 'estoquista');
  assert.ok(E.dismiss(s, 'estoquista'));
  assert.equal(E.expensesPerMin(s), 6);
  E.hire(s, 'caixa');
  assert.equal(E.staffCount(E.restart(s, T0)), 0);
});

test('sem dinheiro ou na crise não dá para contratar', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(E.hire(s, 'estoquista'), false);
  s.cash = 9999; s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.hire(s, 'caixa'), false);
});

// ---------------- Ramos ----------------
test('ramos são liberados vendendo lojas', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(E.ramoLiberado(s, 'loja'), true);
  assert.equal(E.ramoLiberado(s, 'padaria'), false);
  assert.equal(E.ramoLiberado(s, 'padaria', 1), true, 'liberado pela venda que está acontecendo');
  s.earnedThisRun = 1e6;
  const n = E.sellStore(s, T0, 'padaria');
  assert.equal(n.ramo, 'padaria');
  const x = E.restart(n, T0, 'oficina');
  assert.equal(x.ramo, 'padaria', 'oficina ainda trancada: mantém o ramo');
});

test('padaria: mais clientes, compras mais baratas', () => {
  const E = engine();
  const s = E.newGame(T0, { ramo: 'padaria' });
  assert.ok(Math.abs(E.clientsPerMin(s) - 6 * 1.7) < 1e-9);
  assert.ok(Math.abs(E.spendRange(s).max - 4 * 0.65) < 1e-9);
  assert.ok(Math.abs(E.salesPerMin(s) - 12 * 1.05) < 1e-9);
});

test('save antigo vira Lojinha sem funcionários', () => {
  const E = engine();
  const v = E.newGame(T0);
  delete v.ramo; delete v.staff;
  const s = E.deserialize(JSON.stringify(v), T0);
  assert.equal(s.ramo, 'loja');
  assert.deepEqual(s.staff, {});
});

// ---------------- Contagem para o teste com amigos ----------------
test('conta dias jogados (diferentes), vezes que abriu e tempo aberto', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.startDay(s, '2026-12-01');
  E.startDay(s, '2026-12-01');
  E.startDay(s, '2026-12-03');
  assert.equal(s.stats.daysPlayed, 2);
  assert.equal(s.stats.firstDay, '2026-12-01');
  E.registerSession(s); E.registerSession(s);
  assert.equal(s.stats.sessions, 2);
  E.advance(s, T0 + 30 * 1000);       // presente
  E.advance(s, T0 + 2 * HORA);        // fora: não conta
  assert.equal(s.stats.playMs, 30 * 1000);
});

test('a contagem continua depois de vender a loja ou quebrar', () => {
  const E = engine();
  const s = E.newGame(T0);
  E.startDay(s, '2026-12-01');
  E.registerSession(s);
  const n = E.restart(s, T0);
  assert.equal(n.stats.daysPlayed, 1);
  assert.equal(n.stats.sessions, 1);
});

// ---------------- Nome da loja ----------------
test('nome da loja: limpa, limita o tamanho e continua nas próximas lojas', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(s.nomeLoja, '');
  assert.equal(E.setStoreName(s, '   '), false);
  assert.equal(E.setStoreName(s, '  Mercadinho   <b>da</b> Vó  '), true);
  assert.equal(s.nomeLoja, 'Mercadinho bda/b Vó');
  E.setStoreName(s, 'x'.repeat(60));
  assert.equal(s.nomeLoja.length, CONFIG.nomeLoja.maximoLetras);
  E.setStoreName(s, 'Cantinho');
  s.earnedThisRun = E.goal(s);
  assert.equal(E.sellStore(s, T0).nomeLoja, 'Cantinho');
  s.bankrupt = true;
  assert.equal(E.restart(s, T0).nomeLoja, 'Cantinho');
});

// ---------------- Árvore de talentos ----------------
test('talentos: custam estrelas, pedem o anterior e respeitam o máximo', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(E.buySkill(s, 'vitrine'), false); // sem estrelas
  s.stars = 4;
  assert.equal(E.buySkill(s, 'simpatia'), false); // pede vitrine 1
  assert.equal(E.buySkill(s, 'vitrine'), true);
  assert.equal(E.buySkill(s, 'simpatia'), true);
  assert.equal(E.starsAvailable(s), 2);
  assert.equal(E.buySkill(s, 'fama'), false); // pede simpatia 2
  const vit = CONFIG.talentos.vendas.itens.vitrine;
  assert.ok(Math.abs(E.salesPerMin(s) - 12 * (1 + vit.bonusVendas)) < 1e-9);
  s.stars = 100;
  for (let i = 0; i < 10; i++) E.buySkill(s, 'vitrine');
  assert.equal(E.skillLevel(s, 'vitrine'), vit.max);
});

test('talentos: refazer devolve as estrelas; continuam na próxima loja', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stars = 3;
  E.buySkill(s, 'capital'); E.buySkill(s, 'capital'); E.buySkill(s, 'turbo');
  assert.equal(E.starsAvailable(s), 0);
  s.earnedThisRun = E.goal(s);
  const n = E.sellStore(s, T0);
  assert.equal(n.skills.capital, 2);
  assert.equal(n.cash, CONFIG.caixaInicial + 2 * CONFIG.talentos.gestao.itens.capital.caixaExtra);
  // refazer devolve o turbo; talentos de começo de loja (capital) ficam
  assert.equal(E.resetSkills(n), 1);
  assert.equal(n.skills.capital, 2);
  assert.equal(E.skillLevel(n, 'turbo'), 0);
  assert.equal(E.starsAvailable(n), 1 + CONFIG.metas.estrelasPorVenda);
});

test('talentos: começo forte, plano B, jogo de cintura e frenesi', () => {
  const E = engine();
  const s = E.newGame(T0, { stars: 30, skills: { capital: 2, economia: 2, estoqueCheio: 2, turbo: 1, folego: 1, labia: 1, planoB: 1, jogoDeCintura: 1 } });
  assert.equal(s.upgrades.estoque, 2);
  s.cash = -10; E.advance(s, T0 + 1000);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.crisisActionsLeft(s), CONFIG.crise.maximoAcoes + 1);
  s.crisis = null; s.cash = 1000;
  assert.equal(E.frenzyState(s).status, 'pronto');
  E.activateFrenzy(s);
  assert.equal(E.frenzyState(s).totalMs, (CONFIG.frenesi.duracaoSeg + 5) * 1000);
});

test('save antigo com estrelas: ganha as estrelas no valor novo e árvore vazia', () => {
  const E = engine();
  const s = E.newGame(T0);
  const o = JSON.parse(E.serialize(s));
  delete o.skills; delete o.nomeLoja; delete o.order; delete o.nextOrderAt;
  o.stars = 2;
  const n = E.deserialize(JSON.stringify(o), T0);
  // cada estrela antiga (+20% de vendas e gasto) vira estrelas suficientes para não perder força
  assert.equal(n.stars, 2 * CONFIG.metas.estrelasPorEstrelaAntiga);
  assert.ok(CONFIG.metas.estrelasPorEstrelaAntiga >= 4);
  assert.deepEqual(n.skills, {});
  assert.equal(n.nomeLoja, '');
  assert.equal(n.order, null);
  assert.ok(n.nextOrderAt > T0);
  // e salvar de novo não dobra outra vez
  assert.equal(E.deserialize(E.serialize(n), T0).stars, n.stars);
});

// ---------------- Encomendas ----------------
function comEncomenda(E) {
  const s = E.newGame(T0);
  s.nextProblemAt = T0 + 999 * HORA; s.nextEventAt = T0 + 999 * HORA;
  let t = T0;
  while (!s.order) { t += 1000; E.advance(s, t); }
  return { s, t };
}

test('encomenda aparece com o jogo aberto e pode ser recusada', () => {
  const E = engine();
  const { s, t } = comEncomenda(E);
  assert.equal(t, T0 + CONFIG.novato.primeiraEncomendaEm * MIN);
  assert.equal(s.order.status, 'oferta');
  assert.ok(s.order.meta >= CONFIG.encomendas.metaMinima);
  assert.equal(E.declineOrder(s), true);
  assert.equal(s.order, null);
  assert.ok(s.nextOrderAt >= t + CONFIG.encomendas.intervaloMinimo * MIN);
});

test('encomenda aceita: VIP vale mais e paga ao completar', () => {
  const E = engine();
  const { s } = comEncomenda(E);
  assert.equal(E.acceptOrder(s), true);
  const o = s.order, antes = s.cash;
  E.receivePurchase(s, { valor: 10, vip: true });
  assert.equal(o.feitos, CONFIG.encomendas.vipVale);
  while (o.status === 'ativa') E.receivePurchase(s, { valor: 1, vip: false });
  assert.equal(o.status, 'concluida');
  assert.equal(s.stats.orders, 1);
  assert.ok(Math.abs(s.cash - (antes + 10 + (o.meta - 3) + o.recompensa)) < 1e-9);
  E.clearOrder(s);
  assert.equal(s.order, null);
});

test('encomenda: oferta expira, prazo estoura e sair do jogo cancela', () => {
  const E = engine();
  let { s, t } = comEncomenda(E);
  let r;
  for (let i = 0; i < CONFIG.encomendas.ofertaSeg; i++) { t += 1000; r = E.advance(s, t); }
  assert.equal(r.order, 'expirada');
  assert.equal(E.acceptOrder(s), false);
  ({ s, t } = comEncomenda(engine()));
  E.acceptOrder(s);
  for (let i = 0; i < CONFIG.encomendas.prazoSeg; i++) { t += 1000; r = E.advance(s, t); }
  assert.equal(r.order, 'falhou');
  assert.equal(s.stats.orders || 0, 0);
  ({ s, t } = comEncomenda(engine()));
  E.advance(s, t + HORA);
  assert.equal(s.order, null);
});

test('conquista Sempre no prazo: encomendas pagam mais', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stats.orders = CONFIG.conquistas.sempreNoPrazo.meta;
  assert.ok(E.checkAchievements(s).includes('sempreNoPrazo'));
  const o = E.makeOrder(s, T0);
  const s2 = E.newGame(T0);
  assert.equal(o.recompensa, Math.round(E.makeOrder(s2, T0).recompensa * 1.25));
});

test('talento de começo comprado no meio da loja vale na hora, uma vez só', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stars = 10;
  const extra = CONFIG.talentos.gestao.itens.capital.caixaExtra;
  E.buySkill(s, 'capital');
  assert.equal(s.cash, CONFIG.caixaInicial + extra);
  // refazer não devolve talentos de começo: não dá para pegar o bônus e trocar as estrelas
  E.buySkill(s, 'turbo');
  const antes = E.starsAvailable(s);
  assert.equal(E.resetSkills(s), CONFIG.talentos.habilidade.itens.turbo.custo);
  assert.equal(E.skillLevel(s, 'capital'), 1);
  assert.equal(E.starsAvailable(s), antes + CONFIG.talentos.habilidade.itens.turbo.custo);
  assert.equal(s.cash, CONFIG.caixaInicial + extra);
  E.buySkill(s, 'capital');
  assert.equal(s.cash, CONFIG.caixaInicial + 2 * extra);
  E.buySkill(s, 'estoqueCheio');
  assert.equal(s.upgrades.estoque, 1);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.buySkill(s, 'vitrine'), false);
});

test('refazer só com talentos de começo não devolve nada', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stars = 5;
  E.buySkill(s, 'capital'); E.buySkill(s, 'capital'); E.buySkill(s, 'estoqueCheio');
  assert.equal(E.resetSkills(s), 0);
  assert.equal(E.starsAvailable(s), 1);
  assert.equal(E.skillLevel(s, 'estoqueCheio'), 1);
});

// ---------- Ramos novos: Pizzaria e Farmácia ----------
const naHora = (h, m = 0) => new Date(2026, 0, 5, h, m).getTime();
function lojaDoRamo(E, ramo, t) {
  const s = E.newGame(t);
  s.ramo = ramo;
  s.lastTick = t;
  return s;
}

test('pizzaria: clientes seguem a hora do dia', () => {
  const E = engine();
  const cpm = (h) => E.clientsPerMin(lojaDoRamo(E, 'pizzaria', naHora(h)));
  const tarde = cpm(14);
  assert.ok(Math.abs(cpm(3) - tarde * 0.4) < 1e-9);
  assert.ok(Math.abs(cpm(8) - tarde * 0.6) < 1e-9);
  assert.ok(Math.abs(cpm(20) - tarde * 1.8) < 1e-9);
  assert.equal(E.isPeakHour(lojaDoRamo(E, 'pizzaria', naHora(20))), true);
  assert.equal(E.isPeakHour(lojaDoRamo(E, 'pizzaria', naHora(14))), false);
  // o pico atravessa a meia-noite: 17h às 3h
  assert.ok(Math.abs(cpm(1) - tarde * 1.8) < 1e-9);
  assert.equal(E.isPeakHour(lojaDoRamo(E, 'pizzaria', naHora(0))), true);
  assert.equal(E.ramoHourBand(lojaDoRamo(E, 'pizzaria', naHora(22))).ate, 3);
});

test('pizzaria: pico começa às 17h e acaba às 3h', () => {
  const E = engine();
  assert.equal(E.ramoHourFactor(lojaDoRamo(E, 'pizzaria', naHora(16, 59))), 1);
  assert.equal(E.ramoHourFactor(lojaDoRamo(E, 'pizzaria', naHora(17, 0))), 1.8);
  assert.equal(E.ramoHourFactor(lojaDoRamo(E, 'pizzaria', naHora(2, 59))), 1.8);
  assert.equal(E.ramoHourFactor(lojaDoRamo(E, 'pizzaria', naHora(3, 0))), 0.4);
});

test('pizzaria: encomenda de madrugada acompanha o movimento', () => {
  const E = engine();
  const madrugada = E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(3)), naHora(3)).meta;
  const tarde = E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(14)), naHora(14)).meta;
  assert.ok(madrugada <= Math.max(CONFIG.encomendas.metaMinima, Math.round(tarde * 0.4) + 1));
  assert.equal(E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(3)), naHora(3)).itens, 'pizzas');
});

test('ramos sem pico: a hora não muda nada', () => {
  const E = engine();
  assert.equal(E.ramoHourFactor(lojaDoRamo(E, 'loja', naHora(3))), 1);
  assert.equal(E.isPeakHour(lojaDoRamo(E, 'loja', naHora(20))), false);
  assert.equal(E.clientsPerMin(lojaDoRamo(E, 'loja', naHora(3))), E.clientsPerMin(lojaDoRamo(E, 'loja', naHora(20))));
});

test('farmácia: problemas 40% mais raros', () => {
  const E = engine();
  const loja = E.problemInterval(lojaDoRamo(E, 'loja', T0));
  assert.ok(Math.abs(E.problemInterval(lojaDoRamo(E, 'farmacia', T0)) - loja * 1.4) < 1e-6);
  assert.equal(E.makeOrder(lojaDoRamo(E, 'farmacia', T0), T0).itens, 'receitas');
});

test('farmácia: frenesi rende menos, mas nunca menos que sem frenesi', () => {
  const E = engine();
  const s = lojaDoRamo(E, 'farmacia', T0);
  const semC = E.clientsPerMin(s), semG = E.spendRange(s).min;
  s.frenzy = { until: T0 + 30000 };
  const F = CONFIG.frenesi;
  assert.ok(Math.abs(E.clientsPerMin(s) - semC * (1 + (F.multiplicadorClientes - 1) * 0.7)) < 1e-9);
  assert.ok(Math.abs(E.spendRange(s).min - semG * (1 + (F.multiplicadorGasto - 1) * 0.7)) < 1e-9);
  assert.ok(E.clientsPerMin(s) > semC && E.spendRange(s).min > semG);
});

test('pizzaria libera com 4 lojas vendidas e farmácia com 5', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.wins = 3;
  assert.equal(E.ramoLiberado(s, 'pizzaria'), false);
  s.wins = 4;
  assert.equal(E.ramoLiberado(s, 'pizzaria'), true);
  assert.equal(E.ramoLiberado(s, 'farmacia'), false);
  s.wins = 5;
  assert.equal(E.ramoLiberado(s, 'farmacia'), true);
});

test('pizzaria: encomenda perto do fim do pico usa o movimento mais fraco do prazo', () => {
  const E = engine();
  const tarde = E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(14)), naHora(14)).meta;
  const virada = E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(2, 58)), naHora(2, 58)).meta;
  assert.ok(virada <= Math.max(CONFIG.encomendas.metaMinima, Math.round(tarde * 0.4) + 1));
  const noite = E.makeOrder(lojaDoRamo(E, 'pizzaria', naHora(20)), naHora(20)).meta;
  assert.ok(noite > tarde);
});

test('farmácia: problemas 40% mais raros também com Atendimento alto', () => {
  const E = engine();
  const loja = lojaDoRamo(E, 'loja', T0), farm = lojaDoRamo(E, 'farmacia', T0);
  loja.upgrades.atendimento = farm.upgrades.atendimento = 5;
  assert.ok(Math.abs(E.problemInterval(farm) - E.problemInterval(loja) * 1.4) < 1e-6);
});

test('frenesi: multiplicador de clientes mostrado segue o ramo', () => {
  const E = engine();
  assert.equal(E.frenzyClientsMultiplier(lojaDoRamo(E, 'loja', T0)), CONFIG.frenesi.multiplicadorClientes);
  assert.ok(Math.abs(E.frenzyClientsMultiplier(lojaDoRamo(E, 'farmacia', T0)) - (1 + (CONFIG.frenesi.multiplicadorClientes - 1) * 0.7)) < 1e-9);
});

// ---------- Prateleira (Loja viva) ----------
const P = CONFIG.prateleira;
function avancarPresente(E, s, seg) { for (let i = 0; i < seg; i++) E.advance(s, s.lastTick + 1000); }

test('prateleira: começa cheia e cresce com o Estoque', () => {
  const E = engine();
  const s = E.newGame(T0);
  assert.equal(s.prateleira, P.capacidade);
  assert.equal(E.shelfCapacity(s), P.capacidade);
  s.cash = 1e9;
  for (let i = 0; i < 3; i++) E.buyUpgrade(s, 'estoque');
  assert.equal(E.shelfCapacity(s), P.capacidade + 3 * P.porNivelEstoque);
  assert.equal(s.prateleira, P.capacidade);
});

test('prateleira: pegar tira 1; baixa às vezes desiste; vazia nunca vende', () => {
  let r = 0.5;
  const E = createEngine(CONFIG, () => r);
  const s = E.newGame(T0);
  s.prateleira = 5;
  assert.equal(E.shelfTake(s), 'pegou');
  assert.equal(s.prateleira, 4);
  s.prateleira = 3; r = 0.1;
  assert.equal(E.shelfTake(s), 'desistiu');
  assert.equal(s.prateleira, 3);
  r = 0.9;
  assert.equal(E.shelfTake(s), 'pegou');
  assert.equal(s.prateleira, 2);
  s.prateleira = 0;
  assert.equal(E.shelfTake(s), 'vazia');
  assert.equal(s.prateleira, 0);
});

test('prateleira: estoquista repõe a partir da metade', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.staff.estoquista = true; s.cash = 1e6; s.nextProblemAt = T0 + 1e9;
  s.prateleira = 6;
  avancarPresente(E, s, 3);
  assert.equal(s.prateleira, 6);
  s.prateleira = 5;
  assert.equal(E.shelfRefiller(s), null);
  avancarPresente(E, s, 1);
  assert.equal(E.shelfRefiller(s), 'estoquista');
  avancarPresente(E, s, 6);
  assert.equal(s.prateleira, P.capacidade);
  assert.equal(E.shelfRefiller(s), null);
});

test('prateleira: sem estoquista o dono repõe quando está quase vazia, mais devagar', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 1e6; s.nextProblemAt = T0 + 1e9;
  s.prateleira = P.donoApartirDe + 1;
  avancarPresente(E, s, 10);
  assert.equal(s.prateleira, P.donoApartirDe + 1);
  s.prateleira = P.donoApartirDe;
  avancarPresente(E, s, 1 + Math.ceil(3 * P.donoSegPorItem));
  assert.ok(s.prateleira >= P.donoApartirDe + 3 && s.prateleira < P.capacidade);
  assert.ok(P.donoSegPorItem > P.estoquistaSegPorItem);
  assert.equal(E.shelfRefiller(s), 'dono');
  avancarPresente(E, s, Math.ceil(P.capacidade * P.donoSegPorItem));
  assert.equal(s.prateleira, P.capacidade);
});

test('prateleira: toque põe 1 e nunca passa da capacidade', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.prateleira = P.capacidade - 1;
  assert.equal(E.shelfRestock(s), 1);
  assert.equal(E.shelfRestock(s), 0);
  assert.equal(s.prateleira, P.capacidade);
});

test('prateleira: fora do jogo volta cheia', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.prateleira = 2;
  E.advance(s, T0 + 2 * HORA);
  assert.equal(s.prateleira, E.shelfCapacity(s));
});

test('prateleira: save antigo começa cheia', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.upgrades.estoque = 2;
  const o = JSON.parse(E.serialize(s));
  delete o.prateleira; delete o.prateleiraRepondo; delete o.prateleiraAcc;
  const n = E.deserialize(JSON.stringify(o), T0);
  assert.equal(n.prateleira, E.shelfCapacity(n));
});

// sorteio previsível para os testes do dado
function sorteio(seed = 7) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('nome da loja: o dado sorteia nomes do ramo, curtos e variados', () => {
  const E = engine(sorteio());
  for (const ramo of Object.keys(CONFIG.ramos)) {
    const R = CONFIG.nomes.porRamo[ramo];
    assert.ok(R, 'falta lista de nomes para ' + ramo);
    const vistos = new Set();
    for (let i = 0; i < 400; i++) {
      const n = E.storeNameIdea(ramo);
      assert.ok(n.length > 0 && n.length <= CONFIG.nomeLoja.maximoLetras, n);
      assert.equal(E.cleanStoreName(n), n);
      assert.ok(R.especiais.includes(n) || R.tipos.some((t) => n.startsWith(t + ' ')), `${n} não é de ${ramo}`);
      const p = n.split(' '); assert.ok(new Set(p).size === p.length, 'palavra repetida: ' + n);
      vistos.add(n);
    }
    assert.ok(vistos.size >= 40, `${ramo}: só ${vistos.size} nomes diferentes`);
  }
});

test('nome da loja: o dado não repete o nome que já está escrito', () => {
  const E = engine(sorteio(3));
  for (let i = 0; i < 200; i++) {
    const a = E.storeNameIdea('salao');
    assert.notEqual(E.storeNameIdea('salao', a), a);
  }
  assert.ok(E.storeNameIdea('ramo-que-nao-existe').length > 0); // ramo novo sem lista usa a da lojinha
});

test('conquistas antigas pedem metas da 1ª semana (rebalanceamento)', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.stats.vips = 5; s.stats.customers = 200; s.stats.frenzies = 10; s.stats.problemsResolved = 10;
  s.earnedThisRun = 10000; s.run = 3;
  const got = E.checkAchievements(s);
  for (const k of ['tapeteVermelho', 'freguesia', 'blackFriday', 'bombeiro', 'faturamento', 'voltaPorCima']) {
    assert.ok(!got.includes(k), k);
  }
  // quem já tinha a conquista continua com ela
  s.achievements.freguesia = true;
  E.checkAchievements(s);
  assert.equal(s.achievements.freguesia, true);
});

test('resistência cresce cada vez mais devagar até 50%', () => {
  const E = engine();
  const s = E.newGame(T0);
  const r = (n) => { s.punishments.boleto = n; return E.resistance(s, 'boleto'); };
  assert.equal(r(0), 0);
  assert.ok(r(1) > 0.014 && r(1) < 0.016);
  assert.ok(r(30) > 0.29 && r(30) < 0.31);
  assert.ok(r(53) > 0.39 && r(53) < 0.41); // perto de 40%
  assert.ok(r(1000) <= 0.5 && r(1000) > 0.499);
  for (let n = 1; n < 120; n++) assert.ok(r(n) > r(n - 1) || r(n) === 0.5, `n=${n}`);
  // Casca grossa pede 40%
  s.punishments.boleto = 40; assert.ok(!E.checkAchievements(s).includes('cascaGrossa'));
  s.punishments.boleto = 60; assert.ok(E.checkAchievements(s).includes('cascaGrossa'));
});

test('quem jogava antes da curva nova não perde resistência', () => {
  const E = engine();
  const velho = E.newGame(T0);
  delete velho.resistenciaPiso; // save de antes de 17/12
  velho.punishments = { boleto: 20, calote: 3, fiscal: 0 };
  const s = E.deserialize(E.serialize(velho), T0);
  assert.equal(E.resistance(s, 'boleto'), 0.5);            // regra antiga: 20 × 10%, teto 50%
  assert.ok(Math.abs(E.resistance(s, 'calote') - 0.3) < 1e-9); // 3 × 10%
  assert.equal(E.resistance(s, 'fiscal'), 0);
  // o piso passa para a próxima loja e não é recalculado no próximo load
  const n = E.restart(s, T0 + HORA);
  n.punishments.calote = 0;
  const n2 = E.deserialize(E.serialize(n), T0 + HORA);
  assert.ok(Math.abs(E.resistance(n2, 'calote') - 0.3) < 1e-9);
  // acima do piso, volta a subir pela curva
  n2.punishments.calote = 100;
  assert.ok(E.resistance(n2, 'calote') > 0.47);
  // jogador novo: sem piso, mesmo depois de salvar e carregar
  const novo = E.newGame(T0); novo.punishments.boleto = 5;
  const novo2 = E.deserialize(E.serialize(novo), T0);
  assert.ok(E.resistance(novo2, 'boleto') < 0.08);
});
