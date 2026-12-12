// Atualização 3a — pets, alfa e Faísca. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const cfg = (mexe) => { const C = JSON.parse(JSON.stringify(CONFIG)); if (mexe) mexe(C); return C; };
const eng = (C, rng) => createEngine(C || CONFIG, rng || Math.random);

test('pets: save novo vem com gato e preferências desligadas', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(s.settings.pet, 'gato');
  assert.equal(s.settings.petNome, '');
  assert.equal(s.settings.escuro, false);
  assert.equal(s.settings.letraMaior, false);
  assert.equal(s.settings.menosAnimacao, false);
  assert.ok(!s.alfa);
});

test('alfa: sem data marca; depois da data não marca; marcado nunca perde', () => {
  const E = eng(cfg((C) => { C.alfa.ate = null; })); const s = E.newGame(T0);
  assert.equal(E.markAlfa(s, '2027-05-01'), true);
  assert.equal(s.alfa, true);
  const E2 = eng(cfg((C) => { C.alfa.ate = '2026-12-31'; }));
  const s2 = E2.newGame(T0);
  assert.equal(E2.markAlfa(s2, '2027-01-02'), false);
  assert.ok(!s2.alfa);
  assert.equal(E2.markAlfa(s2, '2026-12-31'), true);
  E2.markAlfa(s2, '2027-03-01');
  assert.equal(s2.alfa, true);
});

test('pets: Faísca só para o alfa', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.ok(!E.petOptions(s).includes('faisca'));
  assert.ok(E.petOptions(s).includes('nenhum'));
  assert.equal(E.setPet(s, 'faisca'), false);
  assert.equal(s.settings.pet, 'gato');
  E.markAlfa(s, '2026-12-11');
  assert.ok(E.petOptions(s).includes('faisca'));
  assert.equal(E.setPet(s, 'faisca'), true);
  assert.equal(E.setPet(s, 'dinossauro'), false);
  assert.equal(E.setPet(s, 'nenhum'), true);
});

test('pets: alfa e pet sobrevivem à venda e ao save antigo', () => {
  const E = eng(); const s = E.newGame(T0);
  E.markAlfa(s, '2026-12-11'); E.setPet(s, 'cachorro'); E.setPetName(s, 'Thor');
  s.earnedThisRun = 1e12;
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(n.alfa, true); assert.equal(n.settings.pet, 'cachorro'); assert.equal(n.settings.petNome, 'Thor');
  const velho = JSON.parse(E.serialize(E.newGame(T0)));
  delete velho.settings.pet; delete velho.settings.petNome; delete velho.alfa;
  const d = E.deserialize(JSON.stringify(velho), T0);
  assert.equal(d.settings.pet, 'gato'); assert.ok(!d.alfa);
});

test('pets: save editado com Faísca sem alfa volta para o gato', () => {
  const E = eng(); const o = JSON.parse(E.serialize(E.newGame(T0)));
  o.settings.pet = 'faisca';
  assert.equal(E.deserialize(JSON.stringify(o), T0).settings.pet, 'gato');
  o.settings.pet = 'xyz';
  assert.equal(E.deserialize(JSON.stringify(o), T0).settings.pet, 'gato');
});

test('pets: dado e nome do pet', () => {
  const E = eng();
  for (const tipo of Object.keys(CONFIG.pets.tipos)) {
    assert.ok(CONFIG.pets.nomes[tipo].length >= 12, tipo);
    for (let i = 0; i < 20; i++) {
      const n = E.petNameIdea(tipo, 'Mingau');
      assert.ok(n && n !== 'Mingau' && n.length <= CONFIG.pets.maximoLetras, n);
    }
  }
  const s = E.newGame(T0);
  assert.equal(E.setPetName(s, '  <b>Mingau</b> do Bairro Grande Demais '), true);
  assert.ok(!/[<>]/.test(s.settings.petNome));
  assert.ok(s.settings.petNome.length <= CONFIG.pets.maximoLetras);
  assert.equal(E.setPetName(s, '   '), false);
});

// ---------- Faísca ----------
const andar = (E, s, de, ate) => { for (let t = de; t <= ate; t++) E.advance(s, T0 + t * 1000); };
// anda segundo a segundo até o Faísca brilhar; devolve o segundo em que parou
const ateBrilhar = (E, s) => { for (let t = 1; t <= CONFIG.faisca.intervaloSeg[1] + 2; t++) { E.advance(s, T0 + t * 1000); if (E.faiscaState(s).pedindo) return t; } return -1; };
function comFaisca(rng) {
  const E = eng(null, rng || (() => 0.5)); const s = E.newGame(T0);
  s.daily.day = '2026-12-11';
  E.markAlfa(s, '2026-12-11'); E.setPet(s, 'faisca');
  return { E, s };
}

test('Faísca: só ativo para alfa com o Faísca escolhido', () => {
  const { E, s } = comFaisca();
  assert.equal(E.faiscaAtivo(s), true);
  E.setPet(s, 'gato');
  assert.equal(E.faiscaAtivo(s), false);
  assert.equal(E.faiscaState(s), null);
  const E2 = eng(); const s2 = E2.newGame(T0);
  assert.equal(E2.faiscaAtivo(s2), false);
  assert.equal(E2.tapFaisca(s2).ok, false);
});

