const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1.8e12;
const novo = (wins = 6) => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(T0, { run: wins + 1, wins });
  s.tutorialDone = true; s.cash = 1e15; s.ramo = 'loja';
  return { E, s };
};

test('preço do boost = minutos de vendas da loja', () => {
  const { E, s } = novo();
  for (const k of Object.keys(C.boosts)) {
    const esperado = E.baseSalesPerMin(s) * C.boosts[k].custoMin;
    assert.ok(Math.abs(E.boostCost(s, k) - esperado) <= Math.max(1, esperado * 0.01), k);
  }
});

test('compra desconta o caixa e não recompra enquanto ligado', () => {
  const { E, s } = novo();
  const antes = s.cash, preco = E.boostCost(s, 'panfletagem');
  assert.ok(E.buyBoost(s, 'panfletagem', T0));
  assert.equal(s.cash, antes - preco);
  assert.ok(E.boostAtivo(s, 'panfletagem'));
  assert.equal(E.canBuyBoost(s, 'panfletagem'), false);
  assert.ok(E.canBuyBoost(s, 'vip'), 'tipo diferente pode junto');
});

test('sem dinheiro, na crise ou falido não compra', () => {
  const { E, s } = novo();
  s.cash = 0; assert.equal(E.canBuyBoost(s, 'vip'), false);
  s.cash = 1e15; s.crisis = { used: {} }; assert.equal(E.canBuyBoost(s, 'vip'), false);
  s.crisis = null; s.bankrupt = true; assert.equal(E.canBuyBoost(s, 'vip'), false);
});

test('panfletagem: +50% de clientes e de vendas por 10 min', () => {
  const { E, s } = novo();
  const cli = E.clientsPerMin(s), ven = E.salesPerMin(s);
  E.buyBoost(s, 'panfletagem', T0);
  assert.ok(Math.abs(E.clientsPerMin(s) / cli - 1.5) < 1e-9);
  assert.ok(Math.abs(E.salesPerMin(s) / ven - 1.5) < 1e-9);
  s.lastTick = T0 + 10 * 60000 + 1;
  assert.equal(E.boostAtivo(s, 'panfletagem'), false);
});

test('noite VIP: chance em dobro, respeitando o teto de 90%', () => {
  const { E, s } = novo();
  const v = E.vipChance(s);
  E.buyBoost(s, 'vip', T0);
  assert.ok(Math.abs(E.vipChance(s) - Math.min(0.9, v * 2)) < 1e-9);
  s.upgrades.atendimento = 300;
  assert.ok(E.vipChance(s) <= 0.9);
});

test('turno da noite: +3 h fora, gasto na próxima saída', () => {
  const { E, s } = novo();
  const h = E.maxOfflineHours(s);
  E.buyBoost(s, 'turno', T0);
  assert.equal(E.maxOfflineHours(s), h + 3);
  assert.equal(E.canBuyBoost(s, 'turno'), false);
  E.advance(s, T0 + 5000); // jogo aberto: não gasta
  assert.ok(s.boosts.turno);
  const r = E.advance(s, T0 + 5000 + 24 * 3600000);
  assert.equal(r.simulatedMs, (h + 3) * 3600000);
  assert.ok(!s.boosts.turno);
  assert.equal(E.maxOfflineHours(s), h);
});

test('seguro: nenhum problema novo por 30 min', () => {
  const { E, s } = novo();
  s.nextProblemAt = T0 + 60000;
  E.buyBoost(s, 'seguro', T0);
  assert.ok(s.nextProblemAt >= T0 + 30 * 60000);
  const antes = s.problems.length;
  for (let t = T0 + 1000; t < T0 + 29 * 60000; t += 1000) E.advance(s, t);
  assert.equal(s.problems.length, antes);
});

test('sair do jogo desliga panfletagem e noite VIP', () => {
  const { E, s } = novo();
  E.buyBoost(s, 'panfletagem', T0); E.buyBoost(s, 'vip', T0);
  E.advance(s, T0 + 2 * 3600000);
  assert.equal(E.boostAtivo(s, 'panfletagem'), false);
  assert.equal(E.boostAtivo(s, 'vip'), false);
});

test('vender a loja zera os boosts; save guarda e limpa lixo', () => {
  const { E, s } = novo();
  E.buyBoost(s, 'seguro', T0); E.buyBoost(s, 'turno', T0);
  const s2 = E.deserialize(E.serialize(s), T0);
  assert.ok(E.boostAtivo(s2, 'seguro')); assert.ok(s2.boosts.turno);
  const lixo = JSON.parse(E.serialize(s)); lixo.boosts = { vip: 'x', panfletagem: 1e20, foo: 3, turno: 'sim' };
  const s3 = E.deserialize(JSON.stringify(lixo), T0);
  assert.deepEqual(Object.keys(s3.boosts).sort(), ['compras', 'panfletagem', 'seguro', 'turno', 'vip']);
  assert.equal(s3.boosts.vip, 0); assert.equal(s3.boosts.turno, true);
  assert.ok(s3.boosts.panfletagem <= T0 + C.boosts.panfletagem.minutos * 60000);
  const nova = E.newGame(T0, { run: 2 });
  assert.equal(E.boostAtivo(nova, 'seguro'), false); assert.ok(!nova.boosts.turno);
});

test('cada compra do mesmo boost na loja deixa o próximo 1,5× mais caro; a loja nova volta ao preço base', () => {
  const { E, s } = novo();
  const p0 = E.boostCost(s, 'seguro');
  E.buyBoost(s, 'seguro', T0);
  s.lastTick = T0 + 31 * 60000;
  assert.ok(Math.abs(E.boostCost(s, 'seguro') - p0 * 1.5) <= 2);
  assert.equal(E.boostCost(s, 'vip'), Math.max(100, Math.round(E.baseSalesPerMin(s) * C.boosts.vip.custoMin)));
  const s2 = E.deserialize(E.serialize(s), s.lastTick);
  assert.equal(s2.boosts.compras.seguro, 1);
  assert.equal(E.newGame(T0, { run: 2 }).boosts.compras.seguro, undefined);
});
