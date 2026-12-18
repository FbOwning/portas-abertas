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

// ---------------- Disputa (Task 2) ----------------
function comRival(E, run) {
  const s = loja(E, run || 2, 0.3);
  E.advance(s, T0 + 10 * 1000);
  return s;
}

test('disputa: vencer fecha o rival e paga 30 min de vendas', () => {
  const E = eng(); const s = comRival(E);
  const now = T0 + 20 * 1000, caixa = s.cash;
  const r = E.rivalDisputa(s, 8, 5, now);
  assert.equal(r.venceu, true);
  assert.ok(Math.abs(r.premio - E.baseSalesPerMin(s) * 30) < 1e-6);
  assert.ok(Math.abs(s.cash - (caixa + r.premio)) < 1e-6);
  assert.equal(s.rival.status, 'vencido');
  assert.equal(s.stats.rivaisVencidos, 1);
  assert.equal(E.rivalAberto(s), false);
});

test('disputa: empate ou derrota espera 15 min', () => {
  const E = eng(); const s = comRival(E);
  const now = T0 + 20 * 1000;
  const r = E.rivalDisputa(s, 5, 5, now);
  assert.equal(r.venceu, false);
  assert.equal(r.tentarEm, now + 15 * MIN);
  assert.equal(E.rivalPodeDisputar(s, now + 14 * MIN), false);
  assert.equal(E.rivalDisputa(s, 9, 0, now + 14 * MIN), null);
  assert.equal(E.rivalPodeDisputar(s, now + 15 * MIN), true);
  assert.equal(E.rivalDisputa(s, 9, 0, now + 15 * MIN).venceu, true);
});

test('disputa: sem rival, na crise ou já vencido não faz nada', () => {
  const E = eng();
  const sem = loja(E, 2, 0.1);
  assert.equal(E.rivalDisputa(sem, 9, 0, T0), null);
  const cri = comRival(E); cri.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.rivalPodeDisputar(cri, T0 + MIN), false);
  assert.equal(E.rivalDisputa(cri, 9, 0, T0 + MIN), null);
  const ven = comRival(E); E.rivalDisputa(ven, 9, 0, T0 + MIN);
  assert.equal(E.rivalDisputa(ven, 9, 0, T0 + 2 * MIN), null);
  assert.equal(ven.stats.rivaisVencidos, 1);
});

test('disputa: placar inválido vira zero e não quebra', () => {
  const E = eng();
  const a = comRival(E);
  assert.equal(E.rivalDisputa(a, -3, NaN, T0 + MIN).venceu, false);
  const b = comRival(E);
  assert.equal(E.rivalDisputa(b, 1e9, 0, T0 + MIN).venceu, true);
  const c = comRival(E);
  assert.equal(E.rivalDisputa(c, 'x', undefined, T0 + MIN).venceu, false);
});

test('disputa: dificuldade cresce com a loja até o limite', () => {
  const E = eng();
  const d2 = E.rivalDificuldade(loja(E, 2, 0));
  assert.equal(d2.segundos, 10);
  assert.ok(Math.abs(d2.porSegundo - 1.2) < 1e-9 && Math.abs(d2.travessiaSeg - 2.0) < 1e-9);
  const d4 = E.rivalDificuldade(loja(E, 4, 0));
  assert.ok(Math.abs(d4.porSegundo - 1.36) < 1e-9 && Math.abs(d4.travessiaSeg - 1.86) < 1e-9);
  const d30 = E.rivalDificuldade(loja(E, 30, 0));
  assert.ok(Math.abs(d30.porSegundo - 2.2) < 1e-9 && Math.abs(d30.travessiaSeg - 1.3) < 1e-9);
  assert.deepEqual(d2.apressado, { chance: 0.3, velocidade: 2.6, dupla: 0.35 });
});

test('disputa: placar com apressados em dupla cabe no limite, exagero é cortado', () => {
  const E = eng();
  const a = comRival(E);   // loja 2: 1,2 por segundo em 10 s → até 13 nascidos, 26 com duplas
  assert.equal(E.rivalDisputa(a, 26, 25, T0 + MIN).venceu, true);
  const b = comRival(E);
  assert.equal(E.rivalDisputa(b, 1e9, 1e9, T0 + MIN).venceu, false);  // os dois no teto: empate
});

test('série Briga de rua: bronze ao vencer o 1º rival', () => {
  const E = eng(); const s = comRival(E);
  E.rivalDisputa(s, 8, 1, T0 + MIN);
  const n = E.checkSeries(s);
  assert.ok(n.some((x) => x.serie === 'rivais' && x.nivel === 1));
  assert.equal(CONFIG.series.rivais.titulo, 'Terror da concorrência');
});

test('rival: com o jogo fechado, o corte para na hora em que ele desiste', () => {
  const E = eng();
  const cedo = loja(E, 2, 0.1), tarde = loja(E, 2, 0.1), sem = loja(E, 2, 0.1);
  cedo.rival = { nome: 'A', desde: T0, ate: T0 + H, tentarEm: T0, status: 'aberto' };
  tarde.rival = { nome: 'B', desde: T0, ate: T0 + 10 * H, tentarEm: T0, status: 'aberto' };
  const a = E.advance(cedo, T0 + 5 * H), b = E.advance(tarde, T0 + 5 * H), c = E.advance(sem, T0 + 5 * H);
  // só 1 h de 5 com o corte: ~4% a menos que sem rival (e bem mais que o rival o tempo todo)
  assert.ok(a.sales > b.sales * 1.1, `${a.sales} > ${b.sales}`);
  assert.ok(Math.abs(a.sales / c.sales - (1 - 0.2 / 5)) < 0.01, String(a.sales / c.sales));
  assert.equal(cedo.rival.status, 'desistiu');
});
