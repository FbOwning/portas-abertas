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
test('resistência cresce 10% por punição, até 50%', () => {
  const E = engine();
  const s = E.newGame(T0);
  s.cash = 1e9;
  const danos = [];
  for (let i = 0; i < 7; i++) {
    const p = E.makeProblem(s, T0, 'fiscal');
    s.problems.push(p);
    danos.push(E.resolveProblem(s, p.id).total / p.amount);
  }
  const esperado = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.5];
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
  const E = engine(meio); // 0,5 < 0,6 → empréstimo aprovado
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
  const E = engine(seq(0.9, 0.5)); // banco nega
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
  assert.deepEqual(n.upgrades, { estoque: 0, divulgacao: 0, atendimento: 0 });
  assert.equal(n.problems.length, 0);
  assert.equal(n.bankrupt, false);
  assert.deepEqual(n.punishments, { boleto: 3, calote: 1, fiscal: 0 });
  assert.deepEqual(n.achievements, { fenix: true, faturamento: true });
  assert.equal(n.stats.bankruptcies, 1);
  assert.equal(E.resistance(n, 'boleto'), 0.30000000000000004);
  // bônus de vendas da conquista vale na nova empresa
  assert.ok(Math.abs(E.salesPerMin(n) - 12 * 1.05) < 1e-9);
});

// ---------------- Melhorias e conquistas ----------------
test('melhoria custa mais a cada nível e aumenta as vendas', () => {
  const E = engine();
  const s = E.newGame(T0);
  const v0 = E.salesPerMin(s);
  assert.equal(E.upgradeCost(s, 'estoque'), 150);
  assert.ok(E.buyUpgrade(s, 'estoque'));
  assert.equal(s.cash, 850);
  assert.equal(E.upgradeCost(s, 'estoque'), 240);
  assert.ok(Math.abs(E.salesPerMin(s) - v0 * 1.2) < 1e-9);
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
