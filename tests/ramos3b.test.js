// Atualização 3b — Sorveteria e Pet shop. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
const naHora = (h) => { const d = new Date(T0); d.setHours(h, 0, 0, 0); return d.getTime(); };

test('3b: Sorveteria libera na 2ª venda e Pet shop na 3ª', () => {
  const E = eng(); const s = E.newGame(T0);
  s.wins = 1; assert.equal(E.ramoLiberado(s, 'sorveteria'), false); assert.equal(E.ramoLiberado(s, 'petshop'), false);
  s.wins = 2; assert.equal(E.ramoLiberado(s, 'sorveteria'), true); assert.equal(E.ramoLiberado(s, 'petshop'), false);
  s.wins = 3; assert.equal(E.ramoLiberado(s, 'petshop'), true);
  assert.equal(CONFIG.ramos.oficina.lojasVendidasParaLiberar, 2);
  assert.equal(CONFIG.ramos.salao.lojasVendidasParaLiberar, 3);
});

test('3b: pico da Sorveteria pela hora do celular', () => {
  const E = eng(); const s = E.newGame(T0); s.ramo = 'sorveteria';
  assert.equal(E.ramoHourFactor(s, naHora(14)), 1.6);
  assert.equal(E.ramoHourFactor(s, naHora(23)), 0.5);
  assert.equal(E.ramoHourFactor(s, naHora(3)), 0.5);
  assert.equal(E.ramoHourFactor(s, naHora(9)), 0.8);
});

test('3b: a Chuva pesa mais na Sorveteria', () => {
  const E = eng(); const s = E.newGame(T0);
  s.event = { type: 'chuva', until: T0 + 60000 };
  assert.equal(E.eventEffect(s, 'clientes'), 0.5);
  s.ramo = 'sorveteria';
  assert.equal(E.eventEffect(s, 'clientes'), CONFIG.ramos.sorveteria.chuvaClientes);
  s.event = { type: 'feriado', until: T0 + 60000 };
  assert.equal(E.eventEffect(s, 'clientes'), 1.6, 'outros eventos não mudam');
});

test('3b: banho do Pet shop entra no caixa, sem tirar da prateleira, e não na crise', () => {
  const E = eng(); const s = E.newGame(T0, { ramo: 'petshop', wins: 3 });
  s.peca.pedeAte = T0 + 10000;
  const prat = s.prateleira, caixa = s.cash;
  const r = E.tapPiece(s);
  assert.equal(r.ok, true); assert.ok(r.venda > 0);
  assert.ok(s.cash > caixa); assert.equal(s.prateleira, prat);
  const s2 = E.newGame(T0, { ramo: 'petshop', wins: 3 });
  s2.peca.pedeAte = T0 + 10000; s2.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.tapPiece(s2).ok, false);
});

test('3b: melhorias das peças novas só no ramo delas', () => {
  const E = eng();
  const sv = E.newGame(T0, { ramo: 'sorveteria', wins: 2 }), ps = E.newGame(T0, { ramo: 'petshop', wins: 3 });
  assert.ok(E.upgradesForRamo(sv).includes('freezerMaior')); assert.ok(!E.upgradesForRamo(sv).includes('secadorPotente'));
  assert.ok(E.upgradesForRamo(ps).includes('secadorPotente')); assert.ok(!E.upgradesForRamo(ps).includes('freezerMaior'));
});

test('3b: nomes do dado e itens de encomenda dos ramos novos', () => {
  const E = createEngine(CONFIG, Math.random);
  for (const r of ['sorveteria', 'petshop']) {
    const N = CONFIG.nomes.porRamo[r];
    assert.ok(N.tipos.length >= 4 && N.estilos.length >= 10 && N.especiais.length >= 6, r);
    for (let i = 0; i < 20; i++) {
      const n = E.storeNameIdea(r);
      assert.ok(N.especiais.includes(n) || N.tipos.some((t) => n.startsWith(t)), n);
    }
    assert.ok(CONFIG.encomendas.itens[r], r);
  }
});

test('3b: save antigo com 4 lojas vendidas vende para a Sorveteria', () => {
  const E = eng(); const o = JSON.parse(E.serialize(E.newGame(T0, { wins: 4 })));
  const s = E.deserialize(JSON.stringify(o), T0);
  s.earnedThisRun = 1e13;
  const n = E.sellStore(s, T0 + 1000, 'sorveteria');
  assert.equal(n.ramo, 'sorveteria');
  assert.ok(E.pieceOf(n) && E.pieceOf(n).id === 'sabores');
});

test('3b: Chuva na Sorveteria desconta a encomenda pela chuva mais forte do ramo', () => {
  const E = eng(); const s = E.newGame(T0); s.ramo = 'sorveteria';
  s.order = { status: 'ativa', meta: 100, feitos: 0, ritmo: 10, ate: T0 + 150000, item: 'x' };
  s.event = { type: 'chuva', until: T0 + 60000 };
  for (let t = 1; t <= 60; t++) E.advance(s, T0 + t * 1000);
  // 60 s de chuva, 10 clientes/min, a Sorveteria perde 70%: desconto 7
  assert.ok(Math.abs(s.order.desconto - 10 * (1 - CONFIG.ramos.sorveteria.chuvaClientes)) < 0.3, String(s.order.desconto));
});

test('3b: explicação da Banheira fala de banho, não de moto', () => {
  const { efeitoToque } = require('../faq.js');
  const t = (r) => efeitoToque(CONFIG.ramos[r].peca.toque.bonus, CONFIG.ramos[r].peca);
  assert.match(t('petshop'), /banho/); assert.doesNotMatch(t('petshop'), /moto/);
  assert.match(t('pizzaria'), /moto/);
});
