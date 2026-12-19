const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

test('historicoRamos conta quantas lojas de cada ramo já foram vendidas', () => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(Date.now());
  assert.deepEqual(E.historicoRamos(s), {});
  s.rede = [{ ramo: 'loja' }, { ramo: 'padaria' }, { ramo: 'loja' }, { ramo: 'inexistente' }, null];
  assert.deepEqual(E.historicoRamos(s), { loja: 2, padaria: 1 });
});

test('vender a loja soma o ramo dela no histórico', () => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(Date.now());
  s.earnedThisRun = E.goal(s) * 2; s.cash = E.goal(s) * 2;
  const n = E.sellStore(s, Date.now(), 'loja');
  assert.ok(n);
  assert.deepEqual(E.historicoRamos(n), { loja: 1 });
});
