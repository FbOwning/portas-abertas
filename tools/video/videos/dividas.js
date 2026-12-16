// Vídeo "Dinheiro e dívidas" (Atualização 5): caloteiro, banco, agiota e os 5 negócios novos.
// As falas e emoções ficam em roteiros/dividas.json.
const CALOTE = "s.problems=[{id:9002,type:'calote',amount:1100,createdAt:Date.now()}];";
const RAMO = (r) => `s.ramo='${r}'; s.wins=12; s.settings.pecasVistas['${r}']=1; s.nomeLoja=${JSON.stringify({ academia: 'Treino Forte', floricultura: 'Jardim da Vó', japones: 'Sushi da Praça', pousada: 'Pousada Maré Mansa', shopping: 'Shopping da Gente' }[r])}; s.peca.pedeAte=Date.now()+120000;`;
const naCena = async (p) => p.evaluate(() => window.scrollTo(0, 0));
module.exports = {
  saveBase: "s.ramo='cafeteria'; s.wins=8; s.nomeLoja='Café da Esquina'; s.settings.pecasVistas.cafeteria=1; s.upgrades.divulgacao=4; s.upgrades.atendimento=3; s.upgrades.estoque=2; s.score=700;",
  segmentos: [
    { save: '', roteiro: async ({ p, fala, w }) => {
      await naCena(p); await (await fala('f01')).fim();
    } },
    { save: CALOTE, roteiro: async ({ p, fala, w }) => {
      await p.evaluate(() => document.querySelector('#problemas').scrollIntoView({ block: 'center' }));
      await (await fala('f02')).fim();
    } },
    { save: CALOTE, roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9002"]'); await w(300);
      await (await fala('f03')).fim();
      await clique('[data-acao="calote-cobrador"]'); await w(500);
      await p.evaluate(() => document.querySelector('#problemas').scrollIntoView({ block: 'center' }));
      await (await fala('f04')).fim();
    } },
    { save: "s.score=280; s.cash=400;", roteiro: async ({ p, fala, clique, w }) => {
      await p.evaluate(() => document.querySelector('#secBanco').scrollIntoView({ block: 'center' }));
      await w(300); await clique('[data-acao="banco"]'); await w(400);
      await (await fala('f05')).fim();
      await clique('#janela [data-acao="fechar"]'); await w(300);
      await p.evaluate(() => document.querySelector('#secBanco').scrollIntoView({ block: 'center' }));
      await clique('[data-acao="agiota"]'); await w(400);
      await (await fala('f06')).fim();
      await p.evaluate(() => { const r = document.getElementById('agiotaValor'); if (r) { r.value = r.max; r.dispatchEvent(new Event('input')); } });
      await w(300); await clique('[data-acao="agiota-pegar"]'); await w(300);
      await (await fala('f07')).fim();
    } },
    { save: "s.score=220; s.agiota={principal:2400,desde:Date.now()-4*3600e3,proximaVisita:Date.now()+3500};", roteiro: async ({ p, fala, w }) => {
      await naCena(p);
      await (await fala('f08')).fim();
      await p.waitForSelector('.boneco.agiota', { timeout: 6000 }).catch(() => {});
      await w(1200);
      await (await fala('f09')).fim();
    } },
    { save: RAMO('academia'), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f10')).fim(); } },
    { save: RAMO('floricultura'), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f11')).fim(); } },
    { save: RAMO('japones'), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f12')).fim(); } },
    { save: RAMO('pousada'), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f13')).fim(); } },
    { save: RAMO('shopping'), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f14')).fim(); } },
    { save: '', roteiro: async ({ fala, w }) => { await (await fala('f15')).fim(); await w(600); } },
  ],
};
