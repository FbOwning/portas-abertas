// Bloco 3 da revisão geral (7.8.1): docs/revisoes/2026-12-31-revisao-geral.md
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = ler('style.css'), ui = ler('ui.js');
const T0 = Date.UTC(2027, 0, 2, 15), H = 3600000;
const eng = () => createEngine(C, () => 0.5);

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const bloco = (sel) => Object.fromEntries([...css.split('\n').join(' ').match(new RegExp(sel.replace(/[.:]/g, '\\$&') + ' \\{([^}]*)\\}'))[1].matchAll(/--([\w-]+):\s*(#\w{6})/g)].map((m) => [m[1], m[2]]));

test('modo escuro: textos verdes, vermelhos e comuns têm contraste de 4,5 ou mais', () => {
  const claro = bloco(':root'), escuro = { ...claro, ...bloco('body.escuro') };
  for (const [nome, v] of [['claro', claro], ['escuro', escuro]]) for (const t of ['tinta', 'suave', 'verde-txt', 'vermelho-txt']) for (const f of ['cartao', 'papel'])
    assert.ok(contraste(v[t], v[f]) >= 4.5, `${nome}: ${t} em ${f} = ${contraste(v[t], v[f]).toFixed(2)}`);
});
test('texto nunca usa o verde escuro direto, e dourado tem letra escura fixa', () => {
  assert.doesNotMatch(css, /[ ;{]color: var\(--verde2\)/);
  for (const s of ['.aviso.ouro', '.btn.ouro']) assert.match(css, new RegExp(s.replace(/\./g, '\\.') + ' \\{[^}]*color: #22201c'));
  assert.doesNotMatch(css, /\.faq-(q|busca|r)[^{]*\{[^}]*(background: #fff|color: #3b372f)/);
});
test('sem "(s)", "(a)" nem "(ões)" nos textos', () => {
  assert.deepEqual([...ui.matchAll(/(contratad|dispensad|ação|aç|conquista|calote|boleto|problema|acerto|achado|estrela|caixa|loja)[oa]?\((s|a|ões|es)\)/g)].map((m) => m[0]), []);
});
test('acerto total em qualquer minigame conta como perfeito', () => {
  const E = eng(), s = E.newGame(T0), g = C.minigames;
  E.minigameResult(s, 0); E.cobrancaResult(s, g.cobranca.toquesParaMaximo); E.papeladaResult(s, g.papelada.rodadas); E.caderninhoResult(s, g.caderninho.rodadas);
  assert.equal(s.stats.perfects, 4);
  E.cobrancaResult(s, 1); E.papeladaResult(s, 1); E.caderninhoResult(s, 1);
  assert.equal(s.stats.perfects, 4);
});
test('turno da noite só é gasto quando o tempo fora passa do limite normal', () => {
  const E = eng(), s = E.newGame(T0); s.cash = 1e9; s.nextProblemAt = T0 + 1e12;
  const h = E.maxOfflineHours(s);
  assert.ok(E.buyBoost(s, 'turno', T0));
  const r = E.advance(s, T0 + 2 * H);
  assert.ok(s.boosts.turno); assert.ok(!r.turno); assert.equal(r.simulatedMs, 2 * H);
  const r2 = E.advance(s, T0 + 2 * H + (h + 1) * H);
  assert.ok(!s.boosts.turno); assert.ok(r2.turno); assert.equal(r2.simulatedMs, (h + 1) * H);
});
test('ícones de quem trabalha e dos pets não se repetem', () => {
  for (const o of [C.funcionarios, C.pets.tipos]) { const i = Object.values(o).map((x) => x.icone); assert.equal(new Set(i).size, i.length, i.join(' ')); }
});
