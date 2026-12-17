// Sons: em segundo plano nada volta a tocar. Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');

function carregar() {
  const ouvintes = {};
  const no = () => ({ connect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 0 }, type: '' });
  class FakeAC {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; FakeAC.criados++; }
    resume() { this.state = 'running'; } suspend() { this.state = 'suspended'; }
    createOscillator() { return no(); } createGain() { return no(); } createBiquadFilter() { return no(); } createBufferSource() { return no(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  }
  FakeAC.criados = 0;
  const root = { AudioContext: FakeAC, addEventListener(ev, fn) { ouvintes[ev] = fn; } };
  const src = require('fs').readFileSync(require('path').join(__dirname, '../sound.js'), 'utf8');
  new Function('self', src.replace(/typeof self !== 'undefined' \? self : this/, 'self'))(root);
  return { Som: root.Som, ouvintes, FakeAC };
}

test('som: escondido, tocar não reacende o áudio', () => {
  const { Som, ouvintes } = carregar();
  ouvintes.pointerdown(); // primeiro toque: cria e destrava
  Som.tocar('moeda');
  Som.pausar(true);
  Som.tocar('porta'); Som.ambiente({ clientes: 4, chuva: true, ativo: true });
  assert.equal(Som._estado(), 'suspended');
  Som.pausar(false);
  assert.equal(Som._estado(), 'running');
});

test('som: depois de uma ligação no iPhone ("interrupted") o toque religa o áudio', () => {
  const { Som, ouvintes } = carregar();
  ouvintes.pointerdown();
  assert.equal(Som._estado(), 'running');
  Som._forcarEstado('interrupted');            // ligação: o Safari deixa o áudio "interrupted"
  ouvintes.pointerdown();
  assert.equal(Som._estado(), 'running');
});

test('som: se o áudio não volta depois do toque, o próximo toque cria um áudio novo', async () => {
  const { Som, ouvintes, FakeAC } = carregar();
  ouvintes.pointerdown();
  const antes = FakeAC.criados;
  FakeAC.prototype.resume = function () { /* preso: não volta */ };
  FakeAC.prototype.close = function () { this.state = 'closed'; };
  Som._forcarEstado('interrupted');
  ouvintes.pointerdown();                       // tenta religar e não consegue
  await new Promise((r) => setTimeout(r, 600));
  FakeAC.prototype.resume = function () { this.state = 'running'; };
  ouvintes.pointerdown();                       // troca por um áudio novo
  assert.equal(FakeAC.criados, antes + 1);
  assert.equal(Som._estado(), 'running');
});
