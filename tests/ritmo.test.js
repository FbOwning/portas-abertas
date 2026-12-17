// Ritmo das lojas (17/12): cada loja demora mais. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);
const antiga = (w) => Math.round(CONFIG.metas.faturamentoInicial * Math.pow(CONFIG.metas.crescimento, w));

test('ritmo: a 1ª loja tem a mesma meta e as seguintes pedem cada vez mais', () => {
  const E = eng();
  assert.equal(E.goalForWins(0, true), antiga(0));
  let razao = 1;
  for (let w = 1; w <= 16; w++) {
    const r = E.goalForWins(w, true) / antiga(w);
    assert.ok(r >= razao - 1e-6, `loja ${w + 1}`);
    razao = r;
  }
  assert.ok(Math.abs(E.goalForWins(30, true) / antiga(30) - E.goalForWins(16, true) / antiga(16)) < 1e-6, "para de crescer no teto");
});

test('ritmo: loja aberta antes da regra nova segue com a meta antiga até a venda', () => {
  const E = eng(), s = E.newGame(T0, { run: 4, wins: 3 });
  const velho = JSON.parse(E.serialize ? E.serialize(s) : JSON.stringify(s));
  delete velho.metaRitmo;
  const v = E.deserialize(JSON.stringify(velho), T0);
  assert.equal(E.goal(v), antiga(3));
  v.earnedThisRun = E.goal(v);
  const n = E.sellStore(v, T0 + 1000);
  assert.equal(E.goal(n), E.goalForWins(4, true), 'a próxima loja já usa o ritmo novo');
  const nova = E.deserialize(JSON.stringify(n), T0);
  assert.equal(E.goal(nova), E.goalForWins(4, true), 'e continua depois de salvar');
});
