// Atualização 1 — Equilíbrio. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const T0 = 1_700_000_000_000;
const meio = () => 0.5;
function engine(rng = meio, config = CONFIG) { return createEngine(config, rng); }

// ---------------- Tamanho do ponto ----------------
test('ponto: 1ª loja tem tamanho 1 e o começo não muda', () => {
  const E = engine(); const s = E.newGame(T0);
  assert.equal(E.storeSize(s), 1);
  assert.equal(E.upgradeCost(s, 'estoque'), CONFIG.melhorias.estoque.custoBase);
  assert.equal(E.hireCost(s, 'caixa'), CONFIG.funcionarios.caixa.custo);
});

test('ponto: cada venda aumenta o tamanho e, lá na frente, acompanha a meta', () => {
  const E = engine(); const s = E.newGame(T0);
  const tam = (w) => { s.wins = w; return E.storeSize(s); };
  for (let w = 0; w < 12; w++) assert.ok(tam(w + 1) > tam(w));
  assert.ok(Math.abs(tam(11) / tam(10) / CONFIG.metas.crescimento - 1) < 0.02); // quase o ritmo da meta
});

test('ponto: vendas, gasto e custos crescem com o tamanho; clientes não', () => {
  const E = engine(); const a = E.newGame(T0); const b = E.newGame(T0); b.wins = 4;
  const k = E.storeSize(b);
  assert.ok(Math.abs(E.baseSalesPerMin(b) / E.baseSalesPerMin(a) - k) < 1e-9);
  assert.ok(Math.abs(E.spendRange(b).min / E.spendRange(a).min - k) < 1e-9);
  assert.equal(E.clientsPerMin(b), E.clientsPerMin(a));
  assert.equal(E.upgradeCost(b, 'estoque'), Math.round(CONFIG.melhorias.estoque.custoBase * k));
  assert.equal(E.hireCost(b, 'caixa'), Math.round(CONFIG.funcionarios.caixa.custo * k));
});

test('rede: loja vendida vira filial e paga um pouco por minuto', () => {
  const E = engine(); let s = E.newGame(T0); s.nomeLoja = 'Cantinho'; s.earnedThisRun = E.goal(s);
  const antes = E.baseSalesPerMin(s);
  s = E.sellStore(s, T0, 'loja');
  assert.equal(s.rede.length, 1);
  assert.deepEqual(s.rede[0], { nome: 'Cantinho', ramo: 'loja', porMin: antes * CONFIG.rede.fracao });
  assert.ok(Math.abs(E.networkPerMin(s) - antes * CONFIG.rede.fracao) < 1e-9);
  const sem = JSON.parse(JSON.stringify(s)); sem.rede = [];
  for (const x of [s, sem]) x.nextProblemAt = T0 + 1e9;
  const r1 = E.advance(s, T0 + 10 * 60000), r2 = E.advance(sem, T0 + 10 * 60000);
  assert.ok(Math.abs((r1.sales - r2.sales) - 10 * E.networkPerMin(s)) < 1e-6);
  assert.ok(Math.abs((s.cash - sem.cash) - 10 * E.networkPerMin(s)) < 1e-6);
});
test('rede: não paga durante a crise', () => {
  const E = engine(); const s = E.newGame(T0); s.rede = [{ nome: 'X', ramo: 'loja', porMin: 100 }];
  s.cash = 0; s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.networkPerMin(s), 0);
  E.advance(s, T0 + 60 * 60000); assert.equal(s.cash, 0);
});
test('rede: save antigo com lojas vendidas ganha filiais genéricas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; delete s.rede;
  const t = E.deserialize(JSON.stringify(s), T0);
  assert.equal(t.rede.length, 3);
  assert.ok(t.rede.every((f) => f.porMin > 0 && f.ramo === 'loja' && /nº/.test(f.nome)));
  assert.equal(t.cash, s.cash); assert.equal(E.goal(t), E.goal(s));
});

