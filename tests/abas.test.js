// Interface com abas: modo do botão rápido e bolinhas de aviso. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = () => createEngine(CONFIG, () => 0.5);

test('modo do botão rápido: padrão "melhor" em save novo e antigo', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(s.settings.rapidoModo, 'melhor');
  const velho = JSON.parse(JSON.stringify(s)); delete velho.settings.rapidoModo;
  assert.equal(E.deserialize(JSON.stringify(velho), T0).settings.rapidoModo, 'melhor');
  velho.settings.rapidoModo = 'xyz';
  assert.equal(E.deserialize(JSON.stringify(velho), T0).settings.rapidoModo, 'melhor');
});

test('modo "barato": sugere a evolução de menor preço do ramo', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9;
  const abertas = E.upgradesForRamo(s).filter((k) => s.upgrades[k] < CONFIG.melhorias[k].nivelMaximo);
  const maisBarata = abertas.reduce((a, k) => (E.upgradeCost(s, k) < E.upgradeCost(s, a) ? k : a));
  const r = E.bestUpgrade(s, 'barato');
  assert.equal(r.key, maisBarata);
  assert.ok(abertas.every((k) => E.upgradeCost(s, k) >= r.custo));
  assert.ok(E.upgradesForRamo(s).includes(r.key));
});

test('modo salvo é usado sem passar o argumento; inválido é rejeitado', () => {
  const E = eng(); const s = E.newGame(T0); s.cash = 1e9;
  assert.equal(E.setRapidoModo(s, 'xyz'), false);
  assert.equal(E.setRapidoModo(s, 'barato'), true);
  assert.equal(E.bestUpgrade(s).key, E.bestUpgrade(s, 'barato').key);
});

test('modo "barato" some na crise e passa para a loja nova', () => {
  const E = eng(); const s = E.newGame(T0); E.setRapidoModo(s, 'barato');
  s.crisis = { used: {} };
  assert.equal(E.bestUpgrade(s, 'barato'), null);
  s.crisis = null; s.earnedThisRun = 1e12;
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(n.settings.rapidoModo, 'barato');
});

test('bolinha da aba Crescer: acende com dinheiro, apaga sem', () => {
  const E = eng(); const s = E.newGame(T0);
  s.cash = 1e9; assert.equal(E.avisosAbas(s).crescer, true);
  s.cash = 0; assert.equal(E.avisosAbas(s).crescer, false);
});

test('bolinha da aba Progresso: estrela, conquista nova e missão pronta', () => {
  const E = eng(); const s = E.newGame(T0);
  s.daily.missions = []; s.daily.semana = null;
  assert.equal(E.avisosAbas(s).progresso, false);
  s.stars = 1; assert.equal(E.avisosAbas(s).progresso, true);
  s.stars = 0;
  s.achievements = { primeiraVenda: true };
  assert.equal(E.avisosAbas(s).progresso, true);
  E.marcarConquistasVistas(s);
  assert.equal(E.avisosAbas(s).progresso, false);
  s.daily.missions = [{ tipo: Object.keys(CONFIG.missoes.tipos)[0], meta: 1, base: -5, recompensa: 1, claimed: false }];
  assert.equal(E.avisosAbas(s).progresso, true);
  s.daily.missions[0].claimed = true;
  assert.equal(E.avisosAbas(s).progresso, false);
});

test('save antigo sem conquistasVistas não acende bolinha falsa', () => {
  const E = eng(); const s = E.newGame(T0);
  s.achievements = { a: true, b: true }; s.daily.missions = []; s.daily.semana = null;
  const velho = JSON.parse(JSON.stringify(s)); delete velho.settings.conquistasVistas;
  const r = E.deserialize(JSON.stringify(velho), T0);
  r.daily.missions = []; r.daily.semana = null;
  assert.equal(r.settings.conquistasVistas, 2);
  assert.equal(E.avisosAbas(r).progresso, false);
});

test('bolinha da Crescer: só acende quando dá para comprar algo que não dava na última visita à aba', () => {
  const E = eng(); const s = E.newGame(T0); s.tutorialDone = true;
  const k = E.upgradesForRamo(s)[0], custo = E.upgradeCost(s, k);
  s.cash = custo * 1.5;
  assert.equal(E.avisosAbas(s).crescer, true);      // nunca abriu a aba nesta loja
  E.marcarCrescerVisto(s);
  assert.equal(E.avisosAbas(s).crescer, false);     // viu e não comprou: apaga
  s.cash = custo * 1.6;
  assert.equal(E.avisosAbas(s).crescer, false);     // o mesmo continua comprável: segue apagada
  s.cash = 1e12;
  assert.equal(E.avisosAbas(s).crescer, true);      // agora dá para algo que antes não dava
  E.marcarCrescerVisto(s);
  s.run += 1;                                       // loja nova volta a acender s.cash = custo * 1.5;
  assert.equal(E.avisosAbas(s).crescer, true);
  s.settings.crescerVisto = 'lixo';                 // save estranho não quebra
  assert.equal(E.avisosAbas(s).crescer, true);
});
