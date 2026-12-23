// Atualização 3a — missões semanais. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const eng = (rng) => createEngine(CONFIG, rng || Math.random);

test('semana: a chave é a segunda-feira', () => {
  const E = eng();
  assert.equal(E.weekKey('2026-12-11'), '2026-12-07'); // sexta
  assert.equal(E.weekKey('2026-12-07'), '2026-12-07'); // segunda
  assert.equal(E.weekKey('2026-12-13'), '2026-12-07'); // domingo
  assert.equal(E.weekKey('2026-12-14'), '2026-12-14');
  assert.equal(E.weekKey('2027-01-01'), '2026-12-28'); // virada do ano
});

test('semana: cria 3 missões diferentes e não recria na mesma semana', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(E.refreshWeekly(s, '2026-12-08'), true);
  const m = s.daily.semana.missions;
  assert.equal(m.length, CONFIG.missoesSemana.porSemana);
  assert.equal(new Set(m.map((x) => x.tipo)).size, m.length);
  assert.ok(m.every((x) => x.recompensa > 0 && x.meta > 0 && !x.claimed));
  assert.equal(E.refreshWeekly(s, '2026-12-13'), false);
  assert.equal(s.daily.semana.missions, m);
  assert.equal(E.refreshWeekly(s, '2026-12-14'), true, 'semana nova substitui');
  assert.equal(s.daily.semana.key, '2026-12-14');
  assert.equal(s.daily.semana.estrela, false);
});

test('semana: resgatar só com a meta feita, fora da crise', () => {
  const E = eng(); const s = E.newGame(T0);
  E.refreshWeekly(s, '2026-12-08');
  const m = s.daily.semana.missions[0];
  assert.equal(E.claimWeekly(s, 0), 0);
  const def = CONFIG.missoesSemana.tipos[m.tipo];
  if (def.stat === 'wins') s.wins += m.meta; else s.stats[def.stat] = (s.stats[def.stat] || 0) + m.meta;
  assert.equal(E.weeklyProgress(s, m).pronto, true);
  s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.claimWeekly(s, 0), 0);
  s.crisis = null;
  const caixa = s.cash;
  assert.equal(E.claimWeekly(s, 0), m.recompensa);
  assert.equal(s.cash, caixa + m.recompensa);
  assert.equal(E.claimWeekly(s, 0), 0, 'não resgata duas vezes');
});

test('semana: a estrela só depois das 3, e uma vez só', () => {
  const E = eng(); const s = E.newGame(T0);
  E.refreshWeekly(s, '2026-12-08');
  assert.equal(E.claimWeeklyStar(s), false);
  s.daily.semana.missions.forEach((m, i) => {
    const def = CONFIG.missoesSemana.tipos[m.tipo];
    if (def.stat === 'wins') s.wins += m.meta; else s.stats[def.stat] = (s.stats[def.stat] || 0) + m.meta;
    if (i < 2) E.claimWeekly(s, i);
  });
  assert.equal(E.claimWeeklyStar(s), false, 'falta resgatar a 3ª');
  E.claimWeekly(s, 2);
  const st = s.stars;
  assert.equal(E.claimWeeklyStar(s), true);
  assert.equal(s.stars, st + CONFIG.missoesSemana.estrelas);
  assert.equal(E.claimWeeklyStar(s), false);
});

test('semana: "venda 1 loja" conta a venda feita na semana e sobrevive à venda', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.missoesSemana.porSemana = 1;
  C.missoesSemana.tipos = { vender: C.missoesSemana.tipos.vender };
  const E = createEngine(C, Math.random); const s = E.newGame(T0);
  E.refreshWeekly(s, '2026-12-08');
  assert.equal(E.weeklyProgress(s, s.daily.semana.missions[0]).pronto, false);
  s.wins = s.daily.semana.missions[0].base + s.daily.semana.missions[0].meta - 1; // falta 1
  s.earnedThisRun = 1e12;
  const n = E.sellStore(s, T0 + 1000);
  assert.equal(n.daily.semana.key, '2026-12-07');
  assert.equal(E.weeklyProgress(n, n.daily.semana.missions[0]).pronto, true);
});

test('semana: save antigo sem semana abre', () => {
  const E = eng(); const o = JSON.parse(E.serialize(E.newGame(T0)));
  delete o.daily.semana;
  const s = E.deserialize(JSON.stringify(o), T0);
  assert.equal(E.refreshWeekly(s, '2026-12-08'), true);
});

test('semana: a meta de vender lojas acompanha as vitórias', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.missoesSemana.porSemana = 1;
  C.missoesSemana.tipos = { vender: C.missoesSemana.tipos.vender };
  const E = createEngine(C, Math.random);
  for (const [wins, meta] of [[0, 3], [3, 3], [4, 2], [7, 2], [8, 1], [40, 1]]) {
    const s = E.newGame(T0); s.wins = wins;
    E.refreshWeekly(s, '2026-12-08');
    assert.equal(s.daily.semana.missions[0].meta, meta, `com ${wins} vitórias`);
  }
});

test('semana: o prêmio cresce com a loja, nunca diminui, e missão antiga mantém o valor', () => {
  const E = eng(); const s = E.newGame(T0);
  E.refreshWeekly(s, '2026-12-08');
  const m = s.daily.semana.missions[0], antes = m.recompensa;
  assert.equal(E.weeklyReward(s, m), antes);
  s.upgrades.atendimento = 5; s.upgrades.divulgacao = 5;
  for (const k of Object.keys(CONFIG.melhorias)) if (CONFIG.melhorias[k].bonusVendas) s.upgrades[k] = 3;
  const maior = E.weeklyReward(s, m);
  assert.ok(maior > antes);
  for (const k of Object.keys(s.upgrades)) s.upgrades[k] = 0;
  m.recompensa = maior;
  assert.equal(E.weeklyReward(s, m), maior);
  delete m.minutos; m.recompensa = 7;
  assert.equal(E.weeklyReward(s, m), 7);
});
