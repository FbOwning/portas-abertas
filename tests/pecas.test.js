// Atualização 2 — peças dos ramos (toque, bônus, poder e melhorias). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const T0 = 1_700_000_000_000;
const meio = () => 0.5;
function engine(rng = meio, config = CONFIG) { return createEngine(config, rng); }
const andar = (E, s, ate) => { for (let t = 1; t <= ate; t++) E.advance(s, T0 + t * 1000); };

test('peça: pede toque no intervalo e o toque dá o bônus aos próximos clientes', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const P = CONFIG.ramos.padaria.peca;
  assert.equal(E.pieceState(s).pedindo, false);
  andar(E, s, P.toque.intervaloSeg[1]);
  assert.equal(E.pieceState(s).pedindo, true);
  const base = E.rollCustomer(s); // rng fixo: mesmo sorteio, sem VIP
  assert.equal(E.tapPiece(s).ok, true);
  assert.equal(E.pieceState(s).pedindo, false);
  assert.equal(E.pieceState(s).bonusRestam, P.toque.bonus.restam);
  const c = E.rollCustomer(s);
  assert.equal(E.pieceState(s).bonusRestam, P.toque.bonus.restam - 1);
  assert.ok(Math.abs(c.valor - base.valor * P.toque.bonus.gasto) < 0.02);
});

test('peça: tocar fora da janela não faz nada', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  assert.deepEqual(E.tapPiece(s), { ok: false, clientesNovos: 0, venda: 0 });
});

test('peça: janela passa sem toque e nada muda (quem não toca vende igual)', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  andar(E, s, 300);
  assert.equal(E.pieceState(s).bonusRestam, 0);
  s.problems = []; // os problemas do caminho mexem no gasto; aqui só a peça importa
  const fator = (x) => ({ g: E.spendMultiplier(x), c: E.clientsPerMin(x) });
  const a = fator(s); s.peca = { pedeAte: 0, proximoPedido: 0, bonus: null, poderAte: 0, poderProntoEm: 0 };
  assert.deepEqual(fator(s), a); // a peça parada não muda nada
  assert.equal(E.itemsForNextCustomer(s), 1);
});

test('vitrine: toque pede um cliente novo para a cena', () => {
  const E = engine(); const s = E.newGame(T0);
  andar(E, s, 50); // rng 0,5: pede aos ~48 s, janela de 10 s
  assert.deepEqual(E.tapPiece(s), { ok: true, clientesNovos: 1, venda: 0 });
});

test('poder: ativa, dura, recarrega; não ativa na crise', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'roupas', wins: 6 });
  const P = CONFIG.ramos.roupas.peca.poder, cpm = E.clientsPerMin(s), gm = E.spendMultiplier(s);
  assert.equal(E.pieceState(s).poder.status, 'pronto');
  assert.equal(E.activatePiecePower(s), true);
  assert.equal(E.pieceState(s).poder.status, 'ativo');
  assert.ok(Math.abs(E.clientsPerMin(s) / cpm - P.clientes) < 1e-9);
  assert.ok(Math.abs(E.spendMultiplier(s) / gm - (P.gasto || 1)) < 1e-9);
  assert.equal(E.activatePiecePower(s), false);
  andar(E, s, P.duracaoSeg + 1);
  assert.equal(E.pieceState(s).poder.status, 'recarregando');
  andar(E, s, P.duracaoSeg + P.recargaSeg + 2);
  assert.equal(E.pieceState(s).poder.status, 'pronto');
  const s2 = E.newGame(T0); s2.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.activatePiecePower(s2), false);
});

test('ofertão: cliente leva 2 itens e paga 2; com 1 na prateleira leva 1 e paga 1', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  const base = E.rollCustomer(s);
  assert.equal(base.itens, 1);
  E.activatePiecePower(s);
  const c = E.rollCustomer(s);
  assert.equal(c.itens, 2); assert.ok(Math.abs(c.valor - 2 * base.valor) < 0.02);
  const cheio = s.prateleira, porItem = CONFIG.ramos.mercadinho.itensPorCliente;
  assert.equal(E.takeForCustomer(s, { ...c }), 'pegou');
  assert.equal(s.prateleira, cheio - 2 * porItem);
  s.prateleira = porItem; // só dá para 1 item
  const c2 = { ...c };
  assert.equal(E.takeForCustomer(s, c2), 'pegou');
  assert.equal(s.prateleira, 0); assert.equal(c2.itens, 1);
  assert.ok(Math.abs(c2.valor - base.valor) < 0.02);
});

