// Vídeo "Os pets e o Faísca": cenas e ações. Falas e emoções em roteiros/pets.json.
const pet = (tipo, ramo, nome) => `s.ramo='${ramo}'; s.nomeLoja='${nome}'; s.settings.pet='${tipo}';`;
const carinho = (sel) => async ({ w, clique }) => { await w(700); await clique(sel); };
module.exports = {
  saveBase: "s.wins=5;",
  segmentos: [
    { save: pet('gato', 'loja', 'Lojinha da Esquina'), roteiro: async (c) => {
      const f = await c.fala('f01'); await carinho('#cena .gato')(c); await f.fim();
    } },
    { save: pet('cachorro', 'padaria', 'Pão Quentinho'), roteiro: async (c) => {
      const f = await c.fala('f02'); await carinho('#cena .pet-cachorro')(c); await f.fim();
    } },
    { save: pet('papagaio', 'sorveteria', 'Gelato da Praça'), roteiro: async (c) => {
      const f = await c.fala('f03'); await carinho('#cena .pet-papagaio')(c); await f.fim();
    } },
    { save: pet('coelho', 'mercadinho', 'Mercadinho do Zé'), roteiro: async (c) => {
      const f = await c.fala('f04'); await carinho('#cena .pet-coelho')(c); await f.fim();
    } },
    { save: pet('faisca', 'petshop', 'Patinhas Felizes') + " s.alfa=true; s.faisca={pedeAte:0, proximoPedido:Date.now()+3600000, dourado:false, guardiaoDia:''};",
      roteiro: async ({ fala, w }) => {
        await w(800);
        await (await fala('f05')).fim();
        await (await fala('f06')).fim();
      } },
    { save: pet('faisca', 'petshop', 'Patinhas Felizes') + " s.alfa=true; s.faisca={pedeAte:Date.now()+3600000, proximoPedido:0, dourado:false, guardiaoDia:''};",
      roteiro: async ({ fala, w, clique }) => {
        const f = await fala('f07'); await w(1800); await clique('#cena .pet-faisca'); await f.fim();
        await (await fala('f08')).fim();
        await (await fala('f09')).fim();
      } },
    { save: "s.ramo='loja';", roteiro: async ({ fala, w }) => { await (await fala('f10')).fim(); await w(600); } },
  ],
};
