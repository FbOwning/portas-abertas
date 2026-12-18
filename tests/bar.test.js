// 🍺 Bar (6.2): 13º ramo, movimento por hora e dia da semana, chopeira, jogo na TV e a conta pendurada. Rodar com:  npm test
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

// ---------- 📒 Conta pendurada (problema só do Bar) ----------
let semente = 1;
const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

test('fiado: a conta pendurada só aparece no Bar', () => {
  const E = eng(aleatorio);
  const tipos = (ramo) => { const s = E.newGame(T0, { ramo, wins: 13 }); const c = {}; for (let i = 0; i < 3000; i++) { const t = E.makeProblem(s, T0).type; c[t] = (c[t] || 0) + 1; } return c; };
  assert.ok(!tipos('loja').fiado, 'na Loja não sai fiado');
  assert.ok(!tipos('shopping').fiado, 'no Shopping não sai fiado');
  const b = tipos('bar');
  assert.ok(b.fiado > 600 && b.fiado < 1300, `no Bar ~1/4 dos problemas (${b.fiado})`);
  assert.ok(b.calote > 0 && b.boleto > 0 && b.fiscal > 0);
});

test('fiado: deixar sem cobrar perde o fiado e cria resistência "Freguês honesto"', () => {
  const E = eng();
  const s = bar(E); s.cash = 1e6; s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12;
  const p = E.makeProblem(s, T0, 'fiado'); s.problems.push(p);
  const cheio = E.problemCost(s, p, 0).total;
  assert.ok(cheio > 0);
  E.resolveProblem(s, p.id, 0);
  assert.ok(Math.abs(s.cash - (1e6 - cheio)) < 1e-6);
  assert.equal(s.punishments.fiado, 1);
  assert.ok(E.resistance(s, 'fiado') > 0);
  assert.equal(CONFIG.problemas.tipos.fiado.resistencia, 'Freguês honesto');
  assert.ok(E.TIPOS.includes('fiado'));
});

test('fiado: caderninho devolve 25% por nome achado, até 85% com bônus', () => {
  const E = eng();
  const s = bar(E);
  [0, 0.25, 0.5, 0.75].forEach((v, n) => assert.ok(Math.abs(E.caderninhoResult(s, n).discount - v) < 1e-9, `${n} acertos`));
  assert.equal(E.caderninhoResult(s, 3).perfect, true);
  s.skills = { ...s.skills, labia: 3 };
  assert.ok(E.caderninhoResult(s, 3).discount <= 0.85 + 1e-9);
});

test('fiado: save antigo sem o campo começa com 0 punições de fiado', () => {
  const E = eng();
  const s = E.newGame(T0, { ramo: 'loja' });
  const velho = JSON.parse(E.serialize(s));
  velho.punishments = { boleto: 2, calote: 1, fiscal: 0 };
  const n = E.deserialize(JSON.stringify(velho), T0);
  assert.equal(n.punishments.fiado, 0);
  assert.equal(n.punishments.boleto, 2);
});

test('bar: FAQ fala do Bar e da conta pendurada; o Shopping não é mais o último', () => {
  const { faq } = require('../faq.js');
  const txt = JSON.stringify(faq(CONFIG));
  assert.match(txt, /Bar/);
  assert.match(txt, /conta pendurada/i);
  assert.match(txt, /caderninho/i);
  assert.doesNotMatch(txt, /pendurar na conta/i);
  assert.doesNotMatch(txt, /É o último ramo/);
});

test('fiado: série 📒 conta os fiados cobrados no caderninho', () => {
  const E = eng();
  const s = bar(E);
  assert.equal(CONFIG.series.fiados.icone, '📒');
  E.caderninhoResult(s, 0); E.caderninhoResult(s, 2); E.caderninhoResult(s, 3);
  assert.equal(s.stats.fiadosCobrados, 2);
  assert.equal(E.seriesProgress(s, 'fiados').atual, 2);
});
