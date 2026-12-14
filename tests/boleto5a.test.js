// Atualização 5a — boleto com juros crescentes e protesto. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000, H = 60 * MIN;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
const BO = CONFIG.boleto, K = CONFIG.credito;
const quase = (a, b) => Math.abs(a - b) < 1e-6;

function comBoleto(E, s) {
  s.cash = 1e9; s.nextProblemAt = T0 + 1e12;
  const p = E.makeProblem(s, s.lastTick, 'boleto');
  s.problems.push(p);
  return p;
}

test('boleto: os juros sobem com o tempo, com o jogo aberto', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  assert.equal(p.jurosDesde, T0);
  const c0 = E.problemCost(s, p).total;
  let t = T0;
  for (let i = 0; i < 60; i++) { t += MIN; E.advance(s, t); } // 1 h aberto
  const c1 = E.problemCost(s, p).total;
  assert.ok(c1 > c0);
  assert.ok(quase(E.jurosAtuais(s, p), p.juros * (1 + BO.taxaPorHora)));
});

test('boleto: com o jogo fechado os juros também sobem e o protesto acontece uma vez', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  const r = E.advance(s, T0 + (BO.protestoHoras + 1) * H);
  const q = s.problems.find((x) => x.id === p.id);
  assert.equal(q.protestado, true);
  assert.equal(r.protestos, 1);
  assert.equal(s.score, K.inicial - K.perdas.protesto);
  assert.ok(quase(q.multa, p.amount * BO.multaProtesto));
  const r2 = E.advance(s, T0 + (BO.protestoHoras + 5) * H);
  assert.ok(!r2.protestos);
  assert.equal(s.score, K.inicial - K.perdas.protesto, 'não protesta de novo');
  // o custo inclui a multa
  const semMulta = { ...q, multa: 0 };
  assert.ok(E.problemCost(s, q).total > E.problemCost(s, semMulta).total);
});

test('boleto: os juros param de crescer no teto', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  s.lastTick = T0 + (BO.jurosMaxHoras + 50) * H;
  assert.ok(quase(E.jurosAtuais(s, p), p.juros * (1 + BO.taxaPorHora * BO.jurosMaxHoras)));
});

test('boleto: save antigo começa a contar na abertura, sem protesto retroativo', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  const o = JSON.parse(E.serialize(s));
  delete o.problems[0].jurosDesde;
  const AGORA = T0 + 30 * H;
  const n = E.deserialize(JSON.stringify(o), AGORA);
  const q = n.problems.find((x) => x.id === p.id);
  assert.equal(q.jurosDesde, AGORA);
  assert.ok(!q.protestado);
  E.advance(n, AGORA + 10 * 1000);
  assert.ok(!n.problems.find((x) => x.id === p.id).protestado);
});

test('boleto: vira protesto também durante a crise', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  s.crisis = { used: {}, startedAt: T0 };
  E.advance(s, T0 + (BO.protestoHoras + 1) * H);
  assert.equal(s.problems.find((x) => x.id === p.id).protestado, true);
});

test('boleto: banco nega com protesto e volta a oferecer depois de pagar', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comBoleto(E, s);
  E.advance(s, T0 + (BO.protestoHoras + 1) * H);
  s.score = 800; // nome limpo, mas protestado
  assert.equal(E.bankOffer(s).disponivel, false);
  E.resolveProblem(s, p.id, 0);
  assert.equal(E.bankOffer(s).disponivel, true);
});

test('boleto: save com jurosDesde estranho não quebra', () => {
  const E = eng(); const s = E.newGame(T0);
  comBoleto(E, s);
  const o = JSON.parse(E.serialize(s));
  o.problems[0].jurosDesde = 'abc'; o.problems[0].multa = 'x';
  const n = E.deserialize(JSON.stringify(o), T0 + H);
  assert.ok(isFinite(E.problemCost(n, n.problems[0]).total));
});

test('boleto: o que nasce com o jogo fechado só começa a contar quando o jogador volta', () => {
  const E = eng(() => 0.1); const s = E.newGame(T0);
  s.cash = 1e9; s.nextProblemAt = T0 + 10 * MIN;
  const VOLTA = T0 + 10 * H;
  E.advance(s, VOLTA);
  const b = s.problems.filter((p) => p.type === 'boleto');
  assert.ok(b.length > 0);
  for (const p of b) { assert.equal(p.jurosDesde, VOLTA); assert.ok(!p.protestado); }
});
