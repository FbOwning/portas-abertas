// Toda melhoria precisa de um ícone na loja de melhorias (senão aparece "undefined"). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const CONFIG = require('../config.js');

test('toda melhoria tem ícone na tela', () => {
  const ui = fs.readFileSync(require.resolve('../ui.js'), 'utf8');
  const linha = ui.match(/const ICONES_MELHORIA = \{([^}]*)\}/)[1];
  const chaves = [...linha.matchAll(/(\w+):/g)].map((m) => m[1]);
  for (const k of Object.keys(CONFIG.melhorias)) assert.ok(chaves.includes(k), `sem ícone: ${k}`);
});
