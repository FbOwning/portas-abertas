const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { faq } = require('../faq.js');

test('faq: temas com perguntas e respostas preenchidas', () => {
  const temas = faq(CONFIG);
  assert.ok(temas.length >= 10);
  for (const t of temas) {
    assert.ok(t.titulo && t.icone, 'tema sem título');
    assert.ok(t.perguntas.length >= 2, t.titulo);
    for (const q of t.perguntas) {
      assert.ok(q.p.endsWith('?'), q.p);
      assert.ok(q.r.length > 20, q.p);
      assert.doesNotMatch(q.p + q.r, /undefined|NaN|null|\[object/, q.p);
    }
  }
});
test('faq: os números vêm da configuração', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.despesa.imposto = 0.42; C.encomendas.prazoSeg = 200; C.crise.acoes.emprestimo.divida.parteDasVendas = 0.33;
  const txt = JSON.stringify(faq(C));
  assert.match(txt, /42%/); assert.match(txt, /3 min 20 s/); assert.match(txt, /33%/);
});
