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