test('despesa: 1ª e 2ª loja iguais a hoje', () => {
  const E = engine(); const s = E.newGame(T0);
  for (const w of [0, 1]) { s.wins = w; assert.equal(E.taxPerMin(s), 0); }
  s.wins = 0; assert.equal(E.expensesPerMin(s), CONFIG.despesasPorMinuto);
});
test('despesa: da 3ª loja em diante tem aluguel maior e imposto sobre as vendas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 2;
  assert.ok(Math.abs(E.taxPerMin(s) - E.salesPerMin(s) * CONFIG.despesa.imposto) < 1e-9);
  assert.ok(E.expensesPerMin(s) > CONFIG.despesasPorMinuto * E.storeSize(s));
});
test('despesa: Contador reduz também o imposto', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; const sem = E.expensesPerMin(s);
  s.upgrades.contador = 2; assert.ok(Math.abs(E.expensesPerMin(s) - sem * (1 - 2 * CONFIG.melhorias.contador.menosDespesas)) < 1e-6);
});

function emCrise(E, s) { s.cash = 0; s.crisis = { used: {}, startedAt: s.lastTick }; return s; }
test('crise: empréstimo vira dívida de 1,3× e o banco nega outro', () => {
  const E = engine(); const s = emCrise(E, E.newGame(T0));
  const r = E.crisisAction(s, 'emprestimo');
  assert.ok(r.success && r.recovered);
  assert.equal(s.divida, Math.round(r.amount * 1.3));
  emCrise(E, s);
  assert.deepEqual(E.crisisPreview(s, 'emprestimo').disponivel, false);
  assert.equal(E.crisisPreview(s, 'emprestimo').motivo, 'O banco não empresta com dívida aberta');
});
test('crise: dívida é paga com 20% das vendas e nunca fica negativa', () => {
  const E = engine(); const s = E.newGame(T0); s.divida = 100; s.nextProblemAt = T0 + 1e12;
  const ref = JSON.parse(JSON.stringify(s)); ref.divida = 0;
  E.advance(s, T0 + 2 * HORA); E.advance(ref, T0 + 2 * HORA);
  assert.equal(s.divida, 0);
  assert.ok(Math.abs(s.cash - (ref.cash - 100)) < 1e-6);
  assert.ok(Math.abs(s.earnedThisRun - ref.earnedThisRun) < 1e-6); // a dívida não tira da meta
});
test('crise: família só uma vez por dia', () => {
  const E = engine(() => 0.1); const s = emCrise(E, E.newGame(T0)); s.daily.day = '2026-12-09';
  assert.ok(E.crisisAction(s, 'familia', '2026-12-09').recovered);
  emCrise(E, s);
  assert.equal(E.crisisPreview(s, 'familia', '2026-12-09').disponivel, false);
  assert.equal(E.crisisPreview(s, 'familia', '2026-12-09').motivo, 'A família já ajudou hoje');
  assert.equal(E.crisisPreview(s, 'familia').disponivel, false); // sem dia: usa o dia do jogo
  assert.equal(E.crisisPreview(s, 'familia', '2026-12-10').disponivel, true);
});
test('crise: cortar custos corta mais a cada crise seguida', () => {
  const E = engine(); const s = E.newGame(T0); s.nextProblemAt = T0 + 1e12;
  const fatores = [];
  for (let i = 0; i < 4; i++) {
    emCrise(E, s);
    E.crisisAction(s, 'cortarCustos');
    fatores.push(E.debuffFactor(s, 'corte', 'gasto'));
  }
  assert.deepEqual(fatores, [0.80, 0.70, 0.60, 0.60]);
});
test('crise: crises seguidas rendem 20% menos e esquecem depois de 2 h', () => {
  const E = engine(); const s = emCrise(E, E.newGame(T0));
  const cheio = E.crisisPreview(s, 'liquidacao').min;
  E.crisisAction(s, 'liquidacao');
  emCrise(E, s);
  assert.equal(E.crisisPreview(s, 'liquidacao').min, Math.round(cheio * 0.8));
  s.lastTick = s.ultimaCriseFim + 2 * HORA; s.crisis.startedAt = s.lastTick; // a crise nova começou 2 h depois
  assert.equal(E.crisisPreview(s, 'liquidacao').min, cheio);
});

