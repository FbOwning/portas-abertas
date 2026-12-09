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

test('rede: loja vendida vira filial e paga um pouco por minuto', () => {
  const E = engine(); let s = E.newGame(T0); s.nomeLoja = 'Cantinho'; s.earnedThisRun = E.goal(s);
  const antes = E.baseSalesPerMin(s);
  s = E.sellStore(s, T0, 'loja');
  assert.equal(s.rede.length, 1);
  assert.deepEqual(s.rede[0], { nome: 'Cantinho', ramo: 'loja', porMin: antes * CONFIG.rede.fracao });
  assert.ok(Math.abs(E.networkPerMin(s) - antes * CONFIG.rede.fracao) < 1e-9);
  const sem = JSON.parse(JSON.stringify(s)); sem.rede = [];
  for (const x of [s, sem]) x.nextProblemAt = T0 + 1e9;
  const r1 = E.advance(s, T0 + 10 * 60000), r2 = E.advance(sem, T0 + 10 * 60000);
  assert.ok(Math.abs((r1.sales - r2.sales) - 10 * E.networkPerMin(s)) < 1e-6);
  assert.ok(Math.abs((s.cash - sem.cash) - 10 * E.networkPerMin(s)) < 1e-6);
});
test('rede: não paga durante a crise', () => {
  const E = engine(); const s = E.newGame(T0); s.rede = [{ nome: 'X', ramo: 'loja', porMin: 100 }];
  s.cash = 0; s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.networkPerMin(s), 0);
  E.advance(s, T0 + 60 * 60000); assert.equal(s.cash, 0);
});
test('rede: save antigo com lojas vendidas ganha filiais genéricas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; delete s.rede;
  const t = E.deserialize(JSON.stringify(s), T0);
  assert.equal(t.rede.length, 3);
  assert.ok(t.rede.every((f) => f.porMin > 0 && f.ramo === 'loja' && /nº/.test(f.nome)));
  assert.equal(t.cash, s.cash); assert.equal(E.goal(t), E.goal(s));
});

test('despesa: 1ª e 2ª loja iguais a hoje', () => {
  const E = engine(); const s = E.newGame(T0);
  for (const w of [0, 1]) { s.wins = w; assert.equal(E.taxPerMin(s), 0); }
  s.wins = 0; assert.equal(E.expensesPerMin(s), CONFIG.despesasPorMinuto);
});
test('despesa: da 3ª loja em diante tem aluguel maior e imposto sobre as vendas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 2;
  assert.ok(Math.abs(E.taxPerMin(s) - E.salesPerMin(s) * CONFIG.despesa.imposto) < 1e-9);
  assert.ok(E.expensesPerMin(s) > CONFIG.despesasPorMinuto * E.storeSize(s));
});
test('despesa: Contador reduz também o imposto', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; const sem = E.expensesPerMin(s);
  s.upgrades.contador = 2; assert.ok(Math.abs(E.expensesPerMin(s) - sem * (1 - 2 * CONFIG.melhorias.contador.menosDespesas)) < 1e-6);
});
