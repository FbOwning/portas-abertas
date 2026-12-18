// Save na nuvem (18/12). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');
const N = require('../nuvem.js');

const T0 = 1_700_000_000_000;
const H = 3600e3;
const eng = () => createEngine(CONFIG, () => 0.5);
const CFG = { jogoNovoAte: 5000 };

function comProgresso(E, run) {
  const s = E.newGame(T0, { run, wins: run - 1 });
  s.stats.totalEarned = 1e6;
  return s;
}

// ---------- Task 1: lógica pura ----------
test('decidir: nuvem vazia → subir', () => {
  const E = eng(); const s = comProgresso(E, 3);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: null, cfg: CFG }), 'subir');
});

test('decidir: aparelho com jogo novo e nuvem com save → trazer', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'trazer');
});

test('decidir: mesma versão e mesma marca → nada; marca diferente → subir', () => {
  const E = eng(); const s = comProgresso(E, 3);
  const nuvem = { save: 'x', atualizado_em: 'v1' };
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: N.marca(s) }, nuvem, cfg: CFG }), 'nada');
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: 'outra' }, nuvem, cfg: CFG }), 'subir');
});

test('decidir: nuvem mudou e o aparelho não → trazer; os dois mudaram → perguntar', () => {
  const E = eng(); const s = comProgresso(E, 3);
  const nuvem = { save: 'x', atualizado_em: 'v2' };
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: N.marca(s) }, nuvem, cfg: CFG }), 'trazer');
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: 'outra' }, nuvem, cfg: CFG }), 'perguntar');
});

test('decidir: primeiro login com progresso nos dois lados → perguntar', () => {
  const E = eng(); const s = comProgresso(E, 3);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'perguntar');
});

test('marca: o tempo fora não muda; comprar evolução muda', () => {
  const E = eng(); const s = comProgresso(E, 2);
  s.cash = 1e9;
  const m = N.marca(s);
  E.advance(s, T0 + 5 * H);
  assert.equal(N.marca(s), m);
  assert.ok(E.buyUpgrade(s, 'divulgacao'));
  assert.notEqual(N.marca(s), m);
});

test('jogoNovo: só 1ª loja com menos de R$ 5 mil ganhos', () => {
  const E = eng();
  const a = E.newGame(T0); a.stats.totalEarned = 4999;
  const b = E.newGame(T0); b.stats.totalEarned = 5000;
  const c = E.newGame(T0, { run: 2, wins: 1 }); c.stats.totalEarned = 0;
  assert.equal(N.jogoNovo(a, CFG), true);
  assert.equal(N.jogoNovo(b, CFG), false);
  assert.equal(N.jogoNovo(c, CFG), false);
});

test('resumo, mascararEmail e limparCodigo', () => {
  const E = eng(); const s = comProgresso(E, 4); s.cash = 1234;
  const r = N.resumo(s, CONFIG);
  assert.equal(r.loja, 4); assert.equal(r.dinheiro, 1234);
  assert.equal(r.ramo, CONFIG.ramos[s.ramo].nome); assert.equal(r.icone, CONFIG.ramos[s.ramo].icone);
  assert.equal(N.mascararEmail('fulano@gmail.com'), 'fu***@gmail.com');
  assert.equal(N.mascararEmail('a@b.co'), 'a***@b.co');
  assert.equal(N.limparCodigo(' 123-456 '), '123456');
});
