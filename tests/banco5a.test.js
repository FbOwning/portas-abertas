// Atualização 5a — banco a qualquer hora. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const MIN = 60 * 1000, H = 60 * MIN;
const eng = () => createEngine(CONFIG, () => 0.5);
const B = CONFIG.banco, K = CONFIG.credito;
const quase = (a, b) => Math.abs(a - b) < 1e-6;

test('banco: limite e juros melhoram com o score', () => {
  const E = eng(); const s = E.newGame(T0);
  const o700 = E.bankOffer(s);
  assert.equal(o700.disponivel, true);
  assert.ok(o700.limite > 0);
  assert.ok(quase(o700.jurosParcelado, B.jurosParcelado));
  assert.ok(quase(o700.jurosAVista, B.jurosAVista));
  assert.equal(o700.prazoHoras, B.prazoHoras);
  s.score = 950;
  const o950 = E.bankOffer(s);
  assert.ok(o950.limite > o700.limite);
  assert.ok(o950.jurosParcelado < o700.jurosParcelado && o950.jurosAVista < o700.jurosAVista);
  s.score = 450;
  const o450 = E.bankOffer(s);
  assert.ok(o450.limite < o700.limite);
  assert.ok(o450.jurosParcelado > o700.jurosParcelado);
});

test('banco: nega com nome sujo, boleto protestado, à vista aberto, crise e falência', () => {
  const E = eng();
  let s = E.newGame(T0); s.score = 399;
  assert.equal(E.bankOffer(s).disponivel, false);
  assert.match(E.bankOffer(s).motivo, /nome sujo/i);
  assert.equal(E.takeLoan(s, 10, 'parcelado'), false);
  s = E.newGame(T0); const p = E.makeProblem(s, T0, 'boleto'); p.protestado = true; s.problems.push(p);
  assert.match(E.bankOffer(s).motivo, /protest/i);
  s = E.newGame(T0); assert.equal(E.takeLoan(s, 10, 'avista'), true);
  assert.equal(E.bankOffer(s).disponivel, false);
  assert.equal(E.takeLoan(s, 10, 'avista'), false, 'toque duplo não pega duas vezes');
  s = E.newGame(T0); s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.bankOffer(s).disponivel, false);
  s = E.newGame(T0); s.bankrupt = true;
  assert.equal(E.bankOffer(s).disponivel, false);
});

test('banco: parcelado vira dívida com juros; limite desconta o que já deve; valores estranhos não passam', () => {
  const E = eng(); const s = E.newGame(T0);
  const o = E.bankOffer(s), caixa = s.cash;
  assert.equal(E.takeLoan(s, o.limite + 1, 'parcelado'), false);
  assert.equal(E.takeLoan(s, -5, 'parcelado'), false);
  assert.equal(E.takeLoan(s, NaN, 'parcelado'), false);
  assert.equal(E.takeLoan(s, 10, 'cheque'), false);
  const v = Math.floor(o.limite / 2);
  assert.equal(E.takeLoan(s, v, 'parcelado'), true);
  assert.equal(s.cash, caixa + v);
  assert.ok(quase(s.divida, v * (1 + o.jurosParcelado)));
  assert.ok(E.bankOffer(s).limite < o.limite, 'o limite desconta a dívida');
});

test('banco: à vista pago no prazo sobe o score; quitar a dívida tem desconto nos juros', () => {
  const E = eng(); const s = E.newGame(T0);
  const o = E.bankOffer(s);
  E.takeLoan(s, 100, 'avista');
  assert.ok(quase(s.aVista.saldo, 100 * (1 + o.jurosAVista)));
  assert.equal(s.aVista.ate, T0 + B.prazoHoras * H);
  s.cash = 1e6;
  assert.equal(E.payAVista(s), true);
  assert.equal(s.aVista, null);
  assert.equal(s.score, 700 + K.ganhos.pagarAVista);
  assert.equal(E.payAVista(s), false);
  // quitar
  E.takeLoan(s, 100, 'parcelado');
  const q = E.quitarPreco(s);
  const juros = s.divida - 100;
  assert.ok(quase(q, s.divida - juros * B.quitarDescontoJuros));
  const caixa = s.cash, sc = s.score;
  assert.equal(E.quitarDivida(s), true);
  assert.equal(s.divida, 0);
  assert.ok(quase(s.cash, caixa - q));
  assert.equal(s.score, sc + K.ganhos.quitarEmprestimo);
  assert.equal(E.quitarDivida(s), false);
});

test('banco: sem caixa não paga à vista nem quita', () => {
  const E = eng(); const s = E.newGame(T0);
  E.takeLoan(s, 100, 'avista');
  s.cash = 1;
  assert.equal(E.payAVista(s), false);
  assert.ok(s.aVista);
});

test('banco: à vista vencido com o jogo fechado vira dívida com multa, uma vez, e o score cai', () => {
  const E = eng(); const s = E.newGame(T0);
  s.cash = 1e6;
  E.takeLoan(s, 100, 'avista');
  const saldo = s.aVista.saldo;
  const r = E.advance(s, T0 + (B.prazoHoras + 2) * H);
  assert.ok(r.offline);
  assert.equal(s.aVista, null);
  assert.equal(r.aVistaVenceu, true);
  assert.equal(s.score, 700 - K.perdas.aVistaEstourado);
  // a dívida recebeu saldo + multa (e já pode ter começado a ser paga com as vendas)
  assert.ok(s.divida > 0 && s.divida <= saldo * (1 + B.multaEstouro) + 1e-6);
  const sc = s.score;
  E.advance(s, T0 + (B.prazoHoras + 4) * H);
  assert.ok(s.score >= sc, 'não cai de novo (pode subir se a dívida acabou)');
});

test('banco: a dívida que acaba com as vendas também conta como quitada', () => {
  const E = eng(); const s = E.newGame(T0);
  s.cash = 1e6; s.nextProblemAt = T0 + 1e12;
  E.takeLoan(s, 1, 'parcelado');
  const sc = s.score;
  E.advance(s, T0 + 30 * MIN);
  assert.equal(s.divida, 0);
  assert.equal(s.score, sc + K.ganhos.quitarEmprestimo);
});

test('banco: dívida e à vista passam para a loja nova', () => {
  const E = eng(); const s = E.newGame(T0);
  E.takeLoan(s, 50, 'parcelado'); E.takeLoan(s, 50, 'avista');
  s.earnedThisRun = 1e15;
  const n = E.sellStore(s, T0 + 1000);
  assert.ok(n.divida > 0);
  assert.deepEqual(n.aVista, s.aVista);
  assert.ok(n.dividaJuros > 0);
  const d = E.deserialize(E.serialize(n), T0 + 1000);
  assert.deepEqual(d.aVista, n.aVista);
});

test('crise: o empréstimo da crise é negado para nome sujo', () => {
  const E = eng(); const s = E.newGame(T0);
  s.crisis = { used: {}, startedAt: T0 }; s.score = 100;
  const p = E.crisisPreview(s, 'emprestimo');
  assert.equal(p.disponivel, false);
  assert.match(p.motivo, /nome sujo/i);
});

test('banco: save com à vista estranho não quebra', () => {
  const E = eng(); const s = E.newGame(T0);
  for (const v of [{ saldo: 'x', ate: 1 }, 7, { saldo: 10 }]) {
    const o = JSON.parse(E.serialize(s)); o.aVista = v;
    const n = E.deserialize(JSON.stringify(o), T0);
    assert.ok(n.aVista === null || (isFinite(n.aVista.saldo) && isFinite(n.aVista.ate)));
  }
});
