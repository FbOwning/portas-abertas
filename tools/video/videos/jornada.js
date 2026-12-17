// Vídeo "Da lojinha ao shopping": a jornada de loja em loja até o Shopping.
// As falas e emoções ficam em roteiros/jornada.json.
const NOMES = { padaria: 'Pão Quentinho', sorveteria: 'Gelato da Praça', games: 'Game Point', academia: 'Treino Forte', japones: 'Sushi da Praça', pousada: 'Pousada Maré Mansa', shopping: 'Shopping da Gente' };
const RAMO = (r, run) => `s.ramo='${r}'; s.run=${run}; s.settings.pecasVistas['${r}']=1; s.nomeLoja=${JSON.stringify(NOMES[r])}; s.peca.pedeAte=Date.now()+120000;`;
const naCena = async (p) => p.evaluate(() => window.scrollTo(0, 0));
const so = (id, r, run) => ({ save: RAMO(r, run), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala(id)).fim(); } });
module.exports = {
  saveBase: "s.wins=12; s.upgrades.divulgacao=3; s.upgrades.atendimento=3; s.upgrades.estoque=3;",
  segmentos: [
    { save: "s.ramo='loja'; s.run=1; s.wins=0; s.cash=1000; s.nomeLoja='Lojinha da Esquina'; s.upgrades.divulgacao=0; s.upgrades.atendimento=0; s.upgrades.estoque=0; s.staff={caixa:false,vendedor:false,estoquista:false};",
      roteiro: async ({ p, fala, clique, w }) => {
        await naCena(p);
        await (await fala('f01')).fim();
        const f = await fala('f02'); await w(700); await clique('#cena .peca'); await f.fim();
      } },
    { save: "s.ramo='loja'; s.run=1; s.wins=0; s.cash=6000; s.nomeLoja='Lojinha da Esquina'; s.upgrades.divulgacao=0; s.upgrades.atendimento=0; s.upgrades.estoque=0;",
      roteiro: async ({ p, fala, clique, w }) => {
        await naCena(p);
        const f = await fala('f03');
        for (let i = 0; i < 5; i++) { await w(450); await clique('#btnRapido'); }
        await f.fim();
      } },
    { save: "s.ramo='loja'; s.run=1; s.wins=0; s.nomeLoja='Lojinha da Esquina'; s.earnedThisRun=1e7;",
      roteiro: async ({ p, fala, clique, w }) => {
        await naCena(p); await w(300);
        await clique('#btnVender'); await w(300);
        await (await fala('f04')).fim();
      } },
    so('f05', 'padaria', 2),
    so('f06', 'sorveteria', 4),
    so('f07', 'games', 8),
    so('f08', 'academia', 9),
    so('f09', 'japones', 11),
    so('f10', 'pousada', 12),
    { save: RAMO('pousada', 12), roteiro: async ({ p, fala }) => { await naCena(p); await (await fala('f11')).fim(); } },
    so('f12', 'shopping', 13),
    { save: '', roteiro: async ({ fala, w }) => { await (await fala('f13')).fim(); await w(600); } },
  ],
};
