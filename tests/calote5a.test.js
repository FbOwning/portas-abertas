// Atualização 5a — caloteiro com três jeitos de cobrar. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000;
const cfg = (mexe) => { const C = JSON.parse(JSON.stringify(CONFIG)); if (mexe) mexe(C); return C; };
const eng = (C, rng) => createEngine(C || CONFIG, rng || Math.random);
// rng fixo: devolve os valores em sequência (o último se repete)
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

function comCalote(E, s) {
  const p = E.makeProblem(s, s.lastTick, 'calote');
  s.problems.push(p);
  s.nextProblemAt = s.lastTick + 10_000 * MIN; // nenhum problema novo atrapalha
  return p;
}

test('cobrança: minigame vai até 65% e com Lábia e bônus nunca passa de 75%', () => {
  const E = eng(); const s = E.newGame(T0);
  const g = CONFIG.minigames.cobranca;
  assert.ok(Math.abs(E.cobrancaResult(s, 999).discount - 0.65) < 1e-9);
  assert.ok(Math.abs(E.cobrancaResult(s, g.toquesParaMaximo / 2).discount - 0.325) < 1e-9);
  assert.equal(E.cobrancaResult(s, g.toquesParaMaximo - 1).perfect, false);
  s.skills.labia = 3; // +24%
  for (const k of Object.keys(CONFIG.conquistas)) if (CONFIG.conquistas[k].descontoExtra) s.achievements[k] = true;
  assert.ok(Math.abs(E.cobrancaResult(s, 999).discount - 0.75) < 1e-9, 'teto de 75%');
});

test('cobrador: o problema fica pendente e resolve na volta, com a comissão', () => {
  const E = eng(null, () => 0.5); const s = E.newGame(T0);
  const p = comCalote(E, s);
  s.cash = 1e6;
  assert.equal(E.chamarCobrador(s, p.id), true);
  assert.equal(E.chamarCobrador(s, p.id), false, 'não chama duas vezes');
  assert.equal(E.resolveProblem(s, p.id, 0.5), null, 'a caminho: não dá para resolver de outro jeito');
  const cc = CONFIG.calote.cobrador;
  const recupera = cc.recupera[0] + (cc.recupera[1] - cc.recupera[0]) * 0.5;
  const esperado = E.problemCost(s, p, recupera * (1 - cc.comissao)).total;
  const resolvidos = s.stats.problemsResolved;
  E.advance(s, T0 + (cc.minutos - 1) * MIN);
  assert.ok(s.problems.some((x) => x.id === p.id), 'ainda não voltou');
  const caixaAntes = s.cash, vendas = E.netPerMin(s);
  const r = E.advance(s, T0 + (cc.minutos + 1) * MIN);
  assert.ok(!s.problems.some((x) => x.id === p.id), 'voltou e resolveu');
  assert.equal(s.stats.problemsResolved, resolvidos + 1);
  assert.equal(r.cobrador.length, 1);
  assert.ok(Math.abs(r.cobrador[0].total - esperado) < 1e-6);
  assert.ok(s.cash < caixaAntes + vendas * 2, 'a perda saiu do caixa');
});

test('cobrador: resolve com o jogo fechado 12 h, uma vez só', () => {
  const E = eng(null, () => 0.5); const s = E.newGame(T0);
  const p = comCalote(E, s);
  s.cash = 1e6;
  E.chamarCobrador(s, p.id);
  const resolvidos = s.stats.problemsResolved;
  const r = E.advance(s, T0 + 12 * 60 * MIN);
  assert.ok(r.offline);
  assert.ok(!s.problems.some((x) => x.id === p.id));
  assert.equal(r.cobrador.length, 1);
  assert.equal(s.stats.problemsResolved, resolvidos + 1);
  E.advance(s, T0 + 13 * 60 * MIN);
  assert.equal(s.stats.problemsResolved, resolvidos + 1);
});

