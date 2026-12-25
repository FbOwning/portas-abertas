// 🎨 Personalização do dono e da loja (6.3). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const T0 = 1_700_000_000_000;
const E = createEngine(CONFIG, () => 0.5);
const novo = () => { const s = E.newGame(T0, { wins: 3 }); s.nextProblemAt = s.nextEventAt = s.nextOrderAt = T0 + 1e12; return s; };
const PADRAO = {
  dono: { pele: '#f2c9a0', cabelo: '#3a2a20', corte: 'curto', camisa: '#2d5a43', chapeu: 'bone', oculos: 'nenhum', roupa: 'avental', acessorio: 'nenhum' },
  loja: { letreiro: 'padrao', tapete: 'padrao', planta: 'vaso', quadro: 'nenhum', balcao: 'sino' },
};

test('visual: padrão igual ao dono e à loja de hoje', () => {
  assert.deepEqual(E.visualAtual(novo()), PADRAO);
});

test('visual: especial bloqueado não equipa e não dá bônus', () => {
  const s = novo(); const antes = E.bonus(s, 'gastoExtra');
  assert.equal(E.visualGanho(s, 'dono', 'chapeu', 'coroa'), false);
  assert.equal(E.setVisual(s, 'dono', 'chapeu', 'coroa'), false);
  assert.equal(E.visualAtual(s).dono.chapeu, 'bone');
  assert.equal(E.bonus(s, 'gastoExtra'), antes);
});

test('visual: série prata libera e o bônus vale só em uso', () => {
  const s = novo(); const antes = E.bonus(s, 'clientesExtra');
  s.series.clientes = 2;
  assert.equal(E.setVisual(s, 'dono', 'chapeu', 'palha'), true);
  assert.ok(Math.abs(E.bonus(s, 'clientesExtra') - antes - 0.05) < 1e-9);
  assert.equal(E.setVisual(s, 'dono', 'chapeu', 'bone'), true);
  assert.ok(Math.abs(E.bonus(s, 'clientesExtra') - antes) < 1e-9);
});

test('visual: secreta libera', () => {
  const s = novo(); const antes = E.bonus(s, 'presenteExtra');
  s.secretas.madrugada = true;
  assert.equal(E.setVisual(s, 'dono', 'roupa', 'florida'), true);
  assert.ok(Math.abs(E.bonus(s, 'presenteExtra') - antes - 0.25) < 1e-9);
});

test('visual: básicos e cores são de graça; valores fora da lista recusados', () => {
  const s = novo();
  assert.equal(E.setVisual(s, 'dono', 'pele', CONFIG.visual.cores.pele[3]), true);
  assert.equal(E.setVisual(s, 'dono', 'corte', 'cacheado'), true);
  assert.equal(E.setVisual(s, 'loja', 'tapete', 'listrado'), true);
  assert.equal(E.setVisual(s, 'dono', 'pele', '#000000'), false);
  assert.equal(E.setVisual(s, 'loja', 'tapete', 'voador'), false);
  assert.equal(E.visualAtual(s).dono.pele, CONFIG.visual.cores.pele[3]);
});

test('visual: save antigo e valores inválidos caem no padrão; item que deixou de ser ganho também', () => {
  const s = novo();
  const sem = E.deserialize(E.serialize(s), T0);
  assert.deepEqual(E.visualAtual(sem), PADRAO);
  const o = JSON.parse(E.serialize(s));
  o.settings.visual = { dono: { chapeu: 'coroa', pele: '#000', corte: 7 }, loja: 'x' };
  const n = E.deserialize(JSON.stringify(o), T0);
  assert.deepEqual(E.visualAtual(n), PADRAO);
  // em uso, mas a série some (save de outro aparelho): bônus some e volta ao básico
  const t = novo(); t.series.clientes = 2; E.setVisual(t, 'dono', 'chapeu', 'palha'); const b = E.bonus(t, 'clientesExtra');
  t.series.clientes = 1;
  assert.equal(E.visualAtual(t).dono.chapeu, 'bone');
  assert.ok(E.bonus(t, 'clientesExtra') < b);
});

test('visual: continua depois de vender a loja', () => {
  const s = novo(); s.series.vips = 3; E.setVisual(s, 'dono', 'chapeu', 'coroa'); E.setVisual(s, 'loja', 'tapete', 'listrado');
  s.earnedThisRun = 1e30; s.cash = 1e30;
  const n = E.sellStore(s, T0 + 1000);
  assert.ok(n);
  assert.equal(E.visualAtual(n).dono.chapeu, 'coroa');
  assert.equal(E.visualAtual(n).loja.tapete, 'listrado');
});

test('visual: itens novos aparecem uma vez', () => {
  const s = novo();
  assert.deepEqual(E.visualNovos(s), []);
  s.series.clientes = 2;
  assert.deepEqual(E.visualNovos(s), [{ lado: 'dono', espaco: 'chapeu', id: 'palha' }]);
  E.marcarVisualVisto(s);
  assert.deepEqual(E.visualNovos(s), []);
});

