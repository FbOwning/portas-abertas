// Vídeo "Portas Abertas: tudo o que dá pra fazer" (story do Instagram, sem narração).
// Legendas e durações em roteiros/visao-geral.json. Gerar com: tools/video/fazer_video_mudo.sh visao-geral
const NOMES = { sorveteria: 'Gelato da Praça', pizzaria: 'Forno da Vila', academia: 'Treino Forte', japones: 'Sushi da Praça', shopping: 'Shopping da Gente' };
const RAMO = (r) => `s.ramo='${r}'; s.wins=12; s.settings.pecasVistas['${r}']=1; s.nomeLoja=${JSON.stringify(NOMES[r])}; s.peca.pedeAte=Date.now()+120000;`;
const naCena = async (p) => p.evaluate(() => window.scrollTo(0, 0));
const so = (id, r) => ({ save: RAMO(r), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala(id)).fim(); } });
module.exports = {
  saveBase: "s.ramo='padaria'; s.wins=3; s.run=4; s.nomeLoja='Pão Quentinho'; s.settings.pecasVistas.padaria=1; s.upgrades.divulgacao=3; s.upgrades.atendimento=3; s.upgrades.estoque=2;",
  segmentos: [
    { save: '', roteiro: async ({ p, fala, clique, w }) => {
      await naCena(p);
      await (await fala('f01')).fim();
      const f = await fala('f02'); await w(500); await clique('#cena .peca'); await f.fim();
      const g = await fala('f03'); await clique('#btnFrenesi'); await g.fim();
    } },
    { save: 's.cash=40000;', roteiro: async ({ p, fala, clique, w }) => {
      await naCena(p);
      const f = await fala('f04');
      for (let i = 0; i < 5; i++) { await w(380); await clique('#btnRapido'); }
      await f.fim();
    } },
    { save: "s.problems=[{id:9001,type:'boleto',amount:900,juros:360,createdAt:Date.now()}];", roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9001"]'); await w(250);
      const f = await fala('f05');
      await p.waitForFunction(() => { const e = document.getElementById('ponteiro'); return e && Math.abs(parseFloat(e.style.left) - 50) < 3; }, null, { polling: 'raf', timeout: 8000 }).catch(() => {});
      await clique('#mgBotao');
      await f.fim();
    } },
    { save: "s.earnedThisRun=40000; s.rival={nome:'Pão de Ouro',desde:Date.now(),ate:Date.now()+6*3600e3,tentarEm:Date.now(),status:'aberto'};", roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="disputar"]'); await w(250);
      await clique('#dispComecar');
      const f = await fala('f06');
      const fim = Date.now() + 4000;
      while (Date.now() < fim) {
        await p.evaluate(() => { const c = [...document.querySelectorAll('#calcada .passante:not(.puxado)')][0];
          if (c) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
        await w(160);
      }
      await f.fim();
    } },
    { save: "s.score=220; s.agiota={principal:2400,desde:Date.now()-4*3600e3,proximaVisita:Date.now()+1200};", roteiro: async ({ p, fala, w }) => {
      await naCena(p);
      await p.waitForSelector('.boneco.agiota', { timeout: 5000 }).catch(() => {});
      await w(300);
      await (await fala('f07')).fim();
    } },
    { save: "s.series={clientes:2,vips:1,frenesi:2,problemas:1,faturamento:1}; Object.assign(s.stats,{vips:870,totalEarned:8.6e5,orders:8,pecaToques:44,problemsResolved:410,customers:4000,frenzies:120});", roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="aba"][data-aba="progresso"]'); await w(300);
      await p.evaluate(() => document.querySelector('#conquistas').scrollIntoView({ block: 'start' }));
      await (await fala('f08')).fim();
    } },
    so('f09', 'sorveteria'), so('f10', 'pizzaria'), so('f11', 'academia'), so('f12', 'japones'), so('f13', 'shopping'),
    { save: 's.earnedThisRun=380000;', roteiro: async ({ p, fala, clique, w }) => {
      await naCena(p); await clique('#btnVender'); await w(300);
      await (await fala('f14')).fim();
    } },
    { save: '', roteiro: async ({ fala, w }) => { await (await fala('f15')).fim(); await w(300); } },
  ],
};
