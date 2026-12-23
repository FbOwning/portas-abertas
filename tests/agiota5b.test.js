// Atualização 5b — agiota. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000, H = 60 * MIN;
const eng = () => createEngine(CONFIG, () => 0.5);
const A = CONFIG.agiota;
const quase = (a, b) => Math.abs(a - b) < 1e-6;

function devendo(E, s, valor) {
  s.nextProblemAt = T0 + 1e12;
  assert.equal(E.takeAgiota(s, valor || 50), true);
}

test('agiota: empresta na hora, até com nome sujo; o score cai', () => {
  const E = eng(); const s = E.newGame(T0);
  s.score = 100;
  const o = E.agiotaOffer(s);
  assert.equal(o.disponivel, true);
  assert.ok(o.limite > 0);
  const caixa = s.cash;
  assert.equal(E.takeAgiota(s, o.limite + 1), false);
  assert.equal(E.takeAgiota(s, 'x'), false);
  assert.equal(E.takeAgiota(s, 50), true);
  assert.equal(s.cash, caixa + 50);
  assert.equal(s.score, 100 - A.scorePerda);
  assert.equal(E.agiotaOffer(s).disponivel, false, 'um empréstimo por vez');
  assert.equal(E.takeAgiota(s, 10), false, 'toque duplo não pega duas vezes');
});

test('agiota: juros começam altos e crescem a cada hora, até o teto', () => {
  const E = eng(); const s = E.newGame(T0);
  devendo(E, s, 100);
  assert.ok(quase(E.agiotaSaldo(s), 100 * (1 + A.jurosInicial)));
  s.lastTick = T0 + 3 * H;
  assert.ok(quase(E.agiotaSaldo(s), 100 * (1 + A.jurosInicial + 3 * A.jurosPorHora)));
  s.lastTick = T0 + (A.jurosMaxHoras + 10) * H;
  assert.ok(quase(E.agiotaSaldo(s), 100 * (1 + A.jurosInicial + A.jurosMaxHoras * A.jurosPorHora)));
});

test('agiota: pagar quita tudo; sem caixa não paga', () => {
  const E = eng(); const s = E.newGame(T0);
  devendo(E, s, 100);
  s.cash = 10;
  assert.equal(E.pagarAgiota(s), false);
  s.cash = 1000;
  const saldo = E.agiotaSaldo(s);
  assert.equal(E.pagarAgiota(s), true);
  assert.ok(quase(s.cash, 1000 - saldo));
  assert.equal(s.agiota, null);
  assert.equal(E.pagarAgiota(s), false);
  assert.equal(E.agiotaOffer(s).disponivel, true);
});

test('agiota: a visita leva uma evolução e assusta os clientes; repete se continuar devendo', () => {
  const E = eng(); const s = E.newGame(T0);
  s.upgrades.divulgacao = 5; s.cash = 1e6;
  devendo(E, s);
  const clientes = E.baseClientsPerMin(s);
  let t = T0;
  while (t < T0 + A.visitaHoras * H - MIN) { t += MIN; E.advance(s, t); }
  assert.equal(s.upgrades.divulgacao, 5, 'ainda não veio');
  let r = {};
  while (!r.agiotaVisita) { t += MIN; r = E.advance(s, t); }
  assert.equal(r.agiotaVisita.evolucao, 'divulgacao');
  assert.equal(r.agiotaVisita.niveis, 1);
  assert.equal(s.upgrades.divulgacao, 4);
  assert.ok(E.debuffActive(s, 'agiota'));
  assert.ok(E.baseClientsPerMin(s) < clientes);
  assert.equal(s.stats.agiotaVisitas, 1);
  // volta depois de repeteHoras e leva 2 níveis; a contagem sobrevive ao save
  assert.equal(E.agiotaLeva(s), 2);
  assert.equal(E.importBackup(E.exportBackup(s), t).agiota.visitas, 1);
  for (let i = 0; i < A.repeteHoras * 60 + 2; i++) { t += MIN; E.advance(s, t); }
  assert.equal(s.upgrades.divulgacao, 2);
  // pagou e pegou de novo: recomeça em 1 nível
  assert.equal(E.pagarAgiota(s), true);
  E.takeAgiota(s, 1);
  assert.equal(E.agiotaLeva(s), 1);
});

