// Contadores de uso no save (17/12). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);

test('uso: conta toques por botão e tempo por aba', () => {
  const E = eng(), s = E.newGame(T0);
  E.registrarToque(s, 'frenesi'); E.registrarToque(s, 'frenesi'); E.registrarToque(s, 'aba:crescer');
  E.registrarAba(s, 'loja', 5000); E.registrarAba(s, 'loja', 2500); E.registrarAba(s, 'crescer', -10);
  assert.deepEqual(s.uso.botoes, { frenesi: 2, 'aba:crescer': 1 });
  assert.deepEqual(s.uso.abasMs, { loja: 7500 });
});

test('uso: evoluções compradas e a ordem em que cada uma entra na loja, somando as lojas', () => {
  const E = eng(), s = E.newGame(T0);
  s.cash = 1e9;
  assert.ok(E.buyUpgrade(s, 'atendimento'));
  assert.ok(E.buyUpgrade(s, 'estoque'));
  assert.ok(E.buyUpgrade(s, 'atendimento')); // 2º nível não muda a ordem
  assert.deepEqual(s.uso.evolucoes, { atendimento: 2, estoque: 1 });
  assert.deepEqual(s.uso.ordemMedia, { atendimento: 1, estoque: 2 });
  s.earnedThisRun = E.goal(s);
  const n = E.sellStore(s, T0 + 1000);
  n.cash = 1e9;
  assert.ok(E.buyUpgrade(n, 'estoque'));
  assert.ok(E.buyUpgrade(n, 'atendimento'));
  assert.deepEqual(n.uso.evolucoes, { atendimento: 3, estoque: 2 }, 'o total passa para a loja nova');
  assert.deepEqual(n.uso.ordemMedia, { atendimento: 1.5, estoque: 1.5 }, 'média das posições nas duas lojas');
});

test('uso: sobrevive ao save e um save estragado não quebra o jogo', () => {
  const E = eng(), s = E.newGame(T0);
  E.registrarToque(s, 'menu');
  const v = E.deserialize(JSON.stringify(s), T0);
  assert.equal(v.uso.botoes.menu, 1);
  const ruim = JSON.parse(JSON.stringify(s));
  ruim.uso = { botoes: { a: 'x', b: 3, c: -2 }, evolucoes: 7, abasMs: null };
  const r = E.deserialize(JSON.stringify(ruim), T0);
  assert.deepEqual(r.uso.botoes, { b: 3 });
  assert.deepEqual(r.uso.evolucoes, {});
  const velho = JSON.parse(JSON.stringify(s)); delete velho.uso;
  assert.deepEqual(E.deserialize(JSON.stringify(velho), T0).uso.botoes, {}, 'save antigo começa zerado');
});