test('encomenda: cliente de 2 itens conta 1', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  s.order = { status: 'ativa', meta: 10, feitos: 0, ate: T0 + 60000 };
  E.receivePurchase(s, { valor: 10, vip: false, itens: 2 });
  assert.equal(s.order.feitos, 1);
});

test('jogo fechado: poder e bônus não entram no cálculo e não ficam presos', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const gemea = E.newGame(T0, { ramo: 'padaria', wins: 1 }); // mesma loja, sem mexer na peça
  E.activatePiecePower(s);
  s.peca.bonus = { restam: 3, gasto: 1.4, itens: 1 };
  const r = E.advance(s, T0 + 3 * HORA), rg = E.advance(gemea, T0 + 3 * HORA);
  assert.ok(r.offline);
  assert.equal(r.sales, rg.sales);
  assert.equal(E.pieceState(s).poder.status, 'pronto');
  assert.equal(E.pieceState(s).bonusRestam, 0);
  assert.equal(E.pieceState(s).pedindo, false);
});

test('vender a loja com bônus pendente: a loja nova começa limpa', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  E.activatePiecePower(s);
  s.peca.bonus = { restam: 3, gasto: 1.4, itens: 1 }; s.earnedThisRun = E.goal(s);
  const n = E.sellStore(s, T0 + 1000, 'mercadinho');
  assert.equal(E.pieceState(n).bonusRestam, 0); assert.equal(E.pieceState(n).poder.status, 'pronto');
});

test('save de antes das peças ganha peça limpa', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  delete s.peca;
  const s2 = E.deserialize(JSON.stringify(s), T0 + 1000);
  assert.equal(E.pieceState(s2).poder.status, 'pronto');
  assert.equal(E.pieceState(s2).bonusRestam, 0);
});

test('as 4 peças estão no config e os ramos da 2b ainda não têm', () => {
  for (const r of ['loja', 'padaria', 'mercadinho', 'roupas']) {
    const p = CONFIG.ramos[r].peca;
    assert.ok(p && p.nome && p.toque && p.poder && p.poder.duracaoSeg > 0 && p.poder.recargaSeg > 0, r);
  }
  for (const r of ['oficina', 'salao', 'pizzaria', 'farmacia']) assert.equal(CONFIG.ramos[r].peca, undefined);
  const E = engine(); const s = E.newGame(T0, { ramo: 'oficina', wins: 2 });
  assert.equal(E.pieceState(s), null);
  assert.equal(E.activatePiecePower(s), false);
  assert.deepEqual(E.tapPiece(s), { ok: false, clientesNovos: 0, venda: 0 });
});

// ---------------- Melhorias das peças ----------------
test('melhorias da peça: só a do ramo aparece e pode ser comprada', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const lista = E.upgradesForRamo(s);
  assert.ok(lista.includes('fornoMaior')); assert.ok(lista.includes('estoque'));
  assert.ok(!lista.includes('ilhaMaior')); assert.ok(!lista.includes('vitrineDecorada'));
  s.cash = 1e9;
  assert.equal(E.canBuy(s, 'ilhaMaior'), false);
  assert.equal(E.canBuy(s, 'fornoMaior'), true);
  for (const [id, ramo] of [['vitrineDecorada', 'loja'], ['fornoMaior', 'padaria'], ['ilhaMaior', 'mercadinho'], ['espelhoGrande', 'roupas']]) {
    assert.equal(CONFIG.melhorias[id].ramo, ramo);
    assert.equal(CONFIG.melhorias[id].nivelMaximo, 5);
  }
});

