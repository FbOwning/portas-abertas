// Mede quanto a peça de cada ramo rende com o jogo aberto.
// Uso:  node tools/simular-pecas.js [minutos] [sementes]
// Compara a mesma loja jogada sem tocar na peça e tocando (80% das janelas + poder assim que pronto).
// Os dois usam o Frenesi e respeitam o limite de clientes da cena.
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const PRINCIPAL = require.main === module;
const MINUTOS = PRINCIPAL ? Number(process.argv[2] || 60) : 60;
const SEMENTES = PRINCIPAL ? Number(process.argv[3] || 30) : 30;
const T0 = new Date(2026, 2, 3, 10, 0).getTime(); // terça comum, 10h (sem data real)

function rngDe(seed) {
  let x = seed * 2654435761 % 4294967296 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

const SEM_PECA = JSON.parse(JSON.stringify(CONFIG));
for (const r of Object.values(SEM_PECA.ramos)) delete r.peca;
// modo: 'parado' (não toca), 'ativo' (toca e usa o poder), 'semPeca' (loja sem peça, referência)
function rodar(ramo, modo, seed, { equipe, melhoria, cheio, t0 = T0 }) {
  const rng = rngDe(seed);
  const cfg = modo === 'semPeca' ? SEM_PECA : CONFIG;
  const E = createEngine(cfg, rng);
  const wins = CONFIG.ramos[ramo].lojasVendidasParaLiberar;
  const s = E.newGame(t0, { ramo, wins, tutorialDone: true });
  s.upgrades.estoque = 2; s.upgrades.divulgacao = 2; s.upgrades.atendimento = 2;
  if (cheio) for (const k of ['estoque', 'divulgacao', 'atendimento', 'megafone']) s.upgrades[k] = CONFIG.melhorias[k].nivelMaximo; // fim de jogo
  if (equipe) for (const k of Object.keys(CONFIG.funcionarios)) s.staff[k] = true;
  if (melhoria) for (const k of E.upgradesForRamo(s)) if (CONFIG.melhorias[k].ramo) s.upgrades[k] = melhoria;
  s.cash = 1e9; // sem crise: só medir vendas
  let t = t0, vendas = 0, perdidos = 0, clientes = 0;
  // A cena tem lugar para 6 clientes (8 no Frenesi); cada visita leva ~12 s (8 s no Frenesi)
  let naLoja = [];
  const cliente = () => {
    clientes++;
    naLoja.push(t + (E.frenzyState(s).status === 'ativo' ? 8000 : 12000));
    const c = E.rollCustomer(s);
    if (E.takeForCustomer(s, c) === 'pegou') vendas += E.receivePurchase(s, c); else perdidos++;
  };
  for (let seg = 0; seg < MINUTOS * 60; seg++) {
    t += 1000;
    const rep = E.advance(s, t);
    vendas += rep.sales;
    s.problems = []; s.cash = 1e9; // problemas iguais para todos: fora da conta
    if (modo === 'ativo') {
      const st = E.pieceState(s);
      if (st.pedindo && rng() < 0.8) { const r = E.tapPiece(s); vendas += r.venda || 0; for (let i = 0; i < r.clientesNovos; i++) cliente(); }
      if (st.poder.status === 'pronto') E.activatePiecePower(s);
    }
    if (E.frenzyState(s).status === 'pronto') E.activateFrenzy(s); // os dois perfis usam o Frenesi
    naLoja = naLoja.filter((fim) => fim > t);
    const cabe = naLoja.length < (E.frenzyState(s).status === 'ativo' ? 8 : 6);
    if (cabe && rng() < E.clientsPerMin(s) / 60) cliente();
  }
  return { vendas, perdidos: perdidos / Math.max(1, clientes) };
}

const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (x) => (x >= 0 ? '+' : '') + (100 * x).toFixed(1) + '%';
module.exports = { rodar };
if (PRINCIPAL) {
  console.log(`Peças: ${MINUTOS} min de jogo aberto, ${SEMENTES} jogadores. Ganho de quem toca sobre quem não toca.`);
  console.log('Ramo        | equipe | melhoria | parado vs sem peça | ativo vs parado | perdidos (parado/ativo)');
  for (const ramo of Object.keys(CONFIG.ramos)) {
    for (const equipe of [false, true]) {
      for (const melhoria of [0, 5]) {
        const m = (modo) => Array.from({ length: SEMENTES }, (_, i) => rodar(ramo, modo, i + 1, { equipe, melhoria }));
        const sem = m('semPeca'), par = m('parado'), at = m('ativo');
        const v = (r) => media(r.map((x) => x.vendas));
        console.log(`${ramo.padEnd(11)} | ${equipe ? 'sim' : 'não'}    | ${String(melhoria).padEnd(8)} | ${pct(v(par) / v(sem) - 1).padEnd(18)} | ${pct(v(at) / v(par) - 1).padEnd(15)} | ${(100 * media(par.map((x) => x.perdidos))).toFixed(1)}% / ${(100 * media(at.map((x) => x.perdidos))).toFixed(1)}%`);
      }
    }
  }
}
