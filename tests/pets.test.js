// Atualização 3a — pets, alfa e Faísca. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const cfg = (mexe) => { const C = JSON.parse(JSON.stringify(CONFIG)); if (mexe) mexe(C); return C; };
const eng = (C, rng) => createEngine(C || CONFIG, rng || Math.random);

test('pets: save novo vem com gato e preferências desligadas', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(s.settings.pet, 'gato');
  assert.equal(s.settings.petNome, '');
  assert.equal(s.settings.escuro, false);
  assert.equal(s.settings.letraMaior, false);
  assert.equal(s.settings.menosAnimacao, false);
  assert.ok(!s.alfa);
});

test('alfa: sem data marca; depois da data não marca; marcado nunca perde', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(E.markAlfa(s, '2027-05-01'), true);
  assert.equal(s.alfa, true);
  const E2 = eng(cfg((C) => { C.alfa.ate = '2026-12-31'; }));
  const s2 = E2.newGame(T0);
  assert.equal(E2.markAlfa(s2, '2027-01-02'), false);
  assert.ok(!s2.alfa);
  assert.equal(E2.markAlfa(s2, '2026-12-31'), true);
  E2.markAlfa(s2, '2027-03-01');
  assert.equal(s2.alfa, true);
});

test('pets: Faísca só para o alfa', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.ok(!E.petOptions(s).includes('faisca'));
  assert.ok(E.petOptions(s).includes('nenhum'));
  assert.equal(E.setPet(s, 'faisca'), false);
  assert.equal(s.settings.pet, 'gato');
  E.markAlfa(s, '2026-12-11');
  assert.ok(E.petOptions(s).includes('faisca'));
  assert.equal(E.setPet(s, 'faisca'), true);
  assert.equal(E.setPet(s, 'dinossauro'), false);
  assert.equal(E.setPet(s, 'nenhum'), true);
});

test('pets: alfa e pet sobrevivem à venda e ao save antigo', () => {
  const E = eng(); const s = E.newGame(T0);
  E.markAlfa(s, '2026-12-11'); E.setPet(s, 'cachorro'); E.setPetName(s, 'Thor');
  s.earnedThisRun = 1e12;
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(n.alfa, true); assert.equal(n.settings.pet, 'cachorro'); assert.equal(n.settings.petNome, 'Thor');
  const velho = JSON.parse(E.serialize(E.newGame(T0)));
  delete velho.settings.pet; delete velho.settings.petNome; delete velho.alfa;
  const d = E.deserialize(JSON.stringify(velho), T0);
  assert.equal(d.settings.pet, 'gato'); assert.ok(!d.alfa);
});

test('pets: save editado com Faísca sem alfa volta para o gato', () => {
  const E = eng(); const o = JSON.parse(E.serialize(E.newGame(T0)));
  o.settings.pet = 'faisca';
  assert.equal(E.deserialize(JSON.stringify(o), T0).settings.pet, 'gato');
  o.settings.pet = 'xyz';
  assert.equal(E.deserialize(JSON.stringify(o), T0).settings.pet, 'gato');
});

test('pets: dado e nome do pet', () => {
  const E = eng();
  for (const tipo of Object.keys(CONFIG.pets.tipos)) {
    assert.ok(CONFIG.pets.nomes[tipo].length >= 12, tipo);
    for (let i = 0; i < 20; i++) {
      const n = E.petNameIdea(tipo, 'Mingau');
      assert.ok(n && n !== 'Mingau' && n.length <= CONFIG.pets.maximoLetras, n);
    }
  }
  const s = E.newGame(T0);
  assert.equal(E.setPetName(s, '  <b>Mingau</b> do Bairro Grande Demais '), true);
  assert.ok(!/[<>]/.test(s.settings.petNome));
  assert.ok(s.settings.petNome.length <= CONFIG.pets.maximoLetras);
  assert.equal(E.setPetName(s, '   '), false);
});
