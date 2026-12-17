// Notas de atualização (notas.js): a mais nova primeiro, sem versão repetida. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const NOTAS = require('../notas.js');

const num = (v) => v.split('.').map(Number);
const maior = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

test('notas: da mais nova para a mais antiga, versões e datas em ordem', () => {
  assert.ok(NOTAS.length > 0);
  const vistas = new Set();
  for (let i = 0; i < NOTAS.length; i++) {
    const v = NOTAS[i];
    assert.match(v.versao, /^\d+\.\d+(\.\d+)?$/, v.versao);
    assert.ok(!vistas.has(v.versao), 'versão repetida ' + v.versao); vistas.add(v.versao);
    assert.match(v.data, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(v.titulo && v.icone && Array.isArray(v.itens) && v.itens.length, v.versao);
    for (const [t, txt] of v.itens) {
      assert.ok(['novo', 'equilibrio', 'visual', 'correcao'].includes(t), `${v.versao}: tipo ${t}`);
      assert.ok(typeof txt === 'string' && txt.length > 10);
    }
    if (i > 0) {
      assert.ok(maior(NOTAS[i - 1].versao, v.versao), `${NOTAS[i - 1].versao} deve vir antes de ${v.versao}`);
      assert.ok(NOTAS[i - 1].data >= v.data, `data de ${NOTAS[i - 1].versao}`);
    }
  }
});

test('notas: a página e os dados vão no cache do modo sem internet', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(sw.includes("'notas.html'") && sw.includes("'notas.js'"));
});
