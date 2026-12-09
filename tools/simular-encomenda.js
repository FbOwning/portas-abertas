// Chance de cumprir a encomenda, imitando a cena: chegada quase regular, ~6 s da porta até pagar.
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const N = 4000, ATRASO = 6;
function rodar({ div, staff, frenesi, ramo = 'loja', hora = 15, chuva = 0 }) {
  let ok = 0, metaSoma = 0, feitosSoma = 0;
  for (let i = 0; i < N; i++) {
    const E = createEngine(C, Math.random);
    const T0 = new Date(2026, 0, 5, hora, 0).getTime();
    const s = E.newGame(T0); s.tutorialDone = true; s.ramo = ramo; s.upgrades.divulgacao = div; s.cash = 1e9;
    s.staff = Object.fromEntries(staff.map((k) => [k, true]));
    s.nextEventAt = s.nextProblemAt = T0 + 1e9; s.nextOrderAt = T0;
    let t = T0; E.advance(s, t + 1000); t += 1000;
    E.acceptOrder(s); const o = s.order; metaSoma += E.orderMeta(s, o);
    if (frenesi) E.activateFrenzy(s);
    if (chuva) s.event = { type: 'chuva', until: t + chuva * 1000 };
    let prox = Math.random() * 60 / E.clientsPerMin(s); const pend = [];
    for (let seg = 0; seg < 170 && o.status === 'ativa'; seg += 0.1) {
      t += 100; E.advance(s, t);
      prox -= 0.1;
      if (prox <= 0) { const cpm = E.clientsPerMin(s); prox = 60 / Math.max(0.5, cpm) * (0.7 + Math.random() * 0.6);
        if (E.shelfTake(s) === 'pegou') pend.push({ em: seg + ATRASO, c: E.rollCustomer(s) }); }
      while (pend.length && pend[0].em <= seg) E.receivePurchase(s, pend.shift().c);
    }
    feitosSoma += o.feitos; if (o.status === 'concluida') ok++;
  }
  return `${(100 * ok / N).toFixed(0)}% (meta média ${(metaSoma / N).toFixed(1)}, feitos ${(feitosSoma / N).toFixed(1)})`;
}
// Uso: node tools/simular-encomenda.js  (N=4000 encomendas por linha)
const linhas = [
  ['Começo, dono sozinho', { div: 0, staff: [] }],
  ['Divulgação 3 + Caixa', { div: 3, staff: ['caixa'] }],
  ['Pizzaria de manhã', { div: 3, staff: ['caixa'], ramo: 'pizzaria', hora: 9 }],
  ['Com Frenesi', { div: 3, staff: ['caixa'], frenesi: true }],
  ['Chuva 30 s', { div: 3, staff: ['caixa'], chuva: 30 }],
  ['Chuva 60 s', { div: 3, staff: ['caixa'], chuva: 60 }],
  ['Chuva 60 s + Frenesi', { div: 3, staff: ['caixa'], chuva: 60, frenesi: true }],
  ['Chuva 90 s', { div: 3, staff: ['caixa'], chuva: 90 }],
  ['Chuva 90 s + Frenesi', { div: 3, staff: ['caixa'], chuva: 90, frenesi: true }],
];
for (const [nome, o] of linhas) console.log(`${nome.padEnd(24)} ${rodar(o)}`);
