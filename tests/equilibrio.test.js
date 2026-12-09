// Atualização 1 — Equilíbrio. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const T0 = 1_700_000_000_000;
const meio = () => 0.5;
function engine(rng = meio, config = CONFIG) { return createEngine(config, rng); }

// ---------------- Tamanho do ponto ----------------
test('ponto: 1ª loja tem tamanho 1 e o começo não muda', () => {
  const E = engine(); const s = E.newGame(T0);
  assert.equal(E.storeSize(s), 1);
  assert.equal(E.upgradeCost(s, 'estoque'), CONFIG.melhorias.estoque.custoBase);
  assert.equal(E.hireCost(s, 'caixa'), CONFIG.funcionarios.caixa.custo);
});

test('ponto: cada venda aumenta o tamanho e, lá na frente, acompanha a meta', () => {
  const E = engine(); const s = E.newGame(T0);
  const tam = (w) => { s.wins = w; return E.storeSize(s); };
  for (let w = 0; w < 12; w++) assert.ok(tam(w + 1) > tam(w));
  assert.ok(Math.abs(tam(11) / tam(10) - CONFIG.metas.crescimento) < 1e-9);
});

test('ponto: vendas, gasto e custos crescem com o tamanho; clientes não', () => {
  const E = engine(); const a = E.newGame(T0); const b = E.newGame(T0); b.wins = 4;
  const k = E.storeSize(b);
  assert.ok(Math.abs(E.baseSalesPerMin(b) / E.baseSalesPerMin(a) - k) < 1e-9);
  assert.ok(Math.abs(E.spendRange(b).min / E.spendRange(a).min - k) < 1e-9);
  assert.equal(E.clientsPerMin(b), E.clientsPerMin(a));
  assert.equal(E.upgradeCost(b, 'estoque'), Math.round(CONFIG.melhorias.estoque.custoBase * k));
  assert.equal(E.hireCost(b, 'caixa'), Math.round(CONFIG.funcionarios.caixa.custo * k));
});
