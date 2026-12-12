// Vídeo "Fiz um jogo de lojinha": as cenas e ações. Falas e emoções em roteiros/loja.json.
module.exports = {
  saveBase: "s.wins=5;",
  segmentos: [
    { save: "s.ramo='pizzaria'; s.nomeLoja='Pizzaria da Nonna';", roteiro: async ({ fala, clique, w }) => {
      await (await fala('f01')).fim();
      await (await fala('f02')).fim();
      await clique('#btnFrenesi');
      await (await fala('f03')).fim();
      const f = await fala('f04'); await w(900); await clique('#cena .peca'); await f.fim();
    } },
    { save: "s.ramo='petshop'; s.nomeLoja='Patinhas Felizes';", roteiro: async ({ fala, clique, w }) => {
      const f = await fala('f05'); await w(1200); await clique('#cena .peca'); await f.fim();
    } },
    { save: "s.ramo='sorveteria'; s.nomeLoja='Gelato da Praça';", roteiro: async ({ fala }) => {
      await (await fala('f06')).fim();
    } },
    { save: "s.ramo='padaria'; s.wins=3; s.nomeLoja='Pão Quentinho'; s.earnedThisRun=1e7;", roteiro: async ({ fala, clique, w }) => {
      const f = await fala('f07');
      for (let i = 0; i < 4; i++) { await w(600); await clique('#btnRapido'); }
      await f.fim();
      await clique('#btnVender'); await w(200);
      await (await fala('f08')).fim();
    } },
    { save: "s.ramo='loja';", roteiro: async ({ fala, w }) => { await (await fala('f09')).fim(); await w(600); } },
  ],
};
