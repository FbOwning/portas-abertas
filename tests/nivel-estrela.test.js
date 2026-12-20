const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

const novo = (wins = 6) => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(Date.now(), { run: wins + 1, wins });
  s.tutorialDone = true; s.cash = 1e15; s.ramo = 'loja';
  return { E, s };
};
const max = (k) => C.melhorias[k].nivelMaximo;
const tudoNoMaximo = (E, s) => { for (const k of E.upgradesForRamo(s)) s.upgrades[k] = max(k); };

test('preço do ⭐: 2,2× o último nível normal e 2,2× o ⭐ anterior', () => {
  const { E, s } = novo();
  s.upgrades.megafone = max('megafone') - 1;
  const ultimo = E.upgradeCost(s, 'megafone');
  s.upgrades.megafone = max('megafone');
  const e1 = E.upgradeCost(s, 'megafone');
  assert.ok(Math.abs(e1 - ultimo * 2.2) <= 3, `${e1} vs ${ultimo * 2.2}`);
  s.upgrades.megafone = max('megafone') + 1;
  assert.ok(Math.abs(E.upgradeCost(s, 'megafone') - e1 * 2.2) <= 2);
});

test('dá para comprar acima do máximo e conta os ⭐', () => {
  const { E, s } = novo();
  s.upgrades.estoque = max('estoque');
  assert.equal(E.estrelas(s, 'estoque'), 0);
  assert.ok(E.canBuy(s, 'estoque'));
  assert.ok(E.buyUpgrade(s, 'estoque'));
  assert.equal(s.upgrades.estoque, max('estoque') + 1);
  assert.equal(E.estrelas(s, 'estoque'), 1);
});

test('efeito do ⭐ é metade, só nas partes que crescem', () => {
  const { E, s } = novo();
  s.upgrades.estoque = 12;
  assert.ok(Math.abs(E.nivelEfeito(s, 'estoque', 'bonusVendas') - (10 * 0.15 + 2 * 0.075)) < 1e-9);
  const cap10 = (() => { s.upgrades.estoque = 10; return E.shelfCapacity(s); })();
  s.upgrades.estoque = 12;
  assert.equal(E.shelfCapacity(s), cap10, 'a prateleira não cresce no ⭐');
  s.upgrades.divulgacao = 13;
  assert.ok(Math.abs(E.nivelEfeito(s, 'divulgacao', 'maisClientes') - (10 * 0.15 + 3 * 0.075)) < 1e-9);
});

test('o que tem limite para no máximo', () => {
  const { E, s } = novo();
  s.upgrades.atendimento = 10; const vip10 = E.vipChance(s);
  s.upgrades.atendimento = 13; assert.equal(E.vipChance(s), vip10);
  assert.ok(E.nivelEfeito(s, 'atendimento', 'gastoClientes') > 10 * 0.2);
  s.upgrades.contador = 5; const m5 = E.nivelEfeito(s, 'contador', 'multasMenores');
  s.upgrades.contador = 45; assert.equal(E.nivelEfeito(s, 'contador', 'multasMenores'), m5);
  const piso = (() => { const e = E.expensesPerMin(s); return e; })();
  s.upgrades.contador = 200; assert.equal(E.expensesPerMin(s), piso, 'despesa não passa do piso');
  s.upgrades.megafone = 5; const d5 = E.frenzyDurationMs(s), r5 = E.frenzyCooldownMs(s);
  s.upgrades.megafone = 7;
  assert.equal(E.frenzyDurationMs(s) - d5, 2 * 3000);
  assert.equal(E.frenzyCooldownMs(s), r5);
  s.upgrades.lojaOnline = 8; const h8 = E.maxOfflineHours ? E.maxOfflineHours(s) : null;
  s.upgrades.lojaOnline = 11; if (h8 != null) assert.equal(E.maxOfflineHours(s), h8);
});

test('save guarda o nível ⭐ e limita número absurdo', () => {
  const { E, s } = novo();
  s.upgrades.megafone = 14;
  assert.equal(E.deserialize(E.serialize(s), Date.now()).upgrades.megafone, 14);
  s.upgrades.megafone = 1e9;
  assert.ok(E.deserialize(E.serialize(s), Date.now()).upgrades.megafone <= max('megafone') + 200);
});

test('botão rápido com tudo no máximo escolhe um ⭐', () => {
  const { E, s } = novo();
  tudoNoMaximo(E, s);
  for (const modo of ['melhor', 'barato']) {
    const b = E.bestUpgrade(s, modo);
    assert.ok(b && b.key, modo);
    assert.ok(b.nivel > max(b.key), modo);
  }
});

test('Começo forte não corta níveis ⭐ do estoque', () => {
  const { E, s } = novo();
  s.upgrades.estoque = 12; s.startGranted = { caixa: 0, estoque: 0 };
  s.skills = { capital: 2 }; s.stars = 50;
  assert.ok(E.buySkill(s, 'estoqueCheio'));
  assert.equal(s.upgrades.estoque, 12);
});
