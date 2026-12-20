const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1.8e12, H = 3600000;
let sorte = 0.5;
const novo = (wins = 3) => {
  const E = createEngine(C, () => sorte);
  const s = E.newGame(T0, { run: wins + 1, wins });
  s.tutorialDone = true; s.cash = 1e9; s.ramo = 'loja';
  s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12;
  return { E, s };
};
const comProblema = (E, s, tipo = 'boleto') => { const p = E.makeProblem(s, s.lastTick, tipo); s.problems.push(p); return p; };

test('chance 20% e +5% por treino até 50%', () => {
  const { E, s } = novo();
  assert.equal(E.gerenteChance(s), 0.2);
  for (let i = 0; i < 6; i++) assert.ok(E.trainGerente(s), `treino ${i}`);
  assert.ok(Math.abs(E.gerenteChance(s) - 0.5) < 1e-9);
  assert.equal(E.treinoCost(s), null);
  assert.equal(E.canTrain(s), false);
  assert.equal(E.trainGerente(s), false);
});

test('preço do treino em minutos de vendas', () => {
  const { E, s } = novo();
  const base = E.baseSalesPerMin(s);
  assert.ok(Math.abs(E.treinoCost(s) - base * 30) <= 1);
  s.gerenteTreino = 3;
  assert.ok(Math.abs(E.treinoCost(s) - base * 240) <= 1);
});

test('só da 2ª loja', () => {
  assert.equal(novo(0).E.canHire(novo(0).s, 'gerente'), false);
  const { E, s } = novo(1);
  assert.ok(E.canHire(s, 'gerente'));
});

test('fechado: negocia com 50%', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const p = comProblema(E, s);
  s.lastTick = T0 + 30 * 60000; const custo = E.problemCost(s, p, 0.5).total; s.lastTick = T0; // pago 30 min depois de sair
  const antes = s.cash;
  sorte = 0;
  const r = E.advance(s, T0 + 2 * H);
  sorte = 0.5;
  assert.equal(s.problems.length, 0);
  assert.equal(r.gerente.negociados, 1);
  assert.equal(r.gerente.cheios, 0);
  const gastoNormal = r.expenses - r.sales; // o resto do caixa veio do movimento
  assert.ok(Math.abs((antes - s.cash) - custo - gastoNormal) < 1, `${antes - s.cash} vs ${custo}`);
});

test('fechado: falha paga cheio', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const p = comProblema(E, s, 'fiscal');
  const custo = E.problemCost(s, p, 0).total, antes = s.cash;
  sorte = 0.99;
  const r = E.advance(s, T0 + 2 * H);
  sorte = 0.5;
  assert.equal(r.gerente.cheios, 1);
  assert.ok(Math.abs((antes - s.cash) - custo - (r.expenses - r.sales)) < 1);
});

test('boleto aberto ao sair não protesta, mesmo 2 dias fora', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  comProblema(E, s);
  const r = E.advance(s, T0 + 48 * H);
  assert.ok(!r.protestos);
  assert.equal(s.problems.filter((p) => p.protestado).length, 0);
  assert.equal(s.problems.length, 0);
});

test('sem caixa não paga nem quebra a loja', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  comProblema(E, s, 'fiscal');
  s.cash = 0; s.staff = { gerente: true };
  s.upgrades.estoque = 0;
  E.advance(s, T0 + 31 * 60000);
  assert.equal(s.problems.length, 1);
});

test('com o jogo aberto ele não age', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  comProblema(E, s, 'fiscal');
  for (let t = T0 + 1000; t <= T0 + 40 * 60000; t += 1000) E.advance(s, t);
  assert.equal(s.problems.length, 1);
});

test('cobrador a caminho: não mexe', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const p = comProblema(E, s, 'calote');
  p.cobrador = { volta: T0 + 1e12 };
  const r = E.advance(s, T0 + 2 * H);
  assert.equal(s.problems.length, 1);
  assert.ok(!r.gerente);
});

test('venda zera o gerente e o treino (cada loja é uma loja); save limpa lixo', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente'); E.trainGerente(s); E.trainGerente(s);
  s.earnedThisRun = E.goal(s) + 1;
  const s2 = E.sellStore(s, T0, 'loja');
  assert.ok(s2);
  assert.ok(!s2.staff.gerente);
  assert.equal(s2.gerenteTreino, 0);
  assert.equal(E.deserialize(E.serialize(s), T0).gerenteTreino, 2, 'na mesma loja o treino continua');
  assert.equal(E.restart(s, T0).gerenteTreino, 0, 'falência também zera');
  const o = JSON.parse(E.serialize(s2));
  o.gerenteTreino = 'x'; assert.equal(E.deserialize(JSON.stringify(o), T0).gerenteTreino, 0);
  o.gerenteTreino = 99; assert.equal(E.deserialize(JSON.stringify(o), T0).gerenteTreino, 6);
  delete o.gerenteTreino; assert.equal(E.deserialize(JSON.stringify(o), T0).gerenteTreino, 0);
});

test('revisão 1: pagamento que zera o caixa não trava o tempo fora', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const a = comProblema(E, s, 'fiscal'); comProblema(E, s, 'calote');
  s.upgrades.estoque = 10; s.upgrades.divulgacao = 5; // vendas maiores que as despesas
  const net = E.salesPerMin(s) + E.networkPerMin(s) - E.expensesPerMin(s);
  assert.ok(net > 0);
  s.cash = E.problemCost(s, a, 0).total - net * C.gerente.esperaMin; // em 30 min o caixa chega exatamente no custo
  const r = E.advance(s, T0 + 2 * H); // antes: laço infinito
  assert.ok(r.elapsedMs > 0);
  assert.ok(s.cash >= 0);
});

test('revisão 2: boleto perto do protesto é pago mesmo numa saída curta', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const p = comProblema(E, s);
  p.createdAt = p.jurosDesde = T0 - (5 * 60 + 50) * 60000; // 5h50 de idade ao sair
  const r = E.advance(s, T0 + 20 * 60000);
  assert.ok(!r.protestos, 'não protesta');
  assert.equal(s.problems.length, 0);
});

test('revisão 3: com o gerente, o tempo fora não cria mais problemas que o limite', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  s.nextProblemAt = T0 + 60000;
  const r = E.advance(s, T0 + 12 * H);
  assert.ok(r.newProblems <= 3, `${r.newProblems} problemas novos`);
});

test('revisão 4: o gerente paga com o relógio da hora do pagamento', () => {
  const { E, s } = novo();
  E.hire(s, 'gerente');
  const p = comProblema(E, s);
  p.createdAt = p.jurosDesde = T0 - 45 * 60000;
  const scoreAntes = s.score;
  E.advance(s, T0 + 2 * H);
  // pago 75 min depois de nascer: sem o bônus de boleto rápido
  assert.equal(s.score - scoreAntes, Math.min(1000, scoreAntes + C.credito.ganhos.boletoPago) - scoreAntes);
});
