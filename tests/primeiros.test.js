// Primeiros minutos (7.8): docs/superpowers/specs/2027-01-02-primeiros-minutos-design.md
const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const T0 = Date.UTC(2027, 0, 2, 15), MIN = 60000;
const eng = () => createEngine(C, () => 0.5);
const P = C.primeirosPassos;

test('jogo novo: começa na 1ª meta; problema aos 4 min e encomenda aos 7', () => {
  const s = eng().newGame(T0);
  assert.equal(s.primeiros, 0);
  assert.equal(s.nextProblemAt, T0 + 4 * MIN);
  assert.equal(s.nextOrderAt, T0 + 7 * MIN);
});
test('loja seguinte e recomeço da falência: sem metas e no ritmo de sempre', () => {
  const E = eng();
  const s = E.newGame(T0, { run: 2, wins: 1 });
  assert.equal(s.primeiros, null);
  assert.equal(s.nextProblemAt, T0 + C.problemas.primeiroProblemaEm * MIN);
  assert.equal(s.nextOrderAt, T0 + C.encomendas.primeiraEm * MIN);
  const f = E.newGame(T0); f.bankrupt = true;
  assert.equal(E.restart(f, T0 + MIN).primeiros, null);
});
test('save de quem já jogava não ganha as metas; valor estranho é limpo', () => {
  const E = eng(), o = JSON.parse(E.serialize(E.newGame(T0)));
  delete o.primeiros;
  assert.equal(E.deserialize(JSON.stringify(o), T0).primeiros, null);
  for (const [v, r] of [[3, 3], ['x', null], [-1, null], [99, null], [null, null], [2.5, null]]) {
    assert.equal(E.deserialize(JSON.stringify({ ...o, primeiros: v }), T0).primeiros, r, String(v));
  }
});
test('metas em ordem, cada uma paga uma vez, sem contar para a meta da loja', () => {
  const E = eng(), s = E.newGame(T0);
  assert.equal(E.avancarPrimeiros(s), null);
  s.stats.frenzies = 1; // feito antes da hora: recebe quando a vez chegar
  const faturado = s.earnedThisRun, total = s.stats.totalEarned;
  const fazer = { melhorias: (n) => { s.upgrades.estoque = n; }, customers: (n) => { s.stats.customers = n; }, frenzies: () => {}, problemsResolved: (n) => { s.stats.problemsResolved = n; } };
  let soma = 0;
  P.forEach((m, i) => {
    fazer[m.stat](m.meta);
    const antes = s.cash, r = E.avancarPrimeiros(s);
    assert.equal(r.premio, m.premio, m.texto);
    assert.equal(s.cash, antes + m.premio); soma += m.premio;
    assert.equal(r.fim, i === P.length - 1);
    if (!r.fim && P[i + 1].stat !== 'frenzies') assert.equal(E.avancarPrimeiros(s), null);
  });
  assert.equal(soma, 1950);
  assert.equal(s.primeiros, null);
  assert.equal(E.avancarPrimeiros(s), null);
  assert.equal(s.earnedThisRun, faturado); assert.equal(s.stats.totalEarned, total);
});
test('na crise o prêmio espera', () => {
  const E = eng(), s = E.newGame(T0);
  s.upgrades.estoque = 1; s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.avancarPrimeiros(s), null);
  s.crisis = null;
  assert.ok(E.avancarPrimeiros(s));
});
test('o 1º problema de quem está começando cabe no bolso; o 2º e os das outras lojas, não mudam', () => {
  for (const r of [0, 0.3, 0.6, 0.95]) for (const cash of [30, 200, 400]) {
    const E = createEngine(C, () => r), s = E.newGame(T0);
    s.cash = cash; s.upgrades.estoque = 3; s.nextEventAt = T0 + 1e9; s.nextProblemAt = T0 + 1000;
    E.advance(s, T0 + 1000);
    assert.equal(s.problems.length, 1);
    const custo = E.problemCost(s, s.problems[0]).total;
    assert.ok(custo <= Math.max(40, s.cash * 0.3) + 1.5, `${s.problems[0].type}: ${custo} de ${s.cash}`);
    s.nextProblemAt = T0 + 2000; E.advance(s, T0 + 2000);
    assert.ok(s.problems[1].amount > 150);
  }
  const E = eng(), s = E.newGame(T0, { run: 2, wins: 1 });
  s.cash = 50; s.nextProblemAt = T0 + 1000; E.advance(s, T0 + 1000);
  assert.ok(s.problems[0].amount > 150);
});
