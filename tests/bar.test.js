// 🍺 Bar (6.2): 13º ramo, movimento por hora e dia da semana, chopeira, jogo na TV e caderninho. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
// 1º de janeiro de 2027 é sexta-feira
const dia = { sex: 1, sab: 2, dom: 3, seg: 4, ter: 5, qua: 6, qui: 7 };
const em = (d, h) => new Date(2027, 0, dia[d], h, 0, 0, 0).getTime();
const naHora = (h) => em('qua', h);
const bar = (E, t) => { const s = E.newGame(t || T0, { ramo: 'bar', wins: 13 }); return s; };

test('bar: libera exatamente na 13ª venda', () => {
  const E = eng(); const s = E.newGame(T0);
  const livres = (w) => { s.wins = w; return Object.keys(CONFIG.ramos).filter((k) => E.ramoLiberado(s, k)); };
  assert.ok(!livres(12).includes('bar'));
  assert.deepEqual(livres(13).filter((k) => !livres(12).includes(k)), ['bar']);
  assert.equal(CONFIG.ramos.bar.icone, '🍺');
});

test('bar: noite forte, manhã fraca', () => {
  const E = eng(); const s = bar(E);
  assert.equal(E.ramoHourFactor(s, naHora(20)), 1.9);
  assert.equal(E.ramoHourFactor(s, naHora(1)), 1.9);
  assert.equal(E.ramoHourFactor(s, naHora(9)), 0.4);
  assert.equal(E.ramoHourFactor(s, naHora(4)), 0.5);
  assert.equal(E.ramoHourFactor(s, naHora(14)), 1);
});

test('bar: sexta e sábado +30%, domingo e segunda −20%', () => {
  const E = eng(); const s = bar(E);
  assert.equal(E.ramoDayFactor(s, em('sex', 20)), 1.3);
  assert.equal(E.ramoDayFactor(s, em('sab', 20)), 1.3);
  assert.equal(E.ramoDayFactor(s, em('dom', 20)), 0.8);
  assert.equal(E.ramoDayFactor(s, em('seg', 20)), 0.8);
  assert.equal(E.ramoDayFactor(s, em('qua', 20)), 1);
  assert.equal(E.ramoDayFactor(E.newGame(T0), em('sab', 20)), 1);
  s.lastTick = em('sab', 20); const sab = E.clientsPerMin(s);
  s.lastTick = em('qua', 20); const qua = E.clientsPerMin(s);
  assert.ok(Math.abs(sab / qua - 1.3) < 1e-9);
});

test('bar: jogo na TV só no Bar e só das 16h às 23h', () => {
  const vistos = (ramo, quando) => {
    const R = createEngine(CONFIG, Math.random); const s = R.newGame(quando); s.ramo = ramo;
    const v = new Set(); for (let i = 0; i < 400; i++) v.add(R.pickEvent(s, quando)); return v;
  };
  assert.ok(vistos('bar', naHora(20)).has('jogoTv'));
  assert.ok(vistos('bar', naHora(16)).has('jogoTv'));
  assert.ok(!vistos('bar', naHora(10)).has('jogoTv'));
  assert.ok(!vistos('bar', naHora(23)).has('jogoTv'));
  assert.ok(!vistos('loja', naHora(20)).has('jogoTv'));
  assert.equal(CONFIG.eventos.tipos.jogoTv.clientes, 2);
});

test('bar: chopeira faz os próximos 3 levarem 2 itens; happy hour +50% de clientes', () => {
  const E = eng(); const s = bar(E);
  assert.equal(E.pieceOf(s).id, 'chopeira');
  s.peca.pedeAte = T0 + 10000;
  E.tapPiece(s);
  assert.equal(s.peca.bonus.restam, 3);
  assert.equal(s.peca.bonus.itens, 2);
  assert.equal(E.pieceOf(s).poder.clientes, 1.5);
});

test('bar: chopeira dupla encurta o intervalo', () => {
  const E = eng(); const s = bar(E);
  const [a0] = E.pieceIntervalRange(s);
  s.upgrades.chopeiraDupla = 5;
  const [a5] = E.pieceIntervalRange(s);
  assert.ok(a5 <= a0 * 0.7 + 1e-9);
});

// Como a hora da Pizzaria, o dia da semana mexe nos clientes (jogo aberto); a venda automática do tempo fora não muda
test('bar: tempo fora rende igual em qualquer dia (como a hora da Pizzaria)', () => {
  const ganho = (inicio) => {
    const E = eng(); const s = bar(E, inicio);
    s.nextProblemAt = s.nextEventAt = s.nextOrderAt = inicio + 1e12;
    const antes = s.stats.totalEarned; E.advance(s, inicio + 3 * 3600e3); return s.stats.totalEarned - antes;
  };
  const sex = ganho(em('sex', 19)), qua = ganho(em('qua', 19));
  assert.ok(Math.abs(sex / qua - 1) < 1e-9, `sexta ${sex} × quarta ${qua}`);
});
