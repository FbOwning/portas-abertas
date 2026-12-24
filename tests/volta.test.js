// Volta rápida (7.4): sessão curta também vê o Faísca pedir e um evento
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const T0 = new Date(2026, 11, 24, 10, 0).getTime(), MIN = 60000;

function volta(foraMin, r, alfa = true) {
  const E = createEngine(C, () => r), s = E.newGame(T0);
  s.tutorialDone = true; s.alfa = alfa; if (alfa) s.settings.pet = 'faisca';
  const agora = T0 + foraMin * MIN;
  assert.ok(E.advance(s, agora).offline);
  return { E, s, agora };
}
test('30 min fora ou mais: Faísca pede em 30 a 60 s e o 1º evento vem em 1 a 2 min', () => {
  for (const r of [0, 0.5, 0.999]) {
    const { E, s, agora } = volta(30, r);
    const pedido = s.faisca.proximoPedido - agora, evento = s.nextEventAt - agora;
    assert.ok(pedido >= 30000 && pedido <= 60000, `pedido ${pedido}`);
    assert.ok(evento >= MIN && evento <= 2 * MIN, `evento ${evento}`);
    for (let t = agora; t <= agora + 61000; t += 1000) E.advance(s, t);
    assert.equal(E.faiscaState(s).pedindo, true);
    assert.equal(E.tapFaisca(s).ok, true);
    assert.ok(s.faisca.proximoPedido - s.lastTick >= C.faisca.intervaloSeg[0] * 1000, 'depois volta ao normal');
  }
});
test('saída curta segue com o intervalo normal; sem o Faísca nada é agendado para ele', () => {
  const { s, agora } = volta(29, 0);
  assert.ok(s.nextEventAt - agora >= C.eventos.intervaloMinimo * MIN);
  assert.equal(s.faisca.proximoPedido, 0);
  assert.equal(volta(60, 0, false).s.faisca.proximoPedido, 0);
});
