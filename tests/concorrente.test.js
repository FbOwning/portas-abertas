// Concorrente na rua (17/12). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000, H = 60 * MIN;
const eng = () => createEngine(CONFIG, () => 0.5);

// loja nº run, sem problemas nem eventos atrapalhando, com a meta no ponto pedido
function loja(E, run, pct) {
  const s = E.newGame(T0, { run, wins: run - 1 });
  s.nextProblemAt = T0 + 1e12; s.nextEventAt = T0 + 1e12; s.nextOrderAt = T0 + 1e12;
  s.cash = 1e6;
  s.earnedThisRun = E.goal(s) * pct;
  return s;
}

test('rival: não abre na loja nº 1', () => {
  const E = eng(); const s = loja(E, 1, 0.5);
  E.advance(s, T0 + MIN);
  assert.equal(s.rival, null);
});

test('rival: abre na 2ª loja ao chegar a 30% da meta', () => {
  const E = eng(); const s = loja(E, 2, 0.2);
  E.advance(s, T0 + 10 * 1000);
  assert.equal(s.rival, null);
  s.earnedThisRun = E.goal(s) * 0.3;
  const r = E.advance(s, T0 + 20 * 1000);
  assert.ok(s.rival && s.rival.status === 'aberto');
  assert.equal(r.rivalAbriu, s.rival.nome);
  assert.notEqual(s.rival.nome, s.nomeLoja);
  assert.equal(s.rival.ate, T0 + 20 * 1000 + 6 * H);
  assert.equal(E.rivalAberto(s), true);
});

test('rival: rouba 20% dos clientes, também com o jogo fechado', () => {
  const E = eng();
  const sem = loja(E, 2, 0.1), com = loja(E, 2, 0.1);
  com.rival = { nome: 'Lojinha do Zé', desde: T0, ate: T0 + 6 * H, tentarEm: T0, status: 'aberto' };
  assert.ok(Math.abs(E.clientsPerMin(com) - 0.8 * E.clientsPerMin(sem)) < 1e-9);
  const a = E.advance(sem, T0 + H), b = E.advance(com, T0 + H);
  assert.ok(b.offline && b.sales < a.sales * 0.95, `${b.sales} < ${a.sales}`);
});

test('rival: desiste sozinho em 6 h e não volta', () => {
  const E = eng(); const s = loja(E, 2, 0.3);
  E.advance(s, T0 + 10 * 1000);
  const nome = s.rival.nome;
  const r = E.advance(s, T0 + 6 * H + 20 * 1000);
  assert.equal(s.rival.status, 'desistiu');
  assert.equal(r.rivalDesistiu, nome);
  assert.equal(E.rivalAberto(s), false);
  s.earnedThisRun = E.goal(s) * 0.9;
  E.advance(s, T0 + 7 * H);
  assert.equal(s.rival.status, 'desistiu');
});

test('rival: desistência conta também na crise', () => {
  const E = eng(); const s = loja(E, 2, 0.3);
  E.advance(s, T0 + 10 * 1000);
  s.crisis = { used: {}, startedAt: T0 };
  E.advance(s, T0 + 7 * H);
  assert.equal(s.rival.status, 'desistiu');
});

test('rival: não abre na crise', () => {
  const E = eng(); const s = loja(E, 2, 0.5);
  s.crisis = { used: {}, startedAt: T0 };
  E.advance(s, T0 + MIN);
  assert.equal(s.rival, null);
});

test('rival: vender e falir zeram o rival', () => {
  const E = eng(); const s = loja(E, 2, 1);
  E.advance(s, T0 + 10 * 1000);
  assert.ok(s.rival);
  assert.equal(E.sellStore(s, T0 + MIN).rival, null);
  assert.equal(E.restart(s, T0 + MIN).rival, null);
});

test('rival: save antigo sem o campo carrega', () => {
  const E = eng(); const s = loja(E, 2, 0.1);
  delete s.rival;
  assert.equal(E.deserialize(E.serialize(s), T0).rival, null);
  const t = loja(E, 2, 0.1); t.rival = 'lixo';
  assert.equal(E.deserialize(E.serialize(t), T0).rival, null);
});
