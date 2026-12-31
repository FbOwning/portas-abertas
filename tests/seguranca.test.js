// Bloco de segurança da 7.7.2 (revisão geral de 31/12): docs/revisoes/2026-12-31-revisao-geral.md
const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const N = require('../nuvem.js');
const T0 = Date.UTC(2026, 11, 31, 15), MIN = 60000, H = 60 * MIN;
const eng = () => createEngine(C, () => 0.5);

test('crise: vender equipamento devolve metade do que custou, também nos níveis ⭐', () => {
  const E = eng();
  for (const n of [0, 4, 9, 10, 12, 15]) {
    const s = E.newGame(T0, { run: 9, wins: 8 });
    s.upgrades.estoque = n;
    const custou = E.upgradeCost(s, 'estoque');
    s.upgrades.estoque = n + 1; s.cash = -10; s.crisis = { used: {}, startedAt: T0 };
    const v = E.crisisPreview(s, 'equipamento', 'x').min;
    assert.ok(Math.abs(v - custou * C.crise.acoes.equipamento.fracaoDoCusto) <= 1, `nível ${n + 1}: ${v} × ${custou / 2}`);
  }
});

test('entrega: quem abre no último segundo ainda recebe pelas caixas', () => {
  const E = eng(), s = E.newGame(T0);
  s.event = { type: 'entrega', until: T0 + 500 };
  assert.equal(E.segurarEntrega(s), true);
  E.advance(s, T0 + (C.minigames.estoque.segundos + 1) * 1000);
  assert.ok(E.estoqueResult(s, 5) > 0);
  assert.equal(E.segurarEntrega(s), false, 'sem entrega, nada a segurar');
});
test('entrega: abrir no começo não encurta o evento', () => {
  const E = eng(), s = E.newGame(T0);
  s.event = { type: 'entrega', until: T0 + MIN };
  E.segurarEntrega(s);
  assert.equal(s.event.until, T0 + MIN);
});

test('relógio atrasado: diz quanto falta, sem pagar nada', () => {
  const E = eng(), s = E.newGame(T0);
  s.lastTick = T0 + 3 * H;
  const antes = s.cash;
  E.advance(s, T0);
  assert.equal(s.cash, antes);
  assert.equal(E.relogioAtrasadoMs(s, T0), 3 * H);
  assert.equal(E.relogioAtrasadoMs(s, T0 + 4 * H), 0);
});
test('relógio que esteve anos no futuro: a espera é limitada e os prazos vêm junto', () => {
  const E = eng(), futuro = T0 + 1000 * 24 * H, s = E.newGame(futuro);
  s.cash = futuro; s.earnedThisRun = futuro; s.divida = futuro; // dinheiro do tamanho de uma data não pode mudar
  const falta = s.nextProblemAt - s.lastTick, ev = s.nextEventAt - s.lastTick;
  s.problems = [{ id: 1, type: 'boleto', amount: futuro, juros: 5, createdAt: futuro - H, jurosDesde: futuro - H }];
  E.advance(s, T0);
  const max = C.relogio.esperaMaxHoras * H;
  assert.equal(s.lastTick, T0 + max);
  assert.equal(s.nextProblemAt - s.lastTick, falta);
  assert.equal(s.nextEventAt - s.lastTick, ev);
  assert.equal(s.problems[0].jurosDesde, s.lastTick - H);
  assert.equal(s.problems[0].amount, futuro);
  assert.equal(s.cash, futuro); assert.equal(s.earnedThisRun, futuro); assert.equal(s.divida, futuro);
});
test('mexer no relógio não vira dinheiro: a espera cobre o máximo do tempo fora', () => {
  assert.ok(C.relogio.esperaMaxHoras >= 12);
});

test('save com horários estragados abre com horários novos (antes: milhões de reais negativos)', () => {
  const E = eng();
  for (const ruim of [null, 'x', undefined, 0, -5]) {
    const o = JSON.parse(E.serialize(E.newGame(T0)));
    o.nextProblemAt = ruim; o.nextEventAt = ruim;
    const s = E.deserialize(JSON.stringify(o), T0);
    assert.ok(s.nextProblemAt > T0 && s.nextEventAt > T0, String(ruim));
    E.advance(s, T0 + 8 * H);
    assert.ok(s.cash > -1e6, `caixa ${s.cash}`);
  }
});

test('nuvem: save local perdido não sobe por cima do save bom', async () => {
  const E = eng(), mem = {}, arm = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  let linha = null, v = 0;
  const repo = { ler: async () => linha && { ...linha }, inserir: async (l) => { if (linha) throw { duplicado: true }; linha = { ...l, atualizado_em: 'v' + ++v }; return linha; },
    atualizar: async (id, c, ver) => { if (!linha || linha.atualizado_em !== ver) return null; linha = { ...linha, ...c, atualizado_em: 'v' + ++v }; return linha; } };
  const auth = { usuario: async () => ({ id: 'u1', email: 'a@b.c' }), enviar: async () => {}, confirmar: async () => {}, sair: async () => {} };
  const nova = () => N.criarSincronia({ auth, repo, E, C, armazenamento: arm, agora: () => T0 });
  const bom = E.newGame(T0, { run: 6, wins: 5 }); bom.cash = 9e6;
  const a = nova(); await a.iniciar(); assert.ok((await a.subir(bom)).ok);
  const salvo = linha.save;
  const b = nova(), fresco = E.newGame(T0);
  b.esquecerLocal(); // o jogo daqui não abriu
  await b.iniciar();
  const r = await b.verificar(fresco);
  assert.equal(r.acao, 'trazer');
  assert.equal((await b.subir(fresco)).motivo, 'conflito', 'nem se fechar antes de comparar');
  assert.equal(linha.save, salvo);
});
