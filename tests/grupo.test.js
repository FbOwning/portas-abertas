const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

test('cliente que vale por um grupo conta todos nas estatísticas e na encomenda', () => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(Date.now());
  const antes = s.stats.customers || 0;
  const ganho = E.receivePurchase(s, { valor: 30, vip: false, itens: 3, grupo: 3 });
  assert.equal(ganho, 30);
  assert.equal(s.stats.customers - antes, 3);
  s.order = { status: 'ativa', feitos: 0, ate: s.lastTick + 1e9, meta: 50, tipo: Object.keys(C.encomendas.tipos || { x: 1 })[0] };
  const f0 = s.order.feitos;
  E.receivePurchase(s, { valor: 10, vip: false, itens: 2, grupo: 2 });
  assert.equal(s.order.feitos - f0, 2);
});

test('grupo inválido conta como 1 cliente', () => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(Date.now());
  const antes = s.stats.customers || 0;
  E.receivePurchase(s, { valor: 5, vip: false, itens: 1, grupo: 'x' });
  E.receivePurchase(s, { valor: 5, vip: false, itens: 1, grupo: -4 });
  assert.equal(s.stats.customers - antes, 2);
});
