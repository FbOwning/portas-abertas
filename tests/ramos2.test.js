// Atualização 2 — ramos novos e datas especiais. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const meio = () => 0.5;
function engine(rng = meio, config = CONFIG) { return createEngine(config, rng); }

test('ramos novos: Mercadinho na 1ª venda, Loja de roupas na 6ª', () => {
  const E = engine(); const s = E.newGame(T0);
  s.wins = 0; assert.equal(E.ramoLiberado(s, 'mercadinho'), false);
  s.wins = 1; assert.equal(E.ramoLiberado(s, 'mercadinho'), true); assert.equal(E.ramoLiberado(s, 'padaria'), true);
  s.wins = 5; assert.equal(E.ramoLiberado(s, 'roupas'), false);
  s.wins = 6; assert.equal(E.ramoLiberado(s, 'roupas'), true);
});

test('mercadinho: prateleira com o dobro da capacidade', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  assert.equal(E.shelfCapacity(s), 2 * CONFIG.prateleira.capacidade);
  assert.equal(s.prateleira, 2 * CONFIG.prateleira.capacidade);
  const l = E.newGame(T0); assert.equal(E.shelfCapacity(l), CONFIG.prateleira.capacidade);
});

test('ramos novos: nomes do dado e itens de encomenda próprios', () => {
  const E = engine(Math.random);
  for (const r of ['mercadinho', 'roupas']) {
    const R = CONFIG.nomes.porRamo[r];
    assert.ok(R && R.tipos.length && R.estilos.length && R.especiais.length);
    assert.ok(R.tipos.length * (R.estilos.length + CONFIG.nomes.donos.length) + R.especiais.length >= 80);
    assert.ok(CONFIG.encomendas.itens[r]);
    for (let i = 0; i < 50; i++) {
      const n = E.storeNameIdea(r);
      assert.ok(n.length > 0 && n.length <= CONFIG.nomeLoja.maximoLetras);
    }
  }
});

test('save antigo com 7 lojas na Farmácia carrega e vê os ramos novos', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'farmacia', wins: 7 });
  delete s.peca; // save de antes da atualização
  const s2 = E.deserialize(JSON.stringify(s), T0 + 1000);
  assert.equal(s2.ramo, 'farmacia');
  assert.ok(E.ramoLiberado(s2, 'mercadinho') && E.ramoLiberado(s2, 'roupas'));
});

// ---------------- Datas especiais (Loja de roupas) ----------------
test('datas reais', () => {
  const E = engine(); const d = (a, m, dia) => new Date(a, m - 1, dia, 12);
  assert.equal(E.realSpecialDate(d(2026, 5, 10)), 'Dia das Mães');   // 2º domingo de maio
  assert.equal(E.realSpecialDate(d(2026, 5, 3)), null);
  assert.equal(E.realSpecialDate(d(2026, 6, 12)), 'Dia dos Namorados');
  assert.equal(E.realSpecialDate(d(2026, 8, 9)), 'Dia dos Pais');     // 2º domingo de agosto
  assert.equal(E.realSpecialDate(d(2026, 11, 27)), 'Black Friday');  // última sexta de novembro
  assert.equal(E.realSpecialDate(d(2026, 11, 20)), null);
  assert.equal(E.realSpecialDate(d(2026, 12, 18)), 'Natal');
  assert.equal(E.realSpecialDate(d(2026, 12, 24)), 'Natal');
  assert.equal(E.realSpecialDate(d(2026, 12, 25)), null);
  assert.equal(E.realSpecialDate(d(2027, 5, 9)), 'Dia das Mães');
});

test('data especial só na Loja de roupas', () => {
  for (const ramo of ['loja', 'padaria', 'mercadinho', 'farmacia', 'pizzaria']) {
    const E = engine(Math.random); const s = E.newGame(T0, { ramo, wins: 7 });
    for (let i = 0; i < 300; i++) assert.notEqual(E.pickEvent(s), 'dataEspecial');
  }
  const E = engine(Math.random); const s = E.newGame(T0, { ramo: 'roupas', wins: 7 });
  let n = 0; for (let i = 0; i < 300; i++) if (E.pickEvent(s) === 'dataEspecial') n++;
  assert.ok(n > 60, 'aparece mais que os outros eventos');
});

test('data especial: nome sorteado; numa data real vale mais', () => {
  const D = CONFIG.eventos.tipos.dataEspecial;
  // rng sempre perto de 0: o sorteio cai no primeiro tipo com peso; forçamos o tipo pelo estado
  const E = engine(); const s = E.newGame(T0, { ramo: 'roupas', wins: 6 });
  const base = E.clientsPerMin(s);
  const comum = new Date(2026, 4, 5, 12).getTime(), maes = new Date(2026, 4, 10, 12).getTime();
  s.lastTick = comum; s.event = E.makeSpecialEvent(s, comum);
  assert.equal(s.event.type, 'dataEspecial'); assert.ok(D.nomes.includes(s.event.nome)); assert.equal(s.event.real, null);
  assert.ok(Math.abs(E.clientsPerMin(s) / base - D.clientes) < 1e-9);
  s.lastTick = maes; s.event = E.makeSpecialEvent(s, maes);
  assert.equal(s.event.real, 'Dia das Mães');
  assert.ok(Math.abs(E.clientsPerMin(s) / base - D.dataReal.clientes) < 1e-9);
});

test('mercadinho: cada cliente tira 2 itens da prateleira (carrinho) e paga o mesmo', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  const c = E.rollCustomer(s), valor = c.valor, cheio = s.prateleira;
  assert.equal(E.takeForCustomer(s, c), 'pegou');
  assert.equal(s.prateleira, cheio - CONFIG.ramos.mercadinho.itensPorCliente);
  assert.equal(c.valor, valor);
  const l = E.newGame(T0); const cl = E.rollCustomer(l), cheioL = l.prateleira;
  E.takeForCustomer(l, cl); assert.equal(l.prateleira, cheioL - 1);
});
