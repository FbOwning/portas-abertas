// Vídeo "Os problemas da loja": as cenas e ações. As falas e emoções ficam em roteiros/problemas.json.
const PROB = "s.problems=[{id:9001,type:'boleto',amount:900,juros:360,createdAt:Date.now()},{id:9002,type:'calote',amount:1100,createdAt:Date.now()},{id:9003,type:'fiscal',amount:1500,createdAt:Date.now()}];";
module.exports = {
  saveBase: "s.ramo='padaria'; s.wins=2; s.nomeLoja='Pão Quentinho';",
  segmentos: [
    { save: 's.problems=[];', roteiro: async ({ fala, w }) => {
      await (await fala('f01')).fim();
      await w(200); await (await fala('f02')).fim();
    } },
    { save: PROB, roteiro: async ({ p, fala }) => {
      await p.evaluate(() => document.querySelector('#problemas').scrollIntoView({ block: 'center' }));
      await (await fala('f03')).fim();
    } },
    { save: PROB, roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9001"]'); await w(300);
      const f = await fala('f04'); await f.fim();
      await p.waitForFunction(() => { const e = document.getElementById('ponteiro'); return e && Math.abs(parseFloat(e.style.left) - 50) < 3; }, null, { polling: 'raf', timeout: 8000 });
      await clique('#mgBotao');
      await (await fala('f05')).fim();
    } },
    { save: PROB, roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9002"]'); await w(300);
      const f = await fala('f06');
      for (let i = 0; i < 26; i++) { await p.evaluate(() => { const b = document.querySelector('[data-acao="cobrar-toque"]'); if (b) b.click(); }); await w(140); }
      await f.fim();
      await p.waitForSelector('[data-acao="cobrar-toque"]', { state: 'detached', timeout: 6000 }).catch(() => {});
      await (await fala('f07')).fim();
    } },
    { save: PROB, roteiro: async ({ p, fala, clique, w }) => {
      await clique('[data-acao="negociar"][data-id="9003"]'); await w(600); await clique('#mgComecar'); await w(200);
      const f = await fala('f08');
      for (let r = 0; r < 3; r++) {
        await p.waitForFunction(() => /quer:/.test(document.getElementById('papelPedido')?.textContent || ''), null, { timeout: 6000 });
        await w(900);
        await p.evaluate(() => { const alvo = document.querySelector('#papelPedido b').textContent;
          [...document.querySelectorAll('.papel')].find((x) => x.querySelector('small').textContent === alvo).click(); });
        await w(400);
      }
      await f.fim(); await w(500);
      await (await fala('f09')).fim();
    } },
    { save: "s.cash=300; s.problems=[{id:9003,type:'fiscal',amount:1500,createdAt:Date.now()}];", roteiro: async ({ p, fala, clique, w }) => {
      await p.evaluate(() => document.querySelector('#problemas').scrollIntoView({ block: 'center' }));
      await (await fala('f10')).fim();
      await clique('[data-acao="pagar"][data-id="9003"]'); await w(300);
      await (await fala('f11')).fim();
    } },
    { save: '', roteiro: async ({ fala, w }) => { await (await fala('f12')).fim(); await w(600); } },
  ],
};
