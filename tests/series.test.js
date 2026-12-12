// Atualização 4a: conquistas em séries, secretas, títulos e pets especiais. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);
const metas = (k) => CONFIG.series[k].metas;

test('séries: save novo começa sem níveis', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.deepEqual(s.series, {}); assert.deepEqual(s.secretas, {});
  assert.deepEqual(E.checkSeries(s), []);
});

test('séries: bronze paga dinheiro, prata 1 estrela, ouro dá título', () => {
  const E = eng(); const s = E.newGame(T0);
  s.stats.customers = metas('clientes')[0];
  const c0 = s.cash, st0 = s.stars || 0;
  let r = E.checkSeries(s);
  assert.equal(r.length, 1); assert.equal(r[0].serie, 'clientes'); assert.equal(r[0].nivel, 1);
  assert.ok(s.cash > c0 && r[0].premio.dinheiro > 0);
  s.stats.customers = metas('clientes')[1];
  r = E.checkSeries(s);
  assert.equal(r[0].nivel, 2); assert.equal((s.stars || 0) - st0, 1);
  s.stats.customers = metas('clientes')[2];
  r = E.checkSeries(s);
  assert.equal(r[0].nivel, 3); assert.equal(r[0].premio.titulo, CONFIG.series.clientes.titulo);
  assert.ok(E.titulos(s).some((t) => t.id === 'clientes'));
  assert.deepEqual(E.checkSeries(s), []);
});

test('séries: save com estatística alta ganha os 3 níveis de uma vez, prêmio uma vez só', () => {
  const E = eng(); const s = E.newGame(T0);
  s.stats.customers = 1e9;
  const st0 = s.stars || 0;
  const r = E.checkSeries(s);
  assert.deepEqual(r.filter((x) => x.serie === 'clientes').map((x) => x.nivel), [1, 2, 3]);
  assert.equal((s.stars || 0) - st0, 1);
  assert.equal(E.checkSeries(s).length, 0);
});

test('séries: bronze em crise paga o mínimo, nunca zero', () => {
  const E = eng(); const s = E.newGame(T0);
  s.crisis = { used: {} }; s.cash = 0;
  s.stats.customers = metas('clientes')[0];
  const r = E.checkSeries(s);
  assert.ok(r[0].premio.dinheiro >= 100);
});

test('séries: progresso mostra atual e próxima meta', () => {
  const E = eng(); const s = E.newGame(T0);
  s.stats.customers = 143;
  const p = E.seriesProgress(s, 'clientes');
  assert.equal(p.nivel, 0); assert.equal(p.atual, 143); assert.equal(p.meta, metas('clientes')[0]);
});

test('dias seguidos: melhor sequência guarda o recorde; pular zera a atual', () => {
  const E = eng(); const s = E.newGame(T0);
  E.startDay(s, '2026-12-01'); E.startDay(s, '2026-12-02'); E.startDay(s, '2026-12-03');
  assert.equal(s.stats.melhorSequencia, 3);
  E.startDay(s, '2026-12-03');
  assert.equal(s.stats.melhorSequencia, 3);
  E.startDay(s, '2026-12-05');
  assert.equal(s.daily.streak, 1); assert.equal(s.stats.melhorSequencia, 3);
  E.startDay(s, '2026-12-04'); // relógio voltou: não soma
  assert.equal(s.stats.melhorSequencia, 3);
  assert.equal(E.seriesProgress(s, 'sequencia').atual, 3);
});

test('ramos jogados: conta cada ramo uma vez, inclusive o atual', () => {
  const E = eng(); let s = E.newGame(T0);
  assert.deepEqual(s.stats.ramosJogados, ['loja']);
  s.earnedThisRun = 1e12;
  s = E.sellStore(s, T0 + 1000, 'padaria');
  assert.deepEqual(s.stats.ramosJogados.sort(), ['loja', 'padaria']);
  s = E.restart(s, T0 + 2000, 'padaria');
  assert.equal(s.stats.ramosJogados.length, 2);
});

test('secretas: madrugada, carinho no pet, maratona e venda sem crise', () => {
  const E = eng(); let s = E.newGame(T0);
  E.registerSession(s, 2);
  assert.ok(E.checkSecretas(s).includes('madrugada'));
  for (let i = 0; i < 50; i++) E.petCarinho(s);
  assert.ok(E.checkSecretas(s).includes('petCarinho'));
  s.cash = 1e12;
  for (let i = 0; i < 10; i++) { s.lastTick = T0 + i * 1000; const k = E.upgradesForRamo(s).find((x) => E.canBuy(s, x)); E.buyUpgrade(s, k); }
  assert.ok(E.checkSecretas(s).includes('maratona'));
  assert.deepEqual(E.checkSecretas(s), []);
  for (let i = 0; i < 3; i++) { s.earnedThisRun = 1e15; s = E.sellStore(s, T0 + 1e6 * (i + 1)); }
  assert.ok(E.checkSecretas(s).includes('semCrise'));
});

test('secretas: uma crise zera a sequência de vendas sem crise', () => {
  const E = eng(); let s = E.newGame(T0);
  s.earnedThisRun = 1e15; s = E.sellStore(s, T0 + 1);
  s.cash = -1; E.checkCrisis(s);
  assert.equal(s.stats.vendasSemCrise, 0);
});