function comEncomenda(E, s) {
  s.order = E.makeOrder(s, s.lastTick); E.acceptOrder(s); s.nextProblemAt = T0 + 1e12; s.nextEventAt = T0 + 1e12;
  return s.order;
}
test('encomenda: pede 100% dos clientes esperados', () => {
  const E = engine(); const s = E.newGame(T0);
  const o = E.makeOrder(s, T0);
  assert.equal(o.ritmo, 6);
  assert.equal(o.meta, 15);
  assert.equal(E.orderMeta(s, o), 15);
});
test('encomenda: chuva reduz o pedido pelo tempo de chuva', () => {
  const E = engine(); const s = E.newGame(T0); const o = comEncomenda(E, s);
  s.event = { type: 'chuva', until: T0 + 60000 };
  for (let t = 1; t <= 90; t++) E.advance(s, T0 + t * 1000); // 60 s de chuva, depois 30 s sem
  assert.equal(E.orderMeta(s, o), 12);
});
test('encomenda: nunca abaixo do mínimo', () => {
  const E = engine(); const s = E.newGame(T0); const o = comEncomenda(E, s);
  o.meta = 5; o.ritmo = 4; // 90 s de chuva perdem 3 clientes: 5 − 3 = 2, mas o mínimo é 4
  s.event = { type: 'chuva', until: T0 + 90000 };
  for (let t = 1; t <= 149; t++) E.advance(s, T0 + t * 1000);
  assert.equal(E.orderMeta(s, o), CONFIG.encomendas.metaMinima);
});
test('encomenda: chegar ao pedido descontado conclui', () => {
  const E = engine(); const s = E.newGame(T0); const o = comEncomenda(E, s);
  o.desconto = 5; // pedido 10
  for (let i = 0; i < 9; i++) E.receivePurchase(s, { valor: 1, vip: false });
  assert.equal(o.status, 'ativa');
  E.receivePurchase(s, { valor: 1, vip: false });
  assert.equal(o.status, 'concluida');
});

test('contador: boletos e multas mais baratos', () => {
  const E = engine(); const s = E.newGame(T0);
  for (const tipo of ['boleto', 'calote', 'fiscal']) {
    const p = E.makeProblem(s, T0); p.type = tipo; if (tipo === 'boleto') p.juros = p.juros || 10;
    const sem = E.problemCost(s, p).total;
    s.upgrades.contador = 5; const com = E.problemCost(s, p).total; s.upgrades.contador = 0;
    assert.ok(Math.abs(com - sem * 0.90) < 1e-6, tipo);
  }
});
test('loja online: +5% de vendas por nível', () => {
  const E = engine(); const s = E.newGame(T0); const sem = E.baseSalesPerMin(s);
  s.upgrades.lojaOnline = 2; assert.ok(Math.abs(E.baseSalesPerMin(s) - sem * 1.10) < 1e-9);
});
test('loja online: mostra o que vendeu nas horas extras', () => {
  const E = engine(); let s = E.newGame(T0); s.upgrades.lojaOnline = 2; s.nextProblemAt = T0 + 1e12;
  const vpm = E.salesPerMin(s);
  let r = E.advance(s, T0 + 12 * HORA);
  // 2 h extras inteiras + a parte dos +10% nas 8 h normais
  assert.ok(Math.abs(r.lojaOnline - (vpm * 120 + vpm * 480 * (1 - 1 / 1.10))) < 1e-6);
});
test('loja online: fora por pouco tempo mostra a parte dos +5% por nível (sem contar a rede)', () => {
  const E = engine(); const s = E.newGame(T0, { wins: 3 }); s.upgrades.lojaOnline = 2; s.nextProblemAt = T0 + 1e12;
  s.rede = [{ nome: 'Filial', ramo: 'loja', porMin: 50 }]; s.cash = 1e9;
  const vpm = E.salesPerMin(s);
  const r = E.advance(s, T0 + 2 * HORA);
  assert.ok(Math.abs(r.lojaOnline - vpm * 120 * (1 - 1 / 1.10)) < 1e-6, String(r.lojaOnline));
  const s0 = E.newGame(T0); s0.nextProblemAt = T0 + 1e12;
  assert.equal(E.advance(s0, T0 + 2 * HORA).lojaOnline, 0); // sem Loja online, nada
});

