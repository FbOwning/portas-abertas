// Vídeo "Como salvar o jogo na nuvem": cenas e ações. Falas e emoções em roteiros/nuvem.json.
// A nuvem é falsa (só nesta gravação): o código 123456 entra, e o e-mail é fictício.
const R = require('path').join(__dirname, '..', '..', '..');
const C = require(R + '/config.js'); const { createEngine } = require(R + '/engine.js');
const E = createEngine(C, Math.random);

// O save que está na nuvem (a loja que "volta" no celular novo)
const naNuvem = () => { // feito na hora do segmento (senão abre o relatório de tempo fora)
  const s = E.newGame(Date.now(), { run: 7, wins: 6 });
  Object.assign(s, { tutorialDone: true, ramo: 'padaria', nomeLoja: 'Pão da Joana', cash: 84000 });
  s.staff = { caixa: true, vendedor: true, estoquista: true };
  s.settings.pet = 'cachorro'; s.settings.novidades = 99; s.settings.conviteNuvem = true;
  s.settings.pecasVistas = Object.fromEntries(Object.keys(C.ramos).map((k) => [k, 1])); s.daily.bonusPendente = 0; s.alfa = false;
  s.nextProblemAt = s.nextEventAt = s.nextOrderAt = Date.now() + 1e8;
  E.startDay(s, new Date().toLocaleDateString('sv-SE')); s.daily.bonusPendente = 0; // sem a janela do presente
  return E.exportBackup(s);
};

const nuvemFalsa = (linha) => `(() => {
  let user = null; let linha = ${linha ? JSON.stringify({ save: linha, atualizado_em: '2026-12-19T12:00:00.000Z' }) : 'null'}; let n = 0;
  const auth = { async enviar() {}, async confirmar(e, t) { if (t !== '123456') throw { message: 'invalid' }; user = { id: 'u1', email: e }; },
    async sair() { user = null; }, async usuario() { return user; }, async apagarConta() { linha = null; } };
  const repo = { async ler() { return linha; },
    async inserir(l) { linha = { ...l, atualizado_em: 'v' + (++n) }; return { atualizado_em: linha.atualizado_em }; },
    async atualizar(id, c, v) { if (!linha || linha.atualizado_em !== v) return null; linha = { ...linha, ...c, atualizado_em: 'v' + (++n) }; return { atualizado_em: linha.atualizado_em }; } };
  window.__nuvemTeste = { auth, repo }; })();`;

const EMAIL = 'joana.loja@exemplo.com';
const irAjustes = async ({ p, clique, w }) => {
  await clique('[data-acao="aba"][data-aba="ajustes"]'); await w(500);
  await p.evaluate(() => document.getElementById('nvEmail').scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await w(700);
};
const entrar = async ({ p, clique, w, digitar }) => {
  await p.locator('#nvEmail').click(); await digitar('#nvEmail', EMAIL, 70); await w(250);
  await p.locator('#nvAceite').check(); await w(350);
  await clique('#nvEnviar'); await w(700);
};
const codigo = async ({ p, clique, w, digitar }) => {
  await p.locator('#nvCodigo').click(); await digitar('#nvCodigo', '123456', 160); await w(300);
  await clique('[data-acao="nuvem-confirmar"]'); await w(900);
  await p.evaluate(() => { const el = document.querySelector('.nuvem-status') || document.getElementById('nvEmail'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
};

module.exports = {
  saveBase: "s.settings.conviteNuvem=true;",
  segmentos: [
    { script: nuvemFalsa(null), save: "s.run=7; s.wins=6; s.ramo='padaria'; s.nomeLoja='Pão da Joana'; s.cash=84000;",
      roteiro: async (c) => {
        await (await c.fala('f01')).fim();
        const f2 = await c.fala('f02'); await c.w(500); await irAjustes(c); await f2.fim();
        const f3 = await c.fala('f03'); await entrar(c); await f3.fim();
        const f4 = await c.fala('f04'); await codigo(c); await f4.fim();
        await (await c.fala('f05')).fim(); await c.w(300);
      } },
    { get script() { return nuvemFalsa(naNuvem()); }, save: "s.run=1; s.wins=0; s.ramo='loja'; s.nomeLoja='Lojinha'; s.cash=50; s.stats.totalEarned=0; s.staff={caixa:false,vendedor:false,estoquista:false}; s.upgrades=Object.fromEntries(Object.keys(s.upgrades).map(k=>[k,0]));",
      roteiro: async (c) => {
        await (await c.fala('f06')).fim();
        const f7 = await c.fala('f07'); await irAjustes(c); await entrar(c); await codigo(c); await f7.fim();
        await c.clique('[data-acao="aba"][data-aba="loja"]'); await c.p.evaluate(() => window.scrollTo(0, 0)); await c.w(400);
        const f8 = await c.fala('f08'); await c.w(1500); await f8.fim();
        await (await c.fala('f09')).fim(); await c.w(500);
      } },
  ],
};
