// Atualização 2b — efeitos novos das peças (virar VIP, venda sem cliente). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const meio = () => 0.5;
const andar = (E, s, ate) => { for (let t = 1; t <= ate; t++) E.advance(s, T0 + t * 1000); };
// config de teste: troca a peça de um ramo
function comPeca(ramo, peca) {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.ramos[ramo].peca = peca;
  return C;
}
const CADEIRA = { id: 'cadeira', nome: 'Cadeira', icone: '💺', frasePedido: 'x',
  toque: { intervaloSeg: [10, 10], janelaSeg: 15, bonus: { restam: 1, vip: true } },
  poder: { nome: 'Dia de noiva', icone: '👰', duracaoSeg: 90, recargaSeg: 300, vip: 2 } };
const MOTO = { id: 'moto', nome: 'Moto', icone: '🛵', frasePedido: 'x',
  toque: { intervaloSeg: [10, 10], janelaSeg: 12, bonus: { restam: 0, vendaDireta: 1 } },
  poder: { nome: 'Noite da pizza', icone: '🍕', duracaoSeg: 60, recargaSeg: 240, clientes: 1.3 } };
function jogo(ramo, peca, wins = 6) {
  const E = createEngine(comPeca(ramo, peca), meio);
  const s = E.newGame(T0, { ramo, wins });
  s.problems = [];
  return { E, s };
}

test('vip do toque: o próximo cliente sai VIP e só ele', () => {
  const { E, s } = jogo('salao', CADEIRA);
  assert.equal(E.rollCustomer(s).vip, false); // rng 0,5: sem VIP natural
  andar(E, s, 11);
  assert.equal(E.pieceState(s).pedindo, true);
  assert.equal(E.tapPiece(s).ok, true);
  const c = E.rollCustomer(s);
  assert.equal(c.vip, true);
  assert.ok(c.valor > 10 * E.spendRange(s).min);
  assert.equal(E.rollCustomer(s).vip, false);
});

test('vip do toque: na crise o toque não faz nada', () => {
  const { E, s } = jogo('salao', CADEIRA);
  andar(E, s, 11);
  s.crisis = { desde: s.lastTick };
  assert.equal(E.tapPiece(s).ok, false);
  assert.equal(E.pieceState(s).bonusRestam, 0);
});

test('dia de noiva: chance de VIP multiplicada, nunca acima de 0,9', () => {
  const { E, s } = jogo('salao', CADEIRA);
  const base = E.vipChance(s);
  assert.equal(E.activatePiecePower(s), true);
  assert.ok(Math.abs(E.vipChance(s) - Math.min(0.9, base * 2)) < 1e-9);
  const g = jogo('salao', { ...CADEIRA, poder: { ...CADEIRA.poder, vip: 100 } });
  g.E.activatePiecePower(g.s);
  assert.equal(g.E.vipChance(g.s), 0.9);
});

test('moto: toque põe uma venda no caixa na hora, sem tirar da prateleira', () => {
  const { E, s } = jogo('pizzaria', MOTO, 4);
  andar(E, s, 11);
  const caixa = s.cash, prat = s.prateleira, cli = s.stats.customers || 0;
  const r = E.tapPiece(s);
  assert.equal(r.ok, true);
  assert.ok(r.venda > 0);
  assert.ok(Math.abs(s.cash - caixa - r.venda) < 1e-9);
  assert.equal(s.prateleira, prat);
  assert.equal(s.stats.customers, cli + 1);
  assert.equal(E.pieceState(s).bonusRestam, 0);
});

test('moto: entrega conta 1 na encomenda e não é VIP', () => {
  const { E, s } = jogo('pizzaria', MOTO, 4);
  andar(E, s, 11);
  s.order = { status: 'ativa', meta: 10, feitos: 0, ate: s.lastTick + 60000 };
  const vips = s.stats.vips || 0;
  E.tapPiece(s);
  assert.equal(s.order.feitos, 1);
  assert.equal(s.stats.vips || 0, vips);
});

test('moto: prateleira vazia não impede a entrega; tocar fora da janela não paga', () => {
  const { E, s } = jogo('pizzaria', MOTO, 4);
  assert.deepEqual(E.tapPiece(s), { ok: false, clientesNovos: 0, venda: 0 });
  andar(E, s, 11);
  s.prateleira = 0;
  assert.ok(E.tapPiece(s).venda > 0);
  assert.equal(s.prateleira, 0);
});

test('vip do toque sobrevive a fechar e abrir a página (save)', () => {
  const { E, s } = jogo('salao', CADEIRA);
  andar(E, s, 11);
  E.tapPiece(s);
  const s2 = E.deserialize(E.serialize(s), s.lastTick);
  assert.equal(E.rollCustomer(s2).vip, true);
});

test('save antigo de Salão (sem peça) abre com peça limpa', () => {
  const E = createEngine(CONFIG, meio);
  const s = E.newGame(T0, { ramo: 'salao', wins: 3 });
  const o = JSON.parse(E.serialize(s)); delete o.peca;
  const s2 = E.deserialize(JSON.stringify(o), T0);
  assert.equal(E.pieceState(s2).pedindo, false);
  assert.equal(E.pieceState(s2).bonusRestam, 0);
});

test('melhorias da 2b só no ramo delas', () => {
  const E = createEngine(CONFIG, meio);
  for (const [k, r] of [['ferramentasNovas', 'oficina'], ['cadeiraPremium', 'salao'], ['motoRapida', 'pizzaria'], ['balcaoOrganizado', 'farmacia']]) {
    assert.equal(CONFIG.melhorias[k].ramo, r);
    const s = E.newGame(T0, { ramo: r, wins: 6 }); s.cash = 1e9;
    assert.ok(E.upgradesForRamo(s).includes(k), k);
    const outro = E.newGame(T0, { ramo: r === 'oficina' ? 'salao' : 'oficina', wins: 6 }); outro.cash = 1e9;
    assert.equal(E.canBuy(outro, k), false, k);
  }
});

test('peças reais da 2b usam os efeitos novos', () => {
  assert.equal(CONFIG.ramos.salao.peca.toque.bonus.vip, true);
  assert.ok(CONFIG.ramos.salao.peca.poder.vip > 1);
  assert.ok(CONFIG.ramos.pizzaria.peca.toque.bonus.vendaDireta >= 1);
});
