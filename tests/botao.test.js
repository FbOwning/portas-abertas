// Botão rápido de evolução e chave da música. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);
const base = (s) => ({ ...s, frenzy: null, event: null, peca: s.peca && { ...s.peca, poderAte: 0, bonus: null }, upgrades: { ...s.upgrades } });
function ganho(E, s, k) {
  const a = base(s), b = base(s); b.upgrades[k] += 1;
  return E.openProfitPerMin(b) - E.openProfitPerMin(a);
}
const maxar = (s, ks) => ks.forEach((k) => { s.upgrades[k] = CONFIG.melhorias[k].nivelMaximo; });

test('bestUpgrade: escolhe o maior ganho por real', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9;
  const g1 = E.upgradesForRamo(s).filter((k) => ganho(E, s, k) > 1e-9);
  assert.ok(g1.length >= 2);
  const melhor = g1.reduce((a, k) => (ganho(E, s, k) / E.upgradeCost(s, k) > ganho(E, s, a) / E.upgradeCost(s, a) ? k : a));
  const r = E.bestUpgrade(s);
  assert.equal(r.key, melhor); assert.equal(r.grupo, 1); assert.equal(r.nivel, s.upgrades[melhor] + 1);
  assert.ok(!g1.includes('megafone') && g1.includes('atendimento'), g1.join());
});

test('bestUpgrade: Megafone, Estoque e melhoria da peça só no 2º grupo, pela mais barata', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9; s.ramo = 'padaria';
  const g1 = E.upgradesForRamo(s).filter((k) => ganho(E, s, k) > 1e-9);
  for (const k of g1) s.upgrades[k] = CONFIG.melhorias[k].nivelMaximo + 200; // fechadas de vez (o ⭐ tem limite de 200)
  const resto = E.upgradesForRamo(s).filter((k) => s.upgrades[k] < CONFIG.melhorias[k].nivelMaximo + 200);
  const r = E.bestUpgrade(s);
  assert.equal(r.grupo, 2);
  assert.equal(r.custo, Math.min(...resto.map((k) => E.upgradeCost(s, k))));
  assert.ok(!CONFIG.melhorias[r.key].ramo || CONFIG.melhorias[r.key].ramo === 'padaria');
});

test('bestUpgrade: Megafone e melhoria da peça entram quando custam até 10% da próxima, nunca antes (7.4.1)', () => {
  const E = eng(); const s = E.newGame(T0, { run: 6, wins: 5 }); s.ramo = 'salao';
  const entrou = {};
  for (let i = 0; i < 70; i++) {
    s.cash = 1e15;
    const r = E.bestUpgrade(s), apoio = r.key === 'megafone' || !!CONFIG.melhorias[r.key].ramo;
    assert.equal(r.grupo, apoio ? 2 : 1);
    if (apoio) {
      if (!(r.key in entrou)) entrou[r.key] = i;
      const g1 = E.upgradesForRamo(s).filter((k) => ganho(E, s, k) > 1e-9);
      const principal = g1.reduce((a, k) => (ganho(E, s, k) / E.upgradeCost(s, k) > ganho(E, s, a) / E.upgradeCost(s, a) ? k : a));
      assert.ok(r.custo <= CONFIG.rapidoApoio * E.upgradeCost(s, principal));
    }
    E.buyUpgrade(s, r.key);
  }
  assert.ok(entrou.cadeiraPremium > 0 && entrou.megafone > 0, JSON.stringify(entrou));
  assert.ok(s.upgrades.megafone >= 5 && s.upgrades.cadeiraPremium >= 5);
});

test('bestUpgrade: no máximo sugere ⭐; só no limite dos ⭐ diz tudoMax', () => {
  const E = eng(); const s = E.newGame(T0);
  maxar(s, E.upgradesForRamo(s));
  assert.ok(E.bestUpgrade(s).key);
  for (const k of E.upgradesForRamo(s)) s.upgrades[k] = CONFIG.melhorias[k].nivelMaximo + 200;
  assert.deepEqual(E.bestUpgrade(s), { tudoMax: true });
});

test('bestUpgrade: some na crise e falida', () => {
  const E = eng(); const s = E.newGame(T0);
  s.crisis = { since: T0 }; assert.equal(E.bestUpgrade(s), null);
  s.crisis = null; s.bankrupt = true; assert.equal(E.bestUpgrade(s), null);
});

test('bestUpgrade: dinheiro exato compra, R$ 1 a menos falta 1', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9;
  const k = E.bestUpgrade(s).key; const c = E.upgradeCost(s, k);
  s.cash = c; let r = E.bestUpgrade(s); assert.equal(r.pode, true); assert.equal(r.falta, 0);
  s.cash = c - 1; r = E.bestUpgrade(s); assert.equal(r.pode, false); assert.equal(r.falta, 1);
});

test('bestUpgrade: Frenesi ativo não muda a sugestão', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9;
  const sem = E.bestUpgrade(s).key;
  s.frenzy = { until: T0 + 60000 };
  assert.equal(E.bestUpgrade(s).key, sem);
});

test('settings: save antigo sem musica abre com musica false', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(s.settings.musica, false);
  delete s.settings.musica;
  const r = E.deserialize(JSON.stringify(s), T0);
  assert.equal((r.state || r).settings.musica, false);
});

test('botão rápido não recria o conteúdo com innerHTML (o clique se perdia no PC e no iPhone)', () => {
  const ui = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'ui.js'), 'utf8');
  const i = ui.indexOf('function desenharBotaoRapido()'), corpo = ui.slice(i, ui.indexOf('function desenharBotaoPeca', i));
  assert.ok(i > 0 && corpo.length > 200);
  assert.ok(!/innerHTML\s*=[^=]/.test(corpo), 'use trocar(), que muda só o texto');
});