test('missões: renovam depois de 8 h, mesmo sem terminar', () => {
  const E = engine(); const s = E.newGame(T0);
  assert.equal(E.refreshMissions(s, T0), true);
  assert.equal(s.daily.missions.length, CONFIG.missoes.porDia);
  s.daily.missions[0].claimed = true;
  assert.equal(E.refreshMissions(s, T0 + 8 * HORA - MIN), false);
  assert.equal(E.nextMissionsAt(s), T0 + 8 * HORA);
  assert.equal(E.refreshMissions(s, T0 + 8 * HORA), true);
  assert.ok(s.daily.missions.every((m) => m.claimed === false));
});
test('missões: 20 h fora rendem só uma rodada nova', () => {
  const E = engine(); const s = E.newGame(T0);
  assert.equal(E.refreshMissions(s, T0), true);
  assert.equal(E.refreshMissions(s, T0 + 20 * HORA), true);
  assert.equal(E.refreshMissions(s, T0 + 20 * HORA), false);
  assert.equal(s.daily.missionsAt, T0 + 20 * HORA);
});
test('missões: save antigo sem missionsAt mantém as missões do dia até 8 h depois de abrir', () => {
  const E = engine(); const s = E.newGame(T0); E.refreshMissions(s, T0);
  const antigas = JSON.stringify(s.daily.missions);
  delete s.daily.missionsAt;
  const t = E.deserialize(JSON.stringify(s), T0 + HORA);
  assert.equal(t.daily.missionsAt, T0 + HORA);
  assert.equal(E.refreshMissions(t, T0 + HORA), false);
  assert.equal(JSON.stringify(t.daily.missions), antigas);
});
test('missões: recompensa pela metade', () => {
  for (const def of Object.values(CONFIG.missoes.tipos)) assert.ok(def.minutosDeVenda <= 20);
});

test('crise: dívida pequena numa loja gigante não trava o tempo', () => {
  const E = engine(); const s = E.newGame(T0); s.nextProblemAt = T0 + 1e12;
  s.wins = 60; s.cash = 1e20; s.divida = 1; // paga em menos de um "tique" do relógio
  E.advance(s, T0 + HORA);
  assert.equal(s.divida, 0); assert.equal(s.lastTick, T0 + HORA);
});

// ---------- Correções da revisão final ----------
test('revisão: chuva que baixa o pedido até o que já foi feito conclui a encomenda', () => {
  const E = engine(); const s = E.newGame(T0); const o = comEncomenda(E, s);
  o.meta = 12; o.feitos = 11; o.ritmo = 6;
  s.event = { type: 'chuva', until: T0 + 90000 };
  for (let t = 1; t <= 30; t++) E.advance(s, T0 + t * 1000); // perde ~1,5 cliente: pedido 11 (feito)
  assert.equal(o.status, 'concluida');
});
test('revisão: esperar parado na crise não apaga as crises seguidas', () => {
  const E = engine(); const s = emCrise(E, E.newGame(T0));
  const cheio = E.crisisPreview(s, 'liquidacao').min;
  E.crisisAction(s, 'liquidacao');
  s.lastTick += 30 * MIN; emCrise(E, s);           // nova crise 30 min depois
  E.advance(s, s.lastTick + 3 * HORA);              // fica 3 h parado na crise
  assert.equal(E.crisisPreview(s, 'liquidacao').min, Math.round(cheio * 0.8));
});
test('revisão: vender a loja não perdoa a dívida', () => {
  const E = engine(); const s = E.newGame(T0); s.divida = 500; s.earnedThisRun = E.goal(s);
  const n = E.sellStore(s, T0, 'loja');
  assert.equal(n.divida, 500);
  assert.equal(E.restart(n, T0).divida, 0); // a falência zera tudo
});
test('revisão: saldo por minuto conta rede e dívida', () => {
  const E = engine(); const s = E.newGame(T0); s.rede = [{ nome: 'X', ramo: 'loja', porMin: 3 }]; s.divida = 1000;
  assert.ok(Math.abs(E.netPerMin(s) - (E.salesPerMin(s) + 3 - E.expensesPerMin(s) - E.debtPerMin(s))) < 1e-9);
});

test('prateleira: só enche enquanto alguém está de fato repondo', () => {
  const E = engine(); const s = E.newGame(T0); s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12;
  s.prateleira = 2; // abaixo do ponto em que o dono começa a repor
  E.setShelfWorking(false); // a cena diz: o dono está no caixa, longe da prateleira
  for (let t = 1; t <= 20; t++) E.advance(s, T0 + t * 1000);
  assert.equal(s.prateleira, 2);
  assert.equal(E.shelfRefiller(s), 'dono'); // continua devendo a reposição
  E.setShelfWorking(true); // chegou na prateleira
  for (let t = 21; t <= 40; t++) E.advance(s, T0 + t * 1000);
  assert.ok(s.prateleira > 2);
});
