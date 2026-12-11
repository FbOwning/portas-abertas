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