test('Faísca: brilha com o jogo aberto e o toque traz um cliente dourado', () => {
  const { E, s } = comFaisca();
  assert.equal(E.faiscaState(s).pedindo, false);
  assert.ok(ateBrilhar(E, s) >= CONFIG.faisca.intervaloSeg[0]);
  assert.equal(E.faiscaState(s).pedindo, true);
  assert.equal(E.tapFaisca(s).ok, true);
  assert.equal(E.faiscaState(s).pedindo, false);
  assert.equal(E.tapFaisca(s).ok, false, 'sem brilho não dá para tocar de novo');
  const c = E.rollCustomer(s);
  assert.equal(c.vip, true); assert.equal(c.dourado, true);
  const r = E.spendRange(s);
  assert.ok(c.valor >= CONFIG.faisca.douradoMinutos * E.salesPerMin(s) - 0.01, String(c.valor));
  assert.ok(!E.rollCustomer(s).dourado, 'só um cliente dourado por toque');
  assert.equal(s.stats.faiscaToques, 1);
});

test('Faísca: o brilho passa sem toque e na crise o toque falha', () => {
  const { E, s } = comFaisca();
  const t = ateBrilhar(E, s);
  assert.equal(E.faiscaState(s).pedindo, true);
  andar(E, s, t + 1, t + CONFIG.faisca.janelaSeg + 1);
  assert.equal(E.faiscaState(s).pedindo, false);
  const b = comFaisca();
  ateBrilhar(b.E, b.s);
  b.s.crisis = { used: {}, startedAt: T0 };
  assert.equal(b.E.tapFaisca(b.s).ok, false);
});

test('Faísca: guardião espanta 1 problema por dia', () => {
  const { E, s } = comFaisca();
  s.nextProblemAt = T0 + 2000;
  andar(E, s, 1, 2);
  const r = E.advance(s, T0 + 3000);
  assert.equal(s.problems.length, 0);
  assert.equal(s.faisca.guardiaoDia, '2026-12-11');
  s.nextProblemAt = T0 + 5000;
  andar(E, s, 4, 6);
  assert.equal(s.problems.length, 1, 'o segundo problema do dia nasce');
  E.startDay(s, '2026-12-12');
  s.nextProblemAt = T0 + 8000;
  andar(E, s, 7, 9);
  assert.equal(s.problems.length, 1, 'dia novo: espanta de novo');
});

test('Faísca: guardião avisa no relatório', () => {
  const { E, s } = comFaisca();
  s.nextProblemAt = T0 + 1500;
  const r = E.advance(s, T0 + 2000);
  assert.ok(CONFIG.problemas.tipos[r.guardiao], String(r.guardiao));
});

test('Faísca: 12 h fora espantam no máximo 1 problema', () => {
  const { E, s } = comFaisca();
  E.advance(s, T0 + 1000);
  const antes = s.problems.length;
  const r = E.advance(s, T0 + 12 * 3600 * 1000);
  assert.ok(r.guardiao);
  assert.ok(s.problems.length >= antes);
  assert.equal(s.faisca.guardiaoDia, '2026-12-11');
});

test('Faísca: sem Faísca os problemas nascem normalmente', () => {
  const E = eng(null, () => 0.5); const s = E.newGame(T0);
  s.daily.day = '2026-12-11';
  s.nextProblemAt = T0 + 1500;
  const r = E.advance(s, T0 + 2000);
  assert.equal(s.problems.length, 1); assert.ok(!r.guardiao);
});

test('Faísca: o dia do guardião sobrevive à venda e ao save; save antigo abre', () => {
  const { E, s } = comFaisca();
  s.faisca.guardiaoDia = '2026-12-11';
  s.earnedThisRun = 1e12;
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(n.faisca.guardiaoDia, '2026-12-11');
  const d = E.deserialize(E.serialize(n), T0 + 2000);
  assert.equal(d.faisca.guardiaoDia, '2026-12-11');
  const o = JSON.parse(E.serialize(n)); delete o.faisca;
  const v = E.deserialize(JSON.stringify(o), T0 + 2000);
  assert.equal(v.faisca.guardiaoDia, '');
  assert.equal(v.faisca.dourado, false);
});

test('revisão: cliente dourado não desiste na prateleira vazia', () => {
  const { E, s } = comFaisca();
  ateBrilhar(E, s);
  assert.equal(E.tapFaisca(s).ok, true);
  const c = E.rollCustomer(s);
  s.prateleira = 0;
  assert.equal(E.takeForCustomer(s, c), 'pegou');
  assert.equal(s.prateleira, 0);
  assert.ok(E.receivePurchase(s, c) > 0);
});

test('revisão: fila cheia com o jogo fechado não gasta o guardião', () => {
  const { E, s } = comFaisca();
  E.advance(s, T0 + 1000);
  while (s.problems.length < E.maxPending(s)) s.problems.push({ id: s.nextId++, type: 'boleto', amount: 1, createdAt: T0, juros: 0 });
  s.nextProblemAt = T0 + 2000;
  const r = E.advance(s, T0 + 3 * 3600 * 1000);
  assert.ok(!r.guardiao, 'não espantou nada (o problema nem ia entrar)');
  assert.equal(s.faisca.guardiaoDia, '');
});

test('alfa: encerra no domingo 13/12/2026 (config real)', () => {
  const E = eng();
  const a = E.newGame(T0); E.markAlfa(a, '2026-12-13'); assert.equal(a.alfa, true);
  const b = E.newGame(T0); E.markAlfa(b, '2026-12-14'); assert.ok(!b.alfa);
});