test('títulos: só ganhos; setTitulo valida; título sobrevive à venda', () => {
  const E = eng(); let s = E.newGame(T0);
  assert.equal(E.setTitulo(s, 'clientes'), false);
  s.stats.customers = 1e9; E.checkSeries(s);
  assert.equal(E.setTitulo(s, 'clientes'), true);
  assert.equal(E.setTitulo(s, ''), true);
  E.setTitulo(s, 'clientes');
  s.earnedThisRun = 1e15; s = E.sellStore(s, T0 + 1);
  assert.equal(s.settings.titulo, 'clientes');
  assert.deepEqual(s.series.clientes, 3);
});

test('pets especiais: travados até o ouro; bônus só com o pet ativo', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(E.setPet(s, 'raposa'), false);
  assert.ok(E.petBloqueados(s).some((p) => p.tipo === 'raposa' && p.dica));
  s.wins = 99; E.checkSeries(s);
  assert.equal(E.setPet(s, 'raposa'), true);
  assert.equal(E.bonus(s, 'frenesiSegExtra'), 3 + E.bonus({ ...s, settings: { ...s.settings, pet: 'gato' } }, 'frenesiSegExtra'));
  E.setPet(s, 'gato');
  assert.equal(E.bonus(s, 'frenesiSegExtra'), E.bonus({ ...s, settings: { ...s.settings, pet: 'raposa' } }, 'frenesiSegExtra') - 3);
});

test('pets especiais: astronauta +1h fora; tartaruga presente maior; coruja problemas mais leves', () => {
  const E = eng(); const s = E.newGame(T0);
  s.series = { ramos: 3, sequencia: 3, problemas: 3 };
  const h0 = E.maxOfflineHours(s);
  E.setPet(s, 'astronauta'); assert.equal(E.maxOfflineHours(s), h0 + 1);
  E.setPet(s, 'coruja'); assert.ok(Math.abs(E.bonus(s, 'danoMenor') - 0.05) < 1e-9);
  const a = E.newGame(T0); E.startDay(a, '2026-12-01'); const v0 = a.daily.bonusPendente;
  const b = E.newGame(T0); b.series = { sequencia: 3 }; E.setPet(b, 'tartaruga'); E.startDay(b, '2026-12-01');
  assert.equal(b.daily.bonusPendente, Math.round(v0 * 1.5));
});

test('save antigo: sem séries abre vazio; pet especial não ganho volta para o gato', () => {
  const E = eng(); const s = E.newGame(T0);
  const v = JSON.parse(E.serialize(s)); delete v.series; delete v.secretas; v.settings.pet = 'raposa'; delete v.settings.titulo;
  const r = E.deserialize(JSON.stringify(v), T0);
  assert.deepEqual(r.series, {}); assert.deepEqual(r.secretas, {});
  assert.equal(r.settings.pet, 'gato'); assert.equal(r.settings.titulo, '');
  assert.ok(Array.isArray(r.stats.ramosJogados));
});

test('save com pet especial ganho continua com ele', () => {
  const E = eng(); const s = E.newGame(T0);
  s.wins = 99; E.checkSeries(s); E.setPet(s, 'raposa');
  assert.equal(E.deserialize(E.serialize(s), T0).settings.pet, 'raposa');
});

test('revisão: voltar o relógio não altera sequência, dia nem presente', () => {
  const E = eng(); const s = E.newGame(T0);
  E.startDay(s, '2026-12-12'); E.startDay(s, '2026-12-13');
  assert.equal(E.startDay(s, '2026-11-01'), null);
  assert.equal(s.daily.lastDay, '2026-12-13'); assert.equal(s.daily.streak, 2);
  for (let d = 2; d <= 30; d++) E.startDay(s, `2026-11-${String(d).padStart(2, '0')}`);
  assert.ok(s.stats.melhorSequencia <= 2);
  E.startDay(s, '2026-12-14');
  assert.equal(s.daily.streak, 3);
});

test('revisão: save antigo conta os ramos das filiais', () => {
  const E = eng(); const s = E.newGame(T0);
  const v = JSON.parse(E.serialize(s)); delete v.stats.ramosJogados;
  v.rede = [{ nome: 'a', ramo: 'padaria', porMin: 1 }, { nome: 'b', ramo: 'pizzaria', porMin: 1 }, { nome: 'c', ramo: 'xx', porMin: 1 }];
  v.ramo = 'farmacia';
  const r = E.deserialize(JSON.stringify(v), T0);
  assert.deepEqual([...r.stats.ramosJogados].sort(), ['farmacia', 'loja', 'padaria', 'pizzaria']);
});

test('revisão: save em crise não conta a venda como sem crise; secretas validadas', () => {
  const E = eng(); const s = E.newGame(T0);
  const v = JSON.parse(E.serialize(s)); v.crisis = { used: {} }; v.secretas = { madrugada: true, inventada: true, maratona: 'sim' };
  const r = E.deserialize(JSON.stringify(v), T0);
  assert.equal(r.teveCrise, true);
  assert.deepEqual(r.secretas, { madrugada: true });
});

test('revisão: loja falida não recebe prêmio de série', () => {
  const E = eng(); const s = E.newGame(T0);
  s.bankrupt = true; s.stats.customers = 1e9;
  assert.deepEqual(E.checkSeries(s), []);
});
