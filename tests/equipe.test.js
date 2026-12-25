const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1.8e12, MIN = 60000;
const novo = () => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(T0, { run: 4, wins: 3 });
  s.tutorialDone = true; s.cash = 1e9; s.ramo = 'loja';
  s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12;
  for (const k of ['caixa', 'vendedor', 'estoquista']) assert.ok(E.hire(s, k));
  return { E, s };
};
const perto = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${m || ''} ${a} ≠ ${b}`);
const atender = (E, s, min, vip = false) => E.receivePurchase(s, { valor: 1, vip, grupo: Math.round(E.clientsPerMin(s) * min) });

test('contratado começa no nível 1, cheio de energia, e rende o mesmo de antes', () => {
  const { E, s } = novo();
  const f = E.staffInfo(s, 'caixa');
  assert.equal(f.nivel, 1); assert.equal(f.energia, 1); assert.equal(f.cansado, false); perto(f.rende, 1);
  assert.equal(E.staffInfo(s, 'gerente'), null);
});

test('cobrar sobe Caixa e Vendedora no ritmo da loja; VIP vale 5 só para a Vendedora', () => {
  const { E, s } = novo();
  atender(E, s, 10);
  assert.ok(Math.abs(s.equipe.caixa.xp - 10) < 0.5, String(s.equipe.caixa.xp));
  assert.ok(Math.abs(s.equipe.vendedor.xp - 10) < 0.5);
  assert.equal(s.equipe.estoquista.xp, 0);
  const v = s.equipe.vendedor.xp, c = s.equipe.caixa.xp;
  E.receivePurchase(s, { valor: 1, vip: true });
  perto((s.equipe.vendedor.xp - v) / (s.equipe.caixa.xp - c), C.equipe.vipVale);
});

test('cada nível soma 5% do bônus base e para no 5; salário não muda', () => {
  const { E, s } = novo();
  const sal = E.expensesPerMin(s), cli = E.clientsPerMin(s), ven = E.salesPerMin(s), gasto = E.spendRange(s).min;
  C.equipe.niveisMin.forEach((m, i) => { s.equipe.caixa.xp = m - 0.01; assert.equal(E.staffInfo(s, 'caixa').nivel, i + 1); s.equipe.caixa.xp = m; assert.equal(E.staffInfo(s, 'caixa').nivel, i + 2); });
  for (const k of ['caixa', 'vendedor', 'estoquista']) s.equipe[k].xp = 9999;
  assert.equal(E.staffInfo(s, 'caixa').nivel, 5);
  assert.equal(E.staffInfo(s, 'caixa').progresso, 1);
  perto(E.clientsPerMin(s) / cli, 1.30 / 1.25, 'clientes');
  perto(E.spendRange(s).min / gasto, 1.30 / 1.25, 'gasto');
  perto(E.salesPerMin(s) / ven, 1.36 / 1.30, 'vendas');
  const fixaDepois = E.expensesPerMin(s);
  assert.ok(fixaDepois >= sal);
});

test('energia cai com o movimento, 2× no Frenesi, e cansado rende metade', () => {
  const { E, s } = novo();
  atender(E, s, 7);
  assert.ok(Math.abs(s.equipe.caixa.energia - (1 - 7 / C.equipe.energiaMin)) < 0.02);
  const cheio = E.clientsPerMin(s);
  s.equipe.caixa.energia = 0.2;
  assert.equal(E.staffInfo(s, 'caixa').cansado, true);
  perto(E.clientsPerMin(s) / cheio, 1.125 / 1.25);
  s.equipe.caixa.energia = 1;
  s.frenzy.until = s.lastTick + 1e6;
  atender(E, s, 7);
  assert.ok(Math.abs(s.equipe.caixa.energia - (1 - 14 / C.equipe.energiaMin)) < 0.03, String(s.equipe.caixa.energia));
  atender(E, s, 500);
  assert.equal(s.equipe.caixa.energia, 0);
});

test('Estoquista: repor dá experiência, nível repõe mais rápido e cansado mais devagar que descansado', () => {
  const reposto = (f) => { const { E, s } = novo(); s.upgrades.estoque = 10; f(s); s.prateleira = 0; for (let i = 0; i < 12; i++) E.advance(s, s.lastTick + 1000); return { n: s.prateleira, xp: s.equipe.estoquista.xp }; };
  const n1 = reposto(() => {}), n5 = reposto((s) => { s.equipe.estoquista.xp = 9999; }), canso = reposto((s) => { s.equipe.estoquista.energia = 0; });
  assert.ok(n1.xp > 0);
  assert.ok(n5.n >= n1.n * 1.5, `${n5.n} × ${n1.n}`);
  assert.ok(canso.n < n1.n && canso.n > 0);
});

test('cafezinho: +50%, espera 10 min por pessoa, não dá com energia cheia', () => {
  const { E, s } = novo();
  assert.equal(E.darCafe(s, 'caixa'), false);
  s.equipe.caixa.energia = 0.1;
  assert.ok(E.darCafe(s, 'caixa'));
  perto(s.equipe.caixa.energia, 0.6);
  assert.equal(E.darCafe(s, 'caixa'), false);
  assert.equal(E.staffInfo(s, 'caixa').cafeEmMs, C.equipe.cafeEsperaMin * MIN);
  s.lastTick += C.equipe.cafeEsperaMin * MIN;
  assert.ok(E.darCafe(s, 'caixa'));
  assert.equal(s.equipe.caixa.energia, 1);
  assert.equal(E.darCafe(s, 'gerente'), false);
});

test('bolinha da Equipe só com alguém cansado e café pronto', () => {
  const { E, s } = novo();
  assert.equal(E.avisosAbas(s).equipe, false);
  s.equipe.vendedor.energia = 0.1;
  assert.equal(E.avisosAbas(s).equipe, true);
  s.equipe.vendedor.cafeEm = s.lastTick + 1000;
  assert.equal(E.avisosAbas(s).equipe, false);
});

test('jogo fechado: descansa, não cansa, aprende a 1/4 e avisa quem subiu', () => {
  const { E, s } = novo();
  s.equipe.caixa.energia = 0; s.equipe.vendedor.energia = 0;
  const r = E.advance(s, T0 + 15 * MIN);
  perto(s.equipe.caixa.energia, 0.5);
  perto(s.equipe.caixa.xp, 15 * C.equipe.foraConta);
  assert.deepEqual(r.equipeSubiu, []);
  const r2 = E.advance(s, s.lastTick + 60 * MIN);
  assert.equal(s.equipe.caixa.energia, 1);
  assert.deepEqual(r2.equipeSubiu.map((x) => [x.k, x.nivel]), [['caixa', 2], ['vendedor', 2], ['estoquista', 2]]);
});

test('jogo fechado rende igual com a equipe cansada ou não', () => {
  const vendas = (e) => { const { E, s } = novo(); for (const k in s.equipe) s.equipe[k].energia = e; return E.advance(s, T0 + 60 * MIN).sales; };
  perto(vendas(0), vendas(1));
});

test('dispensar, vender a loja e recomeçar zeram; saves antigos e estragados viram nível 1', () => {
  const { E, s } = novo();
  s.equipe.caixa.xp = 200;
  assert.ok(E.dismiss(s, 'caixa'));
  assert.equal(s.equipe.caixa, undefined);
  E.hire(s, 'caixa');
  assert.equal(E.staffInfo(s, 'caixa').nivel, 1);
  assert.deepEqual(E.restart(s, T0 + 1).equipe, {});
  const o = JSON.parse(E.serialize(s)); delete o.equipe;
  const a = E.deserialize(JSON.stringify(o), T0);
  assert.equal(E.staffInfo(a, 'vendedor').nivel, 1); assert.equal(E.staffInfo(a, 'vendedor').energia, 1);
  o.equipe = { caixa: { xp: 'x', energia: 9, cafeEm: 1e99 }, vendedor: null, gerente: { xp: 5 }, estoquista: { xp: 50, energia: 0.4, cafeEm: 0 } };
  const b = E.deserialize(JSON.stringify(o), T0);
  assert.deepEqual(Object.keys(b.equipe).sort(), ['caixa', 'estoquista', 'vendedor']);
  assert.equal(b.equipe.caixa.xp, 0); assert.equal(b.equipe.caixa.energia, 1);
  assert.ok(E.staffInfo(b, 'caixa').cafeEmMs <= C.equipe.cafeEsperaMin * MIN);
  assert.equal(b.equipe.estoquista.xp, 50); assert.equal(E.staffInfo(b, 'estoquista').nivel, 3);
});