test('cobrador: não na crise nem em outro tipo de problema; na crise a volta espera', () => {
  const E = eng(null, () => 0.5); const s = E.newGame(T0);
  const b = E.makeProblem(s, T0, 'boleto'); s.problems.push(b);
  assert.equal(E.chamarCobrador(s, b.id), false, 'só para calote');
  const p = comCalote(E, s);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.chamarCobrador(s, p.id), false, 'não na crise');
  s.crisis = null; s.cash = 1e6;
  E.chamarCobrador(s, p.id);
  const volta = s.problems.find((x) => x.id === p.id).cobrador.volta;
  s.crisis = { used: {}, startedAt: T0 };
  E.advance(s, T0 + 60 * MIN);
  assert.ok(s.problems.some((x) => x.id === p.id), 'na crise a loja está parada');
  assert.equal(s.problems.find((x) => x.id === p.id).cobrador.volta, volta + 60 * MIN);
});

test('cobrador: com a fila cheia, quem cobra sozinho é o problema mais antigo sem cobrador', () => {
  const E = eng(null, () => 0.5); const s = E.newGame(T0);
  s.cash = 1e6;
  const a = comCalote(E, s);
  E.chamarCobrador(s, a.id);
  const b = E.makeProblem(s, T0, 'boleto'); s.problems.push(b);
  const c = E.makeProblem(s, T0, 'fiscal'); s.problems.push(c);
  s.nextProblemAt = T0 + 2000;
  const r = E.advance(s, T0 + 3000);
  assert.equal(r.forced.length, 1);
  assert.equal(r.forced[0].type, 'boleto');
  assert.ok(s.problems.some((x) => x.id === a.id), 'o do cobrador continua esperando');
});

test('tirar satisfação: dá certo (+20%) ou dá ruim (perde tudo, multa e medo)', () => {
  const sat = CONFIG.calote.satisfacao;
  // deu certo
  let E = eng(null, seq(0.1)); let s = E.newGame(T0);
  let p = comCalote(E, s); s.cash = 1000;
  let r = E.tirarSatisfacao(s, p.id);
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.valor - p.amount * sat.ganho) < 1e-6);
  assert.ok(Math.abs(s.cash - (1000 + p.amount * sat.ganho)) < 1e-6);
  assert.ok(!s.problems.length);
  assert.equal(E.tirarSatisfacao(s, p.id), null, 'não repete');
  // deu ruim
  E = eng(null, seq(0.99)); s = E.newGame(T0);
  p = comCalote(E, s); s.cash = 1e6;
  const cheio = E.problemCost(s, p, 0).total;
  const clientes = E.baseClientsPerMin(s);
  r = E.tirarSatisfacao(s, p.id);
  assert.equal(r.ok, false);
  assert.ok(Math.abs(r.valor - (cheio + p.amount * sat.multa)) < 1e-6);
  assert.ok(Math.abs(s.cash - (1e6 - r.valor)) < 1e-6);
  assert.ok(E.debuffActive(s, 'medo'));
  assert.ok(Math.abs(E.baseClientsPerMin(s) - clientes * sat.penalidade.clientes) < 1e-9, 'medo afasta clientes');
  E.advance(s, T0 + (sat.penalidade.minutos + 0.1) * MIN);
  assert.ok(!E.debuffActive(s, 'medo'), 'o medo passa');
  assert.ok(Math.abs(E.baseClientsPerMin(s) - clientes) < 1e-9);
});

test('tirar satisfação: não na crise e não com o cobrador a caminho', () => {
  const E = eng(null, seq(0.1)); const s = E.newGame(T0);
  const p = comCalote(E, s); s.cash = 1e6;
  E.chamarCobrador(s, p.id);
  assert.equal(E.tirarSatisfacao(s, p.id), null);
  const q = comCalote(E, s);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.tirarSatisfacao(s, q.id), null);
});

test('cobrador e satisfação: save com dados estranhos não quebra', () => {
  const E = eng(); const s = E.newGame(T0);
  const p = comCalote(E, s);
  p.cobrador = { volta: 'x', recupera: 9 };
  const n = E.deserialize(E.serialize(s), T0);
  const q = n.problems.find((x) => x.id === p.id);
  assert.ok(!q.cobrador || (isFinite(q.cobrador.volta) && q.cobrador.recupera <= 1 && q.cobrador.recupera >= 0));
});
