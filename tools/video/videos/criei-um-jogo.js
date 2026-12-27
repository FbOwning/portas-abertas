// Vídeo "Eu criei um jogo e preciso de ajuda" (atrair gente nova; sem rosto). Falas em roteiros/criei-um-jogo.json.
const naCena = (p) => p.evaluate(() => window.scrollTo(0, 0));
const RAMO = (r, nome) => `s.ramo='${r}'; s.wins=14; s.run=15; s.settings.pecasVistas['${r}']=1; s.nomeLoja='${nome}';`;
const so = (id, save) => ({ save, roteiro: async ({ p, fala }) => { await naCena(p); await (await fala(id)).fim(); } });
module.exports = {
  // sem enfeite de data comemorativa: o vídeo serve o ano todo
  script: "Object.defineProperty(window,'CONFIG',{configurable:true,set(v){v.temaNatal=null;Object.defineProperty(window,'CONFIG',{value:v,writable:true,configurable:true});}});",
  saveBase: "s.ramo='loja'; s.wins=1; s.run=2; s.nomeLoja='Lojinha da Esquina'; s.upgrades.divulgacao=3; s.upgrades.atendimento=3; s.upgrades.estoque=2;",
  segmentos: [
    { save: 's.cash=9000;', roteiro: async ({ p, fala, clique, w }) => {
      await naCena(p); await (await fala('f01')).fim();
      const f = await fala('f02');
      for (let i = 0; i < 4; i++) { await w(600); await clique('#btnRapido'); }
      await f.fim();
    } },
    { save: "s.problems=[{id:9001,type:'boleto',amount:900,juros:360,createdAt:Date.now()}];", roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9001"]'); await w(250);
      const f = await fala('f03'); await w(1200);
      await p.waitForFunction(() => { const e = document.getElementById('ponteiro'); return e && Math.abs(parseFloat(e.style.left) - 50) < 3; }, null, { polling: 'raf', timeout: 8000 }).catch(() => {});
      await clique('#mgBotao'); await f.fim();
    } },
    { save: "s.problems=[{id:9002,type:'calote',amount:1100,createdAt:Date.now()}];", roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9002"]'); await w(250);
      await clique('[data-acao="calote-mini"]'); await w(150);
      const f = await fala('f04');
      for (let i = 0; i < 20; i++) { await p.evaluate(() => { const b = document.getElementById('botaoCobrar'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); await w(130); }
      await f.fim();
    } },
    { save: "s.ramo='padaria'; s.nomeLoja='Pão Quentinho'; s.wins=3; s.run=4;", roteiro: async ({ p, fala, clique, w }) => {
      await naCena(p); await clique('#btnFrenesi'); await w(1500); await (await fala('f05')).fim();
    } },
    so('f06', RAMO('shopping', 'Shopping da Gente')),
    so('f07', RAMO('bar', 'Bar do Zé')),
    { save: '', roteiro: async ({ fala, w }) => { await (await fala('f08')).fim(); await w(500); } },
  ],
};