test('forno maior e ilha maior: pedidos mais frequentes', () => {
  for (const [ramo, id] of [['padaria', 'fornoMaior'], ['mercadinho', 'ilhaMaior']]) {
    const E = engine(); const s = E.newGame(T0, { ramo, wins: 1 });
    const [a, b] = E.pieceIntervalRange(s);
    s.upgrades[id] = 5;
    const f = 1 - 5 * CONFIG.melhorias[id].intervaloMenor;
    const [a2, b2] = E.pieceIntervalRange(s);
    assert.ok(f < 1 && Math.abs(b2 - b * f) < 1e-9 && Math.abs(a2 - a * f) < 1e-9, id);
  }
});

test('restamMais: o bônus do toque vale para mais clientes', () => {
  const cfg = JSON.parse(JSON.stringify(CONFIG));
  cfg.melhorias.ilhaMaior.restamMais = 2;
  const E = engine(meio, cfg); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  s.upgrades.ilhaMaior = 2;
  andar(E, s, 105); // rng 0,5: pede aos ~100 s (intervalo 110 s com 10% a menos), janela de 15 s
  assert.equal(E.tapPiece(s).ok, true);
  assert.equal(E.pieceState(s).bonusRestam, cfg.ramos.mercadinho.peca.toque.bonus.restam + 4);
});

test('vitrine decorada: poder mais forte, vendas automáticas iguais', () => {
  const E = engine(); const s = E.newGame(T0);
  const cpm = E.clientsPerMin(s), vendas = E.salesPerMin(s);
  s.upgrades.vitrineDecorada = 1;
  assert.equal(E.salesPerMin(s), vendas);
  E.activatePiecePower(s);
  const P = CONFIG.ramos.loja.peca.poder.clientes, B = CONFIG.melhorias.vitrineDecorada.bonusMaior;
  assert.ok(Math.abs(E.clientsPerMin(s) / cpm - (1 + (P - 1) * (1 + B))) < 1e-9);
});

test('bonusMaior só aumenta o que já é bônus (um desconto continua igual)', () => {
  const cfg = JSON.parse(JSON.stringify(CONFIG));
  cfg.ramos.roupas.peca.poder.gasto = 0.8;
  const E = engine(meio, cfg); const s = E.newGame(T0, { ramo: 'roupas', wins: 6 });
  const g = E.spendMultiplier(s), c = E.clientsPerMin(s);
  s.upgrades.espelhoGrande = 2;
  E.activatePiecePower(s);
  assert.ok(Math.abs(E.spendMultiplier(s) / g - 0.8) < 1e-9);
  const P = cfg.ramos.roupas.peca.poder.clientes, B = cfg.melhorias.espelhoGrande.bonusMaior;
  assert.ok(Math.abs(E.clientsPerMin(s) / c - (1 + (P - 1) * (1 + 2 * B))) < 1e-9);
});

test('loja completa (conquista) não exige melhoria de peça', () => {
  const E = engine(); const s = E.newGame(T0);
  const meta = CONFIG.conquistas.lojaCompleta.meta;
  for (const k of E.MELHORIAS) if (!CONFIG.melhorias[k].ramo) s.upgrades[k] = Math.max(meta, 0);
  E.checkAchievements(s);
  assert.ok(s.achievements.lojaCompleta);
});

test('fechar o jogo por pouco tempo não recarrega o poder', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  const P = CONFIG.ramos.mercadinho.peca.poder;
  E.activatePiecePower(s);
  andar(E, s, P.duracaoSeg + 1);
  assert.equal(E.pieceState(s).poder.status, 'recarregando');
  const r = E.advance(s, T0 + (P.duracaoSeg + 1 + 61) * 1000); // saiu do app por 61 s
  assert.ok(r.offline);
  assert.equal(E.pieceState(s).poder.status, 'recarregando');
  assert.equal(E.activatePiecePower(s), false);
  E.advance(s, T0 + (P.duracaoSeg + P.recargaSeg + 120) * 1000); // tempo de verdade passou: pronto
  assert.equal(E.pieceState(s).poder.status, 'pronto');
});
