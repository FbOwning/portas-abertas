// Atualização 5a — score de crédito. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
const K = CONFIG.credito;

test('score: começa em 700 no jogo novo e no save antigo; dados estranhos voltam para 700', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(s.score, 700);
  assert.equal(E.scoreFaixa(s), 'limpo');
  const velho = JSON.parse(E.serialize(s)); delete velho.score;
  assert.equal(E.deserialize(JSON.stringify(velho), T0).score, 700);
  for (const v of ['abc', null, NaN, -5, 5000, Infinity]) {
    const o = JSON.parse(E.serialize(s)); o.score = v;
    const n = E.deserialize(JSON.stringify(o), T0);
    assert.ok(n.score >= 0 && n.score <= 1000 && isFinite(n.score), String(v));
  }
  const o = JSON.parse(E.serialize(s)); o.score = 345;
  assert.equal(E.deserialize(JSON.stringify(o), T0).score, 345);
});

test('score: faixas e limites 0–1000, com o registro da última mudança', () => {
  const E = eng(); const s = E.newGame(T0);
  E.mudarScore(s, -301, 'teste');
  assert.equal(s.score, 399); assert.equal(E.scoreFaixa(s), 'sujo');
  assert.deepEqual(s.scoreUltimo, { delta: -301, motivo: 'teste', faixaAntes: 'limpo', faixa: 'sujo' });
  E.mudarScore(s, 1, 'x'); assert.equal(E.scoreFaixa(s), 'atencao');
  E.mudarScore(s, -9999, 'x'); assert.equal(s.score, 0);
  E.mudarScore(s, 99999, 'x'); assert.equal(s.score, 1000);
  E.mudarScore(s, NaN, 'x'); assert.equal(s.score, 1000);
});

test('score: sobe devagar a cada hora jogada com o jogo aberto, nada com ele fechado', () => {
  const E = eng(); const s = E.newGame(T0);
  s.score = 500; s.cash = 1e9;
  let t = T0;
  for (let i = 0; i < 60 * 60; i++) { t += 1000; E.advance(s, t); } // 1 h aberto, de segundo em segundo
  assert.equal(s.score, 500 + K.ganhos.porHoraJogada);
  E.advance(s, t + 10 * 60 * MIN); // fechado 10 h
  assert.equal(s.score, 500 + K.ganhos.porHoraJogada);
});

test('score: sem ganho por hora com boleto protestado', () => {
  const E = eng(); const s = E.newGame(T0);
  s.score = 500; s.cash = 1e9; s.nextProblemAt = T0 + 1e9;
  const p = E.makeProblem(s, T0, 'boleto'); p.protestado = true; s.problems.push(p);
  let t = T0;
  for (let i = 0; i < 60 * 60; i++) { t += 1000; E.advance(s, t); }
  assert.equal(s.score, 500);
});

test('score: pagar boleto sobe, e mais se pagar logo', () => {
  const E = eng(); const s = E.newGame(T0);
  s.cash = 1e9;
  const a = E.makeProblem(s, T0, 'boleto'); s.problems.push(a);
  E.resolveProblem(s, a.id, 0);
  assert.equal(s.score, 700 + K.ganhos.boletoPago + K.ganhos.boletoRapido);
  const b = E.makeProblem(s, T0, 'boleto'); s.problems.push(b);
  s.lastTick = T0 + (K.ganhos.boletoRapidoHoras + 1) * 60 * MIN;
  const antes = s.score;
  E.resolveProblem(s, b.id, 0);
  assert.equal(s.score, antes + K.ganhos.boletoPago);
  const c = E.makeProblem(s, T0, 'fiscal'); s.problems.push(c);
  E.resolveProblem(s, c.id, 0);
  assert.equal(s.score, antes + K.ganhos.boletoPago, 'fiscal não mexe no score');
});

test('score: continua depois de vender a loja e de falir', () => {
  const E = eng(); const s = E.newGame(T0);
  s.score = 412;
  s.bankrupt = true;
  assert.equal(E.restart(s, T0 + 1000).score, 412);
});

test('score: se o estado já estiver estragado (NaN), a próxima mudança conserta', () => {
  const E = eng(); const s = E.newGame(T0);
  s.score = NaN;
  E.mudarScore(s, 5, 'x');
  assert.equal(s.score, K.inicial + 5);
});
