// Atualização 5b: cinco ramos novos, um por venda da 8ª à 12ª. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = (rng) => createEngine(CONFIG, rng || (() => 0.5));
const naHora = (h) => { const d = new Date(T0); d.setHours(h, 0, 0, 0); return d.getTime(); };
const NOVOS = ['academia', 'floricultura', 'japones', 'pousada', 'shopping'];

test('5b: a fila libera exatamente um ramo novo a cada venda, da 8ª à 12ª', () => {
  const E = eng(); const s = E.newGame(T0);
  const livres = (w) => { s.wins = w; return Object.keys(CONFIG.ramos).filter((k) => E.ramoLiberado(s, k)); };
  assert.ok(!NOVOS.some((k) => livres(7).includes(k)), 'nenhum antes da 8ª');
  NOVOS.forEach((k, i) => {
    const antes = livres(7 + i), depois = livres(8 + i);
    assert.deepEqual(depois.filter((x) => !antes.includes(x)), [k], `${8 + i}ª venda`);
  });
});

test('5b: Academia — mensalidades seguram parte das vendas com pendência; picos de manhã e de noite', () => {
  const E = eng();
  const a = E.newGame(T0, { ramo: 'academia', wins: 8 }), l = E.newGame(T0);
  const base = E.salesPerMin(a);
  const p = E.makeProblem(a, T0, 'fiscal'); a.problems.push(p, { ...p, id: 99 });
  const cut = 2 * CONFIG.problemas.quedaVendasPorPendente, m = CONFIG.ramos.academia.mensalidades;
  assert.ok(Math.abs(E.salesPerMin(a) - base * (m + (1 - m) * (1 - cut))) < 1e-9);
  const pl = E.makeProblem(l, T0, 'fiscal'); const bl = E.salesPerMin(l); l.problems.push(pl, { ...pl, id: 99 });
  assert.ok(Math.abs(E.salesPerMin(l) - bl * (1 - cut)) < 1e-9, 'nos outros ramos nada muda');
  assert.ok(E.ramoHourFactor(a, naHora(7)) > 1);
  assert.ok(E.ramoHourFactor(a, naHora(19)) > 1);
  assert.ok(E.ramoHourFactor(a, naHora(3)) < 1);
});

test('5b: Floricultura — datas das flores só nela, mais fortes nas datas reais; buquê vende direto', () => {
  const vistos = (ramo, quando) => {
    const E = createEngine(CONFIG, Math.random); const s = E.newGame(quando); s.ramo = ramo;
    const v = new Set(); for (let i = 0; i < 400; i++) v.add(E.pickEvent(s, quando)); return v;
  };
  assert.ok(vistos('floricultura', T0).has('datasFlores'));
  assert.ok(!vistos('roupas', T0).has('datasFlores'));
  assert.ok(!vistos('floricultura', T0).has('dataEspecial'));
  const E = eng();
  const mulher = new Date(2027, 2, 8, 12).getTime(), comum = new Date(2027, 2, 9, 12).getTime();
  assert.equal(E.realFlowerDate(new Date(mulher)), 'Dia da Mulher');
  assert.equal(E.realFlowerDate(new Date(comum)), null);
  assert.equal(E.realFlowerDate(new Date(2027, 10, 2, 12)), 'Finados');
  const s = E.newGame(mulher, { ramo: 'floricultura', wins: 9 });
  s.event = E.makeSpecialEvent(s, mulher, 'datasFlores');
  assert.equal(s.event.real, 'Dia da Mulher');
  assert.equal(E.eventEffect(s, 'clientes'), CONFIG.eventos.tipos.datasFlores.dataReal.clientes);
  const f = E.newGame(T0, { ramo: 'floricultura', wins: 9 }); f.peca.pedeAte = T0 + 10000;
  const caixa = f.cash, r = E.tapPiece(f);
  assert.ok(r.venda > 0 && f.cash > caixa);
});

test('5b: Restaurante japonês — almoço e jantar; esteira faz os próximos 2 gastarem bem mais', () => {
  const E = eng(); const s = E.newGame(T0, { ramo: 'japones', wins: 10 });
  assert.ok(E.ramoHourFactor(s, naHora(12)) > 1);
  assert.ok(E.ramoHourFactor(s, naHora(20)) > 1);
  assert.ok(E.ramoHourFactor(s, naHora(4)) < 1);
  s.peca.pedeAte = T0 + 10000;
  E.tapPiece(s);
  assert.equal(s.peca.bonus.restam, 2);
  assert.ok(s.peca.bonus.gasto >= 1.9);
});

test('5b: Pousada — +2 h com o jogo fechado; recepção traz um hóspede VIP', () => {
  const E = eng();
  const p = E.newGame(T0, { ramo: 'pousada', wins: 11 }), l = E.newGame(T0);
  assert.equal(E.maxOfflineHours(p), E.maxOfflineHours(l) + CONFIG.ramos.pousada.horasForaExtra);
  p.peca.pedeAte = T0 + 10000;
  const r = E.tapPiece(p);
  assert.equal(r.clientesNovos, 1);
  assert.equal(p.peca.bonus.vip, true);
});

test('5b: Shopping — despesas maiores; escada traz 3 clientes; Feirão só no fim de semana', () => {
  const E = eng();
  const sh = E.newGame(T0, { ramo: 'shopping', wins: 12 }), l = E.newGame(T0, { wins: 12 });
  assert.ok(E.expensesPerMin(sh) > E.expensesPerMin(l));
  sh.peca.pedeAte = T0 + 10000;
  assert.equal(E.tapPiece(sh).clientesNovos, 3);
  const vistos = (quando) => {
    const R = createEngine(CONFIG, Math.random); const s = R.newGame(quando); s.ramo = 'shopping';
    const v = new Set(); for (let i = 0; i < 400; i++) v.add(R.pickEvent(s, quando)); return v;
  };
  const sabado = new Date(2027, 0, 2, 12).getTime(), terca = new Date(2027, 0, 5, 12).getTime();
  assert.ok(vistos(sabado).has('feirao'));
  assert.ok(!vistos(terca).has('feirao'));
});

test('5b: melhorias, nomes do dado, itens de encomenda e peças de cada ramo novo', () => {
  const E = createEngine(CONFIG, Math.random);
  const melhoriasDe = (r) => Object.keys(CONFIG.melhorias).filter((k) => CONFIG.melhorias[k].ramo === r);
  for (const r of NOVOS) {
    const s = E.newGame(T0, { ramo: r, wins: 12 });
    assert.equal(melhoriasDe(r).length, 1, r);
    assert.ok(E.upgradesForRamo(s).includes(melhoriasDe(r)[0]), r);
    const N = CONFIG.nomes.porRamo[r];
    assert.ok(N.tipos.length >= 4 && N.estilos.length >= 10 && N.especiais.length >= 6, r);
    for (let i = 0; i < 20; i++) { const n = E.storeNameIdea(r); assert.ok(N.especiais.includes(n) || N.tipos.some((t) => n.startsWith(t)), n); }
    assert.ok(CONFIG.encomendas.itens[r], r);
    assert.ok(E.pieceOf(s) && E.pieceOf(s).poder, r);
  }
});

test('5b: save com 12 lojas vendidas vende para o Shopping', () => {
  const E = eng(); const s = E.deserialize(E.serialize(E.newGame(T0, { wins: 12 })), T0);
  s.earnedThisRun = 1e15;
  const n = E.sellStore(s, T0 + 1000, 'shopping');
  assert.equal(n.ramo, 'shopping'); assert.equal(E.pieceOf(n).id, 'escada');
});
