// Atualização 4b: talentos Equipe, Ofício e Maestria. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);
const T = (r, k) => CONFIG.talentos[r].itens[k];
const perto = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

test('4b: dois ramos novos na árvore, ~36 ⭐ a mais', () => {
  assert.ok(CONFIG.talentos.equipe && CONFIG.talentos.oficio);
  const soma = (r) => Object.values(CONFIG.talentos[r].itens).reduce((a, t) => a + t.custo * t.max, 0);
  assert.ok(soma('equipe') >= 16 && soma('equipe') <= 20);
  assert.ok(soma('oficio') >= 16 && soma('oficio') <= 20);
});

test('Equipe: contratação e salário mais baratos', () => {
  const E = eng();
  const a = E.newGame(T0), b = E.newGame(T0, { skills: { contratoBarato: 2, acordo: 3 } });
  assert.ok(perto(E.hireCost(b, 'caixa'), Math.round(E.hireCost(a, 'caixa') * (1 - 2 * T('equipe', 'contratoBarato').contratoMenor))) || Math.abs(E.hireCost(b, 'caixa') - E.hireCost(a, 'caixa') * (1 - 2 * T('equipe', 'contratoBarato').contratoMenor)) <= 1);
  a.staff.vendedor = true; b.staff.vendedor = true;
  const sal = (s) => E.expensesPerMin(s);
  const semFunc = E.expensesPerMin(E.newGame(T0, { skills: { acordo: 3 } }));
  assert.ok(sal(b) - semFunc < sal(a) - E.expensesPerMin(E.newGame(T0)));
});

test('Equipe: Caixa expresso reforça o Caixa ágil; Estoquista ligeiro repõe mais rápido', () => {
  const E = eng();
  const a = E.newGame(T0), b = E.newGame(T0, { skills: { caixaExpresso: 2 } });
  assert.ok(perto(E.clientsPerMin(a), E.clientsPerMin(b))); // sem o caixa contratado, nada muda
  a.staff.caixa = true; b.staff.caixa = true;
  assert.ok(E.clientsPerMin(b) > E.clientsPerMin(a));
  const x = E.newGame(T0), y = E.newGame(T0, { skills: { estoquistaLigeiro: 2 } });
  for (const s of [x, y]) { s.staff.estoquista = true; s.prateleira = 0; }
  E.advance(x, T0 + 3000); E.advance(y, T0 + 3000);
  assert.ok(y.prateleira > x.prateleira);
});

test('Ofício: encomenda paga mais, toque rende mais, poder recarrega antes, dívida anda mais rápido', () => {
  const E = eng();
  const a = E.newGame(T0), b = E.newGame(T0, { skills: { freguesEncomenda: 3, maosDeFada: 3, poderCarregado: 2, peDeMeia: 2 } });
  assert.ok(E.makeOrder(b, T0).recompensa > E.makeOrder(a, T0).recompensa);
  // toque da padaria: gasto do bônus maior
  for (const s of [a, b]) { s.ramo = 'padaria'; s.peca = { ...(s.peca || {}), pedeAte: T0 + 5000, proximoPedido: 0, poderAte: 0, poderProntoEm: 0, bonus: null }; s.lastTick = T0; }
  E.tapPiece(a); E.tapPiece(b);
  assert.ok(b.peca.bonus.gasto > a.peca.bonus.gasto);
  E.activatePiecePower(a); E.activatePiecePower(b);
  assert.ok(b.peca.poderProntoEm - b.peca.poderAte < a.peca.poderProntoEm - a.peca.poderAte);
  a.divida = 1e6; b.divida = 1e6;
  assert.ok(E.debtPerMin(b) / E.salesPerMin(b) > E.debtPerMin(a) / E.salesPerMin(a));
});

test('Maestria: trancada até tudo no máximo; custo 1, 2, 3…; +1% de vendas; refazer devolve', () => {
  const E = eng();
  const s = E.newGame(T0); s.stars = 10000;
  assert.equal(E.canBuySkill(s, 'maestria'), false);
  for (const k of Object.keys(E.TALENTOS)) if (k !== 'maestria') s.skills[k] = E.TALENTOS[k].max;
  const gasto = E.starsSpent(s), antes = E.salesPerMin(s);
  assert.equal(E.buySkill(s, 'maestria'), true);
  assert.equal(E.buySkill(s, 'maestria'), true);
  assert.equal(E.buySkill(s, 'maestria'), true);
  assert.equal(E.starsSpent(s) - gasto, 1 + 2 + 3);
  assert.ok(E.salesPerMin(s) > antes);
  for (let i = 0; i < 50; i++) E.buySkill(s, 'maestria');
  assert.equal(E.skillLevel(s, 'maestria'), 53); // sem limite
  E.resetSkills(s);
  assert.equal(E.skillLevel(s, 'maestria'), 0);
});

test('4b: save antigo sem os ramos novos abre igual', () => {
  const E = eng();
  const s = E.newGame(T0, { skills: { vitrine: 2 } });
  const r = E.deserialize(E.serialize(s), T0);
  assert.deepEqual(r.skills, { vitrine: 2 });
  assert.ok(perto(E.salesPerMin(r), E.salesPerMin(s)));
});

test('revisão 4b: Mãos de fada também rende na Vitrine/Espresso, no VIP do Salão e na Ilha', () => {
  const E = eng();
  for (const ramo of ['cafeteria', 'loja', 'salao', 'mercadinho']) {
    const a = E.newGame(T0, { ramo, wins: 8 }), b = E.newGame(T0, { ramo, wins: 8, skills: { freguesEncomenda: 1, maosDeFada: 3 } });
    for (const s of [a, b]) s.peca.pedeAte = T0 + 10000;
    E.tapPiece(a); E.tapPiece(b);
    const g = (s) => (s.peca.bonus ? s.peca.bonus.gasto : 1);
    assert.ok(g(b) > g(a), ramo);
  }
});

test('revisão 4b: bolinha de estrela só acende se der para comprar algo', () => {
  const E = eng(); const s = E.newGame(T0);
  for (const k of Object.keys(E.TALENTOS)) s.skills[k] = E.TALENTOS[k].max;
  s.skills.maestria = 5;
  s.stars = E.starsSpent(s) + 3; // a Maestria 6 custa 6
  assert.equal(E.avisosAbas(s).progresso, false);
  assert.equal(E.podeGastarEstrelas(s), false);
  s.stars += 3;
  assert.equal(E.podeGastarEstrelas(s), true);
});

test('revisão 4b: save editado com Maestria infinita é limitado', () => {
  const E = eng(); const s = E.newGame(T0);
  for (const k of Object.keys(E.TALENTOS)) s.skills[k] = E.TALENTOS[k].max;
  const o = JSON.parse(E.serialize(s)); o.skills.maestria = 1e300;
  const r = E.deserialize(JSON.stringify(o), T0);
  assert.ok(Number.isFinite(r.skills.maestria) && r.skills.maestria <= 10000);
});