test('visual: 12 especiais com a liberação e o bônus do desenho', () => {
  const esp = [];
  for (const lado of ['dono', 'loja']) for (const [esp_, d] of Object.entries(CONFIG.visual[lado])) for (const [id, it] of Object.entries(d.itens || {})) if (!it.basico) esp.push([lado, esp_, id, it]);
  assert.equal(esp.length, 12);
  const achar = (id) => esp.find((x) => x[2] === id)[3];
  assert.deepEqual(achar('palha').libera, { serie: 'clientes', nivel: 2 }); assert.equal(achar('palha').clientesExtra, 0.05);
  assert.deepEqual(achar('coroa').libera, { serie: 'vips', nivel: 3 }); assert.equal(achar('coroa').gastoExtra, 0.05);
  assert.deepEqual(achar('escuros').libera, { serie: 'frenesi', nivel: 2 }); assert.equal(achar('escuros').frenesiSegExtra, 3);
  assert.deepEqual(achar('terno').libera, { serie: 'faturamento', nivel: 2 }); assert.equal(achar('terno').bonusVendas, 0.03);
  assert.deepEqual(achar('florida').libera, { secreta: 'madrugada' }); assert.equal(achar('florida').presenteExtra, 0.25);
  assert.deepEqual(achar('corrente').libera, { serie: 'rivais', nivel: 2 }); assert.equal(achar('corrente').descontoExtra, 0.05);
  assert.deepEqual(achar('neon').libera, { serie: 'pecas', nivel: 2 }); assert.equal(achar('neon').clientesExtra, 0.05);
  assert.deepEqual(achar('vermelho').libera, { serie: 'encomendas', nivel: 2 }); assert.equal(achar('vermelho').bonusVendas, 0.03);
  assert.deepEqual(achar('samambaia').libera, { serie: 'crises', nivel: 2 }); assert.equal(achar('samambaia').danoMenor, 0.03);
  assert.deepEqual(achar('dourado').libera, { secreta: 'semCrise' }); assert.equal(achar('dourado').bonusVendas, 0.03);
  assert.deepEqual(achar('sorte').libera, { secreta: 'vipDuplo' }); assert.equal(achar('sorte').gastoExtra, 0.05);
  assert.deepEqual(achar('trofeu').libera, { serie: 'fiados', nivel: 2 }); assert.equal(achar('trofeu').horasForaExtra, 1);
});

test('Natal: enfeites de 24/12 até a virada de domingo para segunda (7.5)', () => {
  const E = createEngine(CONFIG, () => 0.5);
  assert.equal(E.temaNatal(new Date(2026, 11, 23, 23, 59, 59)), false);
  assert.equal(E.temaNatal(new Date(2026, 11, 24, 0, 0, 0)), true);
  assert.equal(E.temaNatal(new Date(2026, 11, 27, 23, 59, 59)), true);
  assert.equal(new Date(2026, 11, 28).getDay(), 1);
  assert.equal(E.temaNatal(new Date(2026, 11, 28, 0, 0, 0)), false);
  assert.equal(E.temaNatal(new Date(2027, 11, 25)), false);
});

const NATAL = new Date(2026, 11, 26, 12).getTime(), FIM = new Date(2026, 11, 28).getTime();
const lojaEm = (t) => { const E = createEngine(CONFIG, () => 0.5), s = E.newGame(t); s.cash = 1e6; s.nextProblemAt = s.nextEventAt = s.nextOrderAt = t + 1e12; return { E, s }; };
test('Natal: +25% de clientes e vendas só durante o evento, sem mexer na base dos preços (7.5.1)', () => {
  const { E, s } = lojaEm(NATAL), d = lojaEm(FIM);
  assert.ok(Math.abs(E.salesPerMin(s) / E.salesPerMin(d.s) - 1.25) < 1e-9);
  assert.ok(Math.abs(E.clientsPerMin(s) / E.clientsPerMin(d.s) - 1.25) < 1e-9);
  assert.equal(E.baseSalesPerMin(s), E.baseSalesPerMin(d.s));
});
test('Natal: tempo fora que passa da virada só leva o bônus até ela (7.5.1)', () => {
  const H = 3600000, vendas = (t) => { const { E, s } = lojaEm(t); return E.advance(s, t + 2 * H).sales; };
  const normal = vendas(FIM + H);
  assert.ok(Math.abs(vendas(FIM - 5 * H) / normal - 1.25) < 1e-6);
  assert.ok(Math.abs(vendas(FIM - H) / normal - 1.125) < 1e-6);
});
test('Natal: conquista exclusiva só para quem joga nos dias, e fica depois (7.5.1)', () => {
  const { E, s } = lojaEm(NATAL);
  assert.deepEqual(E.checkSecretas(s), ['natal2026']); assert.deepEqual(E.checkSecretas(s), []);
  assert.ok(E.titulos(s).some((t) => t.nome === 'Espírito natalino'));
  const r = E.deserialize(E.serialize(s), FIM + 1); assert.equal(r.secretas.natal2026, true);
  const d = lojaEm(FIM); assert.deepEqual(d.E.checkSecretas(d.s), []);
});
