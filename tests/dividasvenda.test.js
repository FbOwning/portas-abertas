// Aviso de dívida ao vender a loja (17/12). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);

test('dividasPendentes: sem dívida, lista vazia', () => {
  const E = eng(), s = E.newGame(T0);
  assert.deepEqual(E.dividasPendentes(s), { itens: [], total: 0 });
});

test('dividasPendentes: banco, à vista e agiota, com o total — e tudo passa para a loja nova', () => {
  const E = eng(), s = E.newGame(T0, { run: 3, wins: 2 });
  s.earnedThisRun = E.goal(s); s.divida = 1000; s.dividaJuros = 200;
  s.aVista = { saldo: 500, ate: T0 + 3600e3 };
  s.agiota = { principal: 400, desde: T0, proximaVisita: T0 + 4 * 3600e3 };
  const d = E.dividasPendentes(s);
  assert.deepEqual(d.itens.map((i) => i.tipo), ['divida', 'aVista', 'agiota']);
  assert.equal(d.itens[0].valor, 1000);
  assert.equal(d.itens[1].valor, 500);
  assert.equal(d.itens[2].valor, E.agiotaSaldo(s));
  assert.equal(d.total, 1000 + 500 + E.agiotaSaldo(s));
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(E.dividasPendentes(n).itens.length, 3, 'as dívidas continuam na loja nova');
});
