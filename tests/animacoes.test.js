// No iPhone, animação sem fim que repinta uma camada grande faz a tela piscar (vídeos do dono, 25 e 27/12).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const kf = {};
for (const m of css.matchAll(/@keyframes ([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) (kf[m[1]] = kf[m[1]] || []).push(m[2]);

test('nenhum @keyframes repetido (o último apaga o primeiro: foi o que parou o "+R$" que sobe)', () => {
  assert.deepEqual(Object.keys(kf).filter((k) => kf[k].length > 1), []);
});
test('animação sem fim só mexe em transform/opacity, fora as que ficam em peças pequenas e isoladas', () => {
  const leves = ['transform', 'opacity', 'translate', 'rotate', 'scale'];
  // passageiras ou dentro de peça com camada própria (.peca, .janela, .porta, .pet), ou poucos passos por segundo
  const pode = ['pisca', 'chove', 'caminhao', 'peca-brilho', 'nada', 'bate-faisca', 'lona-anda', 'telao-pisca', 'tv-luz'];
  const ruins = Object.keys(kf).filter((n) => !pode.includes(n) && [...kf[n].join(' ').matchAll(/([\w-]+)\s*:/g)].some((m) => !leves.includes(m[1])))
    .filter((n) => new RegExp(`animation[^;}]*[\\s:]${n}\\s[^;}]*infinite`).test(css));
  assert.deepEqual(ruins, []);
});
test('barras atualizadas o tempo todo não têm transição de largura', () => {
  for (const sel of ['.frenesi-btn .barra', '.meta-trilho i']) {
    const regra = css.split('\n').find((l) => l.startsWith(sel + ' {'));
    assert.ok(regra); assert.doesNotMatch(regra, /transition/);
  }
});
test('quem anda e as peças animadas têm camada própria', () => {
  assert.match(css, /\.boneco, \.gato, \.pet, [^{]*\.frenesi-btn \{ will-change: transform; \}/);
  assert.match(css, /\.boneco, \.boneco \.corpo, \.gato, \.pet \{ contain: layout style; \}/);
});
