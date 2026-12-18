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

// ---------- Caderninho (pendurar na conta) ----------
const H = 3600e3;
function comCalote(E, ramo) {
  const s = E.newGame(T0, { ramo: ramo || 'bar', wins: 13 });
  s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12;
  s.cash = 1e6;
  const p = E.makeProblem(s, T0, 'calote'); s.problems.push(p);
  return { s, p };
}
const naoSome = () => 0.99;           // rng alto: não some
const someEm1h = (() => { let i = 0; return () => (i++ === 0 ? 0.1 : 0.5); }); // 1º sorteio some; 2º: meio da 1ª metade (1 h)

test('caderninho: pendurar tira o problema sem punição; o calote sai do caixa agora e volta aos poucos', () => {
  const E = eng(naoSome); const { s, p } = comCalote(E);
  const valor = E.problemCost(s, p, 0).total, caixa = s.cash, pun = s.punishments.calote, res = s.stats.problemsResolved;
  const r = E.pendurarConta(s, p.id);
  assert.ok(r && Math.abs(r.valor - valor) < 1e-9);
  assert.ok(Math.abs(s.cash - (caixa - valor)) < 1e-6); assert.equal(s.punishments.calote, pun); assert.equal(s.stats.problemsResolved, res + 1);
  assert.ok(!s.problems.some((x) => x.id === p.id));
  assert.ok(Math.abs(E.caderninhoAReceber(s) - valor) < 1e-9);
});

test('caderninho: só no Bar, só calote e só sem cobrador', () => {
  const E = eng(naoSome);
  const a = comCalote(E, 'loja'); assert.equal(E.pendurarConta(a.s, a.p.id), null);
  const b = comCalote(E); b.p.cobrador = { volta: T0 + 1, recupera: 1 }; assert.equal(E.pendurarConta(b.s, b.p.id), null);
  const c = comCalote(E); const bo = E.makeProblem(c.s, T0, 'boleto'); c.s.problems.push(bo); assert.equal(E.pendurarConta(c.s, bo.id), null);
  const d = comCalote(E); d.s.crisis = { used: {}, startedAt: T0 }; assert.equal(E.pendurarConta(d.s, d.p.id), null);
});

test('caderninho: devolve aos poucos em 4 h', () => {
  const E = eng(naoSome); const { s, p } = comCalote(E);
  const { valor } = E.pendurarConta(s, p.id);
  const ganhoEm = (dt) => { const c = s.cash, d = E.expensesPerMin(s), v = E.salesPerMin(s) + E.networkPerMin(s); E.advance(s, s.lastTick + dt); return s.cash - c - (v - d) * dt / 60e3; };
  const r1 = ganhoEm(H);
  assert.ok(Math.abs(r1 - valor * 0.25) < valor * 0.01, `1 h: ${r1} de ${valor}`);
  E.advance(s, T0 + 5 * H);
  assert.equal(s.caderninho.length, 0);
  assert.equal(E.caderninhoAReceber(s), 0);
});

test('caderninho: quem some leva o resto', () => {
  const E = eng(someEm1h()); const { s, p } = comCalote(E);
  const { valor } = E.pendurarConta(s, p.id);
  const pago = []; let sumiu = null;
  for (let h = 1; h <= 4; h++) { const r = E.advance(s, T0 + h * H); if (r.caderninho) { pago.push(r.caderninho.recebido); if (r.caderninho.sumiram) sumiu = sumiu || r.caderninho.sumiram; } }
  const total = pago.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - valor * 0.25) < valor * 0.01, `recebido ${total} de ${valor}`);
  assert.equal(sumiu.length, 1);
  assert.ok(Math.abs(sumiu[0].perdido - valor * 0.75) < valor * 0.01);
  assert.equal(s.caderninho.length, 0);
});

test('caderninho: com o jogo fechado também', () => {
  const E = eng(naoSome); const { s, p } = comCalote(E);
  const { valor } = E.pendurarConta(s, p.id);
  const r = E.advance(s, T0 + 6 * H);
  assert.ok(r.offline);
  assert.ok(Math.abs(r.caderninho.recebido - valor) < valor * 0.01);
  assert.equal(s.caderninho.length, 0);
});

test('caderninho: média perto de 80%', () => {
  const E = createEngine(CONFIG, Math.random);
  let valor = 0, recebido = 0;
  for (let i = 0; i < 2000; i++) {
    const { s, p } = comCalote(E);
    valor += E.pendurarConta(s, p.id).valor;
    const r = E.advance(s, T0 + 5 * H); recebido += (r.caderninho && r.caderninho.recebido) || 0;
  }
  const m = recebido / valor;
  assert.ok(m > 0.76 && m < 0.84, `média ${m}`);
});

test('caderninho: venda recebe 80% do que falta; loja nova sem caderninho; falência perde', () => {
  const E = eng(naoSome); const { s, p } = comCalote(E);
  const { valor } = E.pendurarConta(s, p.id);
  s.earnedThisRun = 1e15;
  const semFiado = JSON.parse(JSON.stringify(s)); semFiado.caderninho = [];
  const n0 = E.sellStore(semFiado, T0 + 1000, 'bar');
  const n = E.sellStore(s, T0 + 1000, 'bar');
  assert.ok(n);
  assert.deepEqual(n.caderninho, []);
  assert.ok(Math.abs(n.cash - n0.cash - valor * CONFIG.calote.pendurar.vendaRecebe) < valor * 0.01, 'os 80% entram no caixa da loja nova');
  const q = comCalote(E); E.pendurarConta(q.s, q.p.id);
  const nova = E.restart(q.s, T0 + 1000);
  assert.deepEqual(nova.caderninho || [], []);
});

test('caderninho: save antigo sem o campo', () => {
  const E = eng(naoSome); const { s, p } = comCalote(E);
  delete s.caderninho;
  const v = E.deserialize(E.serialize(s), T0);
  assert.doesNotThrow(() => E.advance(v, T0 + H));
  assert.ok(E.pendurarConta(v, p.id));
  assert.equal(E.caderninhoAReceber(v) > 0, true);
});

test('bar: FAQ fala do Bar e do fiado; o Shopping não é mais o último', () => {
  const { faq } = require('../faq.js');
  const txt = JSON.stringify(faq(CONFIG));
  assert.match(txt, /Bar/);
  assert.match(txt, /pendurar na conta/i);
  assert.doesNotMatch(txt, /É o último ramo/);
});
