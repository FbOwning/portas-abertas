const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const { criarContagem, origemDe } = require('../contagem.js');

const mem = (ini = {}) => { const m = { ...ini }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const montar = (o = {}) => {
  const env = { t: new Date(2027, 0, 5, 10).getTime(), envios: [], falha: false, arm: o.arm || mem() };
  env.abrir = (x = {}) => criarContagem({ armazenamento: env.arm, agora: () => env.t, origem: x.origem || 'direto', tinhaSave: !!x.tinhaSave,
    enviar: async (d) => { if (env.falha) throw new Error('rede'); env.envios.push(d); } });
  return env;
};
const jogo = (x = {}) => ({ ligada: true, avisado: true, tutorial: false, vendas: 0, ...x });
const DIA = 864e5;

test('conta uma visita por dia, com dia da chegada, dias desde a chegada e origem', async () => {
  const e = montar(); const c = e.abrir({ origem: 'tiktok' });
  await c.passar(jogo()); await c.passar(jogo());
  assert.deepEqual(e.envios, [{ p_tipo: 'visita', p_chegada: '2027-01-05', p_dia: 0, p_origem: 'tiktok' }]);
  e.t += DIA; await e.abrir({ origem: 'instagram', tinhaSave: true }).passar(jogo()); // a origem da chegada não muda
  assert.deepEqual(e.envios[1], { p_tipo: 'visita', p_chegada: '2027-01-05', p_dia: 1, p_origem: 'tiktok' });
  assert.equal(e.envios.length, 2);
});

test('não manda nada além dos quatro campos', async () => {
  const e = montar(); await e.abrir().passar({ ...jogo(), nome: 'x', email: 'y' });
  assert.deepEqual(Object.keys(e.envios[0]).sort(), ['p_chegada', 'p_dia', 'p_origem', 'p_tipo']);
});

test('desligada ou antes do aviso: nada sai; depois do aviso, conta', async () => {
  const e = montar(); const c = e.abrir();
  await c.passar(jogo({ ligada: false })); await c.passar(jogo({ avisado: false }));
  assert.equal(e.envios.length, 0);
  await c.passar(jogo()); assert.equal(e.envios.length, 1);
});

test('marcos uma vez cada, só para quem é novo', async () => {
  const e = montar(); const c = e.abrir();
  for (let i = 0; i < 6; i++) await c.passar(jogo({ tutorial: true, vendas: 3 }));
  assert.deepEqual(e.envios.map((x) => x.p_tipo), ['visita', 'tutorial', 'venda1', 'venda3']);
  const v = montar(); const d = v.abrir({ tinhaSave: true });
  for (let i = 0; i < 6; i++) await d.passar(jogo({ tutorial: true, vendas: 9 }));
  assert.deepEqual(v.envios.map((x) => [x.p_tipo, x.p_origem]), [['visita', 'antigo']]);
});

test('sem internet: não marca como contado e tenta de novo só depois de 10 min', async () => {
  const e = montar(); const c = e.abrir(); e.falha = true;
  await c.passar(jogo()); e.falha = false; await c.passar(jogo());
  assert.equal(e.envios.length, 0);
  e.t += 10 * 60000; await c.passar(jogo());
  assert.equal(e.envios.length, 1);
});

test('duas chamadas ao mesmo tempo contam uma vez', async () => {
  const e = montar(); const c = e.abrir();
  await Promise.all([c.passar(jogo()), c.passar(jogo())]);
  assert.equal(e.envios.length, 1);
});

test('para depois de 60 dias, relógio atrasado não conta, e memória estragada recomeça sem quebrar', async () => {
  const e = montar(); await e.abrir().passar(jogo());
  e.t += 61 * DIA; await e.abrir().passar(jogo()); assert.equal(e.envios.length, 1);
  e.t -= 70 * DIA; await e.abrir().passar(jogo()); assert.equal(e.envios.length, 1);
  const x = montar({ arm: mem({ 'portas-abertas-contagem': '{lixo' }) }); await x.abrir().passar(jogo()); assert.equal(x.envios.length, 1);
});

test('sem poder guardar no aparelho, não conta (senão contaria toda hora)', async () => {
  const e = montar({ arm: { getItem: () => null, setItem: () => { throw new Error('cheio'); } } });
  await e.abrir().passar(jogo()); assert.equal(e.envios.length, 0);
});

test('origem: lista fechada, e o ícone da tela inicial vale quando não há link', () => {
  assert.equal(origemDe('?de=tiktok', false), 'tiktok');
  assert.equal(origemDe('?de=Instagram', true), 'instagram');
  assert.equal(origemDe('?de=fulano@x.com', false), 'direto');
  assert.equal(origemDe('?de=antigo', false), 'direto');
  assert.equal(origemDe('', true), 'icone');
});

test('a política avisa da contagem e o arquivo funciona sem internet', () => {
  const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(ler('sw.js'), /'contagem\.js'/);
  assert.match(ler('index.html'), /contagem\.js/);
  assert.match(ler('privacidade.html'), /contagem anônima/i);
  assert.doesNotMatch(ler('privacidade.html'), /Sem conta, nada sai do seu aparelho/);
});
