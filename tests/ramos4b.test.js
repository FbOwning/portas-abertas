// Atualização 4b: ☕ Cafeteria e 🎮 Loja de games. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
const naHora = (h) => { const d = new Date(T0); d.setHours(h, 0, 0, 0); return d.getTime(); };

test('4b: Cafeteria libera na 4ª venda e Loja de games na 7ª', () => {
  const E = eng(); const s = E.newGame(T0);
  s.wins = 3; assert.equal(E.ramoLiberado(s, 'cafeteria'), false);
  s.wins = 4; assert.equal(E.ramoLiberado(s, 'cafeteria'), true); assert.equal(E.ramoLiberado(s, 'games'), false);
  s.wins = 7; assert.equal(E.ramoLiberado(s, 'games'), true);
});

test('4b: pico da Cafeteria de manhã', () => {
  const E = eng(); const s = E.newGame(T0); s.ramo = 'cafeteria';
  assert.equal(E.ramoHourFactor(s, naHora(8)), 1.7);
  assert.equal(E.ramoHourFactor(s, naHora(14)), 1);
  assert.equal(E.ramoHourFactor(s, naHora(22)), 0.6);
  assert.equal(E.ramoHourFactor(s, naHora(3)), 0.6);
});

test('4b: a Chuva traz clientes na Cafeteria e não mexe na encomenda', () => {
  const E = eng(); const s = E.newGame(T0); s.ramo = 'cafeteria';
  s.event = { type: 'chuva', until: T0 + 60000 };
  assert.equal(E.eventEffect(s, 'clientes'), 1.2);
  s.order = { status: 'ativa', meta: 20, feitos: 0, ritmo: 10, ate: T0 + 150000, item: 'x' };
  for (let t = 1; t <= 60; t++) E.advance(s, T0 + t * 1000);
  assert.ok(!(s.order.desconto > 0));
  assert.equal(E.orderMeta(s, s.order), 20);
});

test('4b: espresso faz entrar 2 clientes; fliperama faz o próximo pagar +80%', () => {
  const E = eng();
  const c = E.newGame(T0, { ramo: 'cafeteria', wins: 4 }); c.peca.pedeAte = T0 + 10000;
  assert.equal(E.tapPiece(c).clientesNovos, 2);
  const g = E.newGame(T0, { ramo: 'games', wins: 7 }); g.peca.pedeAte = T0 + 10000;
  E.tapPiece(g);
  assert.ok(Math.abs(g.peca.bonus.gasto - 1.8) < 1e-9); assert.equal(g.peca.bonus.restam, 1);
});

test('4b: VIP 2× mais comum na Loja de games', () => {
  const E = eng(); const a = E.newGame(T0), b = E.newGame(T0, { ramo: 'games', wins: 7 });
  assert.ok(Math.abs(E.vipChance(b) - 2 * E.vipChance(a)) < 1e-9);
});

test('4b: evento Lançamento só na Loja de games', () => {
  const vistos = (ramo) => {
    const E = createEngine(CONFIG, Math.random); const s = E.newGame(T0); s.ramo = ramo;
    const v = new Set(); for (let i = 0; i < 400; i++) v.add(E.pickEvent(s, T0)); return v;
  };
  assert.ok(vistos('games').has('lancamento'));
  assert.ok(!vistos('cafeteria').has('lancamento'));
  assert.ok(!vistos('loja').has('lancamento'));
});

test('4b: melhorias, nomes do dado e itens de encomenda', () => {
  const E = createEngine(CONFIG, Math.random);
  const c = E.newGame(T0, { ramo: 'cafeteria', wins: 4 }), g = E.newGame(T0, { ramo: 'games', wins: 7 });
  assert.ok(E.upgradesForRamo(c).includes('moedorProfissional')); assert.ok(!E.upgradesForRamo(c).includes('fliperamaTurbo'));
  assert.ok(E.upgradesForRamo(g).includes('fliperamaTurbo')); assert.ok(!E.upgradesForRamo(g).includes('moedorProfissional'));
  for (const r of ['cafeteria', 'games']) {
    const N = CONFIG.nomes.porRamo[r];
    assert.ok(N.tipos.length >= 4 && N.estilos.length >= 10 && N.especiais.length >= 6, r);
    for (let i = 0; i < 20; i++) { const n = E.storeNameIdea(r); assert.ok(N.especiais.includes(n) || N.tipos.some((t) => n.startsWith(t)), n); }
    assert.ok(CONFIG.encomendas.itens[r], r);
  }
});

test('4b: save antigo com 8 lojas vendidas vende para a Loja de games', () => {
  const E = eng(); const s = E.deserialize(E.serialize(E.newGame(T0, { wins: 8 })), T0);
  s.earnedThisRun = 1e15;
  const n = E.sellStore(s, T0 + 1000, 'games');
  assert.equal(n.ramo, 'games'); assert.equal(E.pieceOf(n).id, 'fliperama');
});