test('agiota: na 2ª visita nunca leva mais níveis do que a evolução tem', () => {
  const E = eng(); const s = E.newGame(T0);
  s.upgrades.divulgacao = 1;
  devendo(E, s); s.agiota.visitas = 1;
  const r = E.advance(s, T0 + (A.visitaHoras + 1) * H);
  assert.equal(r.agiotaVisita.niveis, 1);
  assert.equal(s.upgrades.divulgacao, 0);
});

test('agiota: com o jogo fechado vem no máximo uma visita, e o medo começa na volta', () => {
  const E = eng(); const s = E.newGame(T0);
  s.upgrades.divulgacao = 5; s.cash = 1e6;
  devendo(E, s);
  const VOLTA = T0 + 30 * H;
  const r = E.advance(s, VOLTA);
  assert.ok(r.offline);
  assert.ok(r.agiotaVisita);
  assert.equal(s.upgrades.divulgacao, 4);
  assert.ok(s.debuffs.agiota > VOLTA);
  assert.equal(s.agiota.proximaVisita, VOLTA + A.repeteHoras * H);
});

test('agiota: sem evolução para levar, ele só assusta', () => {
  const E = eng(); const s = E.newGame(T0);
  devendo(E, s);
  const r = E.advance(s, T0 + (A.visitaHoras + 1) * H);
  assert.ok(r.agiotaVisita);
  assert.equal(r.agiotaVisita.evolucao, null);
});

test('agiota: na crise é uma saída extra (não gasta ação) e pode tirar da crise', () => {
  const E = eng(); const s = E.newGame(T0);
  s.cash = -10; s.crisis = { used: {}, startedAt: T0 };
  const acoes = E.crisisActionsLeft(s);
  assert.equal(E.agiotaOffer(s).disponivel, true);
  assert.equal(E.takeAgiota(s, 50), true);
  assert.equal(s.crisis, null, 'saiu da crise');
  assert.equal(s.stats.crisesSurvived, 1);
  const s2 = E.newGame(T0); s2.cash = -1e9; s2.crisis = { used: {}, startedAt: T0 };
  E.takeAgiota(s2, 1);
  assert.ok(s2.crisis);
  assert.equal(E.crisisActionsLeft(s2), acoes, 'as ações da crise continuam');
});

test('agiota: na crise e na falência ele continua vindo; falida não pega', () => {
  const E = eng(); const s = E.newGame(T0);
  s.upgrades.divulgacao = 2;
  devendo(E, s);
  s.crisis = { used: {}, startedAt: T0 };
  const r = E.advance(s, T0 + (A.visitaHoras + 1) * H);
  assert.ok(r.agiotaVisita);
  const f = E.newGame(T0); f.bankrupt = true;
  assert.equal(E.agiotaOffer(f).disponivel, false);
});

test('agiota: a dívida passa para a loja nova, também depois de falir', () => {
  const E = eng(); const s = E.newGame(T0);
  devendo(E, s);
  s.earnedThisRun = 1e15;
  const n = E.sellStore(s, T0 + 1000);
  assert.deepEqual(n.agiota, s.agiota);
  n.bankrupt = true;
  assert.deepEqual(E.restart(n, T0 + 2000).agiota, s.agiota);
});

test('agiota: save estranho não quebra', () => {
  const E = eng(); const s = E.newGame(T0);
  for (const v of [{ principal: 'x' }, 5, { principal: 10, desde: 'a', proximaVisita: 1 }]) {
    const o = JSON.parse(E.serialize(s)); o.agiota = v;
    const n = E.deserialize(JSON.stringify(o), T0);
    assert.ok(n.agiota === null || (isFinite(E.agiotaSaldo(n)) && isFinite(n.agiota.proximaVisita)));
  }
});

test('agiota é o dinheiro grande: empresta bem mais que o banco com score máximo, e pagar logo custa menos que esperar', () => {
  const E = eng(), s = E.newGame(T0);
  s.score = 1000;
  assert.ok(E.agiotaOffer(s).limite >= 2.5 * E.bankOffer(s).limite);
  assert.ok(A.jurosInicial + A.jurosPorHora <= 0.35, 'em 1 h');
  assert.ok(A.jurosInicial + A.jurosPorHora > CONFIG.banco.jurosAVista, 'segue mais caro que o banco');
});
