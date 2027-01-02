// Simula um jogador "comum" por vários dias para conferir o ritmo do jogo.
// Uso:  node tools/simular.js [dias] [sementes]
// Ele abre o jogo algumas vezes por dia, joga uns minutos e fecha.
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');

const DIAS = Number(process.argv[2] || 14);
const SEMENTES = Number(process.argv[3] || 20);
const MIN = 60 * 1000, HORA = 60 * MIN;
const HORARIOS = [8, 12, 15, 18, 21, 23];   // quando o jogador abre o jogo
const MINUTOS_POR_SESSAO = Number(process.env.SESSAO) || 4; // SESSAO=30: sessões longas (mede encomendas sem as largadas ao fechar)
const GASTADOR = process.env.PERFIL === 'gastador'; // não guarda reserva
const GERENTE = !!process.env.GERENTE; // GERENTE=1: contrata o gerente (2ª loja em diante) e treina com dinheiro sobrando
const BOOST = process.env.BOOST ? (process.env.BOOST === '1' ? ['panfletagem', 'vip', 'seguro', 'turno'] : process.env.BOOST.split(',')) : null; // BOOST=1: compra boosts com dinheiro sobrando (turno da noite antes de fechar)
const PECA_ATIVO = process.env.PECA === 'ativo';    // toca na peça do ramo e usa o poder
const FAISCA = process.env.FAISCA === '1';           // jogador do alfa com o Faísca, toca 80% das vezes
const SEMANA = process.env.SEMANA === '1';           // faz as missões semanais (resgata e pega a estrela)
const SERIES = process.env.SERIES === '1';           // registra em que dia cai cada nível das séries de conquistas
// COBRANCA=bom|medio|cobrador|satisfacao: como o jogador cobra o caloteiro (5a). Padrão: medio (minigame com 50%)
const COBRANCA = process.env.COBRANCA || 'medio';
const BANCO = process.env.BANCO === '1';             // pega empréstimo parcelado quando falta pouco para a próxima evolução
// AGIOTA=paga|calote: na crise pega o agiota primeiro; "paga" quita assim que tem o dinheiro, "calote" nunca paga (5b)
// AGIOTA=arranque: da 2ª loja em diante pega o limite todo no começo da loja (1 vez por loja), gasta em evoluções e só volta a
// gastar depois de pagar. AGIOTA=banco: a mesma jogada com o banco à vista. AG_LIM / AG_J0 / AG_JH / AG_VIS / AG_NIV=1,2 testam outros números; AG_REP=1: pega de novo sempre que paga.
const AGIOTA = process.env.AGIOTA || '';
if (process.env.AG_LIM) CONFIG.agiota.limiteMinutos = Number(process.env.AG_LIM);
if (process.env.AG_J0) CONFIG.agiota.jurosInicial = Number(process.env.AG_J0);
if (process.env.AG_VIS) CONFIG.agiota.visitaHoras = Number(process.env.AG_VIS);
if (process.env.AG_NIV) CONFIG.agiota.niveisVisita = process.env.AG_NIV.split(',').map(Number);
if (process.env.AG_JH) CONFIG.agiota.jurosPorHora = Number(process.env.AG_JH);
const RIVAL = process.env.RIVAL || 'disputa';       // RIVAL=disputa|ignora: o jogador disputa com o concorrente (vence ~60%) ou deixa ele desistir
const CONQ = process.env.CONQ === '1';              // CONQ=1: em que dia sai cada conquista antiga
const RESIST = process.env.RESIST === '1';          // RESIST=1: punições e dia em que cada resistência chega a 10/30/50%
const SEM_CONQ = process.env.SEM_CONQ === '1';
const VISUAL = process.env.VISUAL === '1';          // VISUAL=1: usa cada item especial assim que ganha e registra o dia (6.3)      // SEM_CONQ=1: conquistas antigas não dão bônus (compara o peso delas)

function rngDe(seed) { // gerador previsível
  let x = seed * 2654435761 % 4294967296 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const dia = (t) => new Date(t).toISOString().slice(0, 10);

function jogar(seed) {
  const rng = rngDe(seed);
  const cfg = SEM_CONQ ? { ...CONFIG, conquistas: Object.fromEntries(Object.entries(CONFIG.conquistas).map(([k, c]) => [k, { nome: c.nome, descricao: c.descricao, meta: c.meta, bonus: '' }])) } : CONFIG;
  const E = createEngine(cfg, rng);
  const T0 = new Date(2026, 0, 5, 7, 0).getTime(); // hora local: a Pizzaria usa a hora do celular
  let s = E.newGame(T0);
  s.tutorialDone = true;
  const r = { gerente: [0, 0], boosts: 0, rivais: [0, 0], satisfacao: [0, 0], perdaProblemas: 0, protestos: 0, aVistaVenceu: 0, emprestimos: 0, primeiraVendaDias: null, vendas: 0, falencias: 0, crises: 0, caixaPorDia: [], metaPorDia: [], estrelas: 0, encomendas: 0, encFalhas: 0, encCortadas: 0, clientes: 0, perdidos: 0, lojas: [] };
  let inicioLoja = T0;
  let crisesAntes = 0;

  const arr = { run: 0, em: 0, horas: [] };
  const usarDinheiro = (t, arranque) => {
    // missões e presente
    E.claimDailyBonus(s);
    s.daily.missions.forEach((_, i) => E.claimMission(s, i));
    // problemas: joga o minigame (desconto médio de 50%) se tiver caixa
    for (const p of [...s.problems]) {
      if (s.crisis) break;
      if (p.cobrador) continue;
      if (p.type === 'calote' && E.chamarCobrador && COBRANCA === 'cobrador') { E.chamarCobrador(s, p.id); continue; }
      if (p.type === 'calote' && E.tirarSatisfacao && COBRANCA === 'satisfacao') {
        if (GASTADOR || s.cash > E.problemCost(s, p, 0).total * 1.3 + 100) { const x = E.tirarSatisfacao(s, p.id); r.satisfacao[x.ok ? 0 : 1]++; }
        continue;
      }
      const desc = p.type === 'calote' && COBRANCA === 'bom' ? 0.65 : 0.5;
      if (GASTADOR || s.cash > E.problemCost(s, p, desc).total + 100) { r.perdaProblemas += E.resolveProblem(s, p.id, desc).total; }
    }
    if (s.crisis) return;
    // concorrente: disputa quando pode (placar sorteado, vence ~60%)
    if (RIVAL === 'disputa' && E.rivalPodeDisputar && E.rivalPodeDisputar(s, t)) {
      const x = E.rivalDisputa(s, rng() < 0.6 ? 9 : 4, 6, t);
      if (x && x.venceu) r.rivais[0]++;
    }
    // gasta estrelas na árvore (o talento liberado mais barato, alternando)
    if (E.buySkill) {
      for (let n = 0; n < 20; n++) {
        // ramos antigos primeiro (como antes da 4b), depois Equipe/Ofício e a Maestria
        const novo = (k) => (['equipe', 'oficio'].includes(E.TALENTOS[k].ramo) ? 1 : 0);
        const lista = Object.keys(E.TALENTOS).filter((k) => E.canBuySkill(s, k))
          .sort((a, b) => novo(a) - novo(b) || E.skillLevel(s, a) - E.skillLevel(s, b));
        const k = lista[0] || (E.canBuySkill(s, 'maestria') ? 'maestria' : null);
        if (!k) break;
        E.buySkill(s, k);
      }
    }
    // vender a loja quando der
    if (E.canSell(s)) {
      // ramos novos (Atualização 2) só quando forçados, para comparar com versões antigas
      const ramos = Object.keys(CONFIG.ramos).filter((k) => E.ramoLiberado(s, k, 1)
        && (!['mercadinho', 'roupas', 'sorveteria', 'petshop', 'cafeteria', 'games', 'academia', 'floricultura', 'japones', 'pousada', 'shopping', 'bar'].includes(k) || k === process.env.RAMO));
      // RAMO=pizzaria força um ramo (quando liberado) para comparar ramos
      const forcado = process.env.RAMO && ramos.includes(process.env.RAMO) ? process.env.RAMO : null;
      // padrão: o Salão quando liberado (base estável para comparar com versões antigas)
      const padrao = ramos.includes('salao') ? 'salao' : ramos[ramos.length - 1];
      const vend = E.salesPerMin(s), rede = E.networkPerMin ? E.networkPerMin(s) : 0;
      r.lojas.push({ dias: (t - inicioLoja) / (24 * HORA), rede: rede / (vend + rede), despesa: E.expensesPerMin(s) / vend });
      inicioLoja = t;
      if (s.rival && s.rival.status === 'desistiu') r.rivais[1]++;
      s = E.sellStore(s, t, forcado || padrao);
      s.tutorialDone = true;
      r.vendas++;
      if (r.primeiraVendaDias == null) r.primeiraVendaDias = (t - T0) / (24 * HORA);
      return;
    }
    if ((AGIOTA === 'arranque' || AGIOTA === 'banco') && !arranque && (s.agiota || s.aVista)) return; // junta para pagar
    // contrata antes de evoluir (com os níveis ⭐ sempre há evolução para comprar)
    for (const k of Object.keys(CONFIG.funcionarios)) {
      if (k === 'estoquista' && process.env.SEM_ESTOQUISTA) continue;
      if (k === 'gerente' && !GERENTE) continue;
      if (s.cash > (E.hireCost ? E.hireCost(s, k) : CONFIG.funcionarios[k].custo) * 2.5) E.hire(s, k);
    }
    if (GERENTE && s.staff.gerente && E.canTrain(s) && s.cash > E.treinoCost(s) * 2) E.trainGerente(s);
    // evolui pela opção mais barata, guardando uma reserva
    for (let n = 0; n < 50; n++) {
      let k = E.upgradesForRamo(s).filter((k) => s.upgrades[k] < CONFIG.melhorias[k].nivelMaximo && ((PECA_ATIVO && !process.env.SEM_MELHORIA_PECA) || !CONFIG.melhorias[k].ramo))
        .sort((a, b) => E.upgradeCost(s, a) - E.upgradeCost(s, b))[0];
      // tudo no máximo: compra níveis ⭐ pelo botão "⭐ melhor" (como um jogador faria)
      if (!k && !process.env.SEM_ESTRELA) { const b = E.bestUpgrade(s, 'melhor'); k = b && b.key; }
      if (k && BANCO && E.bankOffer && s.cash < E.upgradeCost(s, k)) { // banco com cuidado: só o que falta
        const o = E.bankOffer(s), falta = Math.ceil(E.upgradeCost(s, k) * 1.3 + 150 - s.cash);
        if (o.disponivel && falta > 0 && falta <= o.limite * 0.5 && s.divida === 0 && E.takeLoan(s, falta, 'parcelado')) r.emprestimos++;
      }
      if (!k || s.cash < (GASTADOR ? E.upgradeCost(s, k) : E.upgradeCost(s, k) * 1.3 + 150)) break;
      E.buyUpgrade(s, k);
    }
  };

  r.arr = arr; r.sem = {}; r.semFechou = [];
  const cliente = () => {
    r.clientes++;
    // passa na prateleira antes do caixa (Loja viva)
    const c = E.rollCustomer(s);
    if (E.takeForCustomer(s, c) === 'pegou') E.receivePurchase(s, c);
    else r.perdidos++;
  };
  const sessao = (inicio) => {
    let t = inicio;
    const volta = E.advance(s, t);
    if (volta.gerente) { r.gerente[0] += volta.gerente.negociados; r.gerente[1] += volta.gerente.cheios; }
    r.protestos += volta.protestos || 0; r.aVistaVenceu += volta.aVistaVenceu ? 1 : 0;
    E.startDay(s, dia(t));
    E.refreshMissions(s, t);
    if (FAISCA) { E.markAlfa(s, dia(t)); E.setPet(s, 'faisca'); }
    if (SEMANA) E.refreshWeekly(s, dia(t));
    for (let seg = 0; seg < MINUTOS_POR_SESSAO * 60; seg++) {
      t += 1000;
      const rep = E.advance(s, t);
      r.protestos += rep.protestos || 0;
      if (s.crisis && AGIOTA && E.agiotaOffer(s).disponivel) E.takeAgiota(s, E.agiotaOffer(s).limite);
      if (AGIOTA && AGIOTA !== 'calote' && s.agiota && s.cash >= E.agiotaSaldo(s)) { E.pagarAgiota(s); if (arr.em) { arr.horas.push((t - arr.em) / HORA); arr.em = 0; } }
      if (AGIOTA === 'banco' && s.aVista && s.cash >= s.aVista.saldo) { E.payAVista(s); if (arr.em) { arr.horas.push((t - arr.em) / HORA); arr.em = 0; } }
      if ((AGIOTA === 'arranque' || AGIOTA === 'banco') && s.run >= 2 && (process.env.AG_REP || arr.run !== s.run) && !s.crisis && !s.agiota && !s.aVista && Object.values(s.upgrades).reduce((x, y) => x + y, 0) >= 3) {
        const ok = AGIOTA === 'banco' ? E.takeLoan(s, E.bankOffer(s).limite, 'avista') : E.takeAgiota(s, E.agiotaOffer(s).limite);
        if (ok) { arr.run = s.run; arr.em = t; usarDinheiro(t, true); }
      }
      if (s.crisis) { // escolhe saídas em ordem
        for (const k of ['emprestimo', 'liquidacao', 'familia', 'cortarCustos', 'equipamento']) {
          if (!s.crisis) break;
          E.crisisAction(s, k, dia(t));
        }
      }
      if (s.bankrupt) { r.falencias++; s = E.restart(s, t); s.tutorialDone = true; continue; }
      if (rep.event === 'entrega' || (E.eventActive(s) && E.eventActive(s).type === 'entrega')) E.estoqueResult(s, 8);
      if (E.frenzyState(s).status === 'pronto') E.activateFrenzy(s);
      if (E.darCafe && !process.env.SEM_CAFE && seg % 20 === 0) for (const k of CONFIG.equipe.quem) { const f = E.staffInfo(s, k); if (f && f.cansado) E.darCafe(s, k); } // SEM_CAFE=1: ninguém dá café
      if (PECA_ATIVO && E.pieceState && E.pieceState(s)) { // PECA=ativo: toca 80% das vezes e usa o poder
        const st = E.pieceState(s);
        if (st.pedindo && rng() < 0.8) { const tq = E.tapPiece(s); for (let i = 0; i < tq.clientesNovos; i++) cliente(); }
        if (st.poder.status === 'pronto') E.activatePiecePower(s);
      }
      if (FAISCA && E.faiscaState(s) && E.faiscaState(s).pedindo && rng() < 0.8) E.tapFaisca(s);
      if (SEMANA && seg % 60 === 0) { s.daily.semana.missions.forEach((m, i) => { if (E.claimWeekly(s, i)) (r.sem[m.tipo] = r.sem[m.tipo] || []).push((t - T0) / (24 * HORA) % 7); }); if (E.claimWeeklyStar(s)) r.semFechou.push((t - T0) / (24 * HORA) % 7); }
      if (s.order && s.order.status === 'oferta') E.acceptOrder(s);
      if (s.order && s.order.status !== 'oferta' && s.order.status !== 'ativa') { if (s.order.status === 'concluida') r.encomendas++; else r.encFalhas++; E.clearOrder(s); }
      if (rng() < E.clientsPerMin(s) / 60) cliente();
      if (BOOST && seg % 30 === 0) for (const k of ['panfletagem', 'vip', 'seguro'].filter((k) => BOOST.includes(k))) if (s.cash > E.boostCost(s, k) * 2) { if (E.buyBoost(s, k, t)) r.boosts++; }
      if (seg % 30 === 0) usarDinheiro(t);
      E.avancarPrimeiros(s); // primeiros passos da 1ª loja (7.8)
      E.checkAchievements(s);
      if (CONQ && seg % 30 === 0) for (const k of Object.keys(s.achievements)) if (!(r.conq = r.conq || {})[k]) r.conq[k] = (t - T0) / (24 * HORA);
      if (VISUAL && seg % 30 === 0) for (const it of E.visualEspeciais()) if (E.visualGanho(s, it.lado, it.espaco, it.id) && (r.vis = r.vis || {})[it.id] == null) { r.vis[it.id] = (t - T0) / (24 * HORA); E.setVisual(s, it.lado, it.espaco, it.id); }
      if (RESIST && seg % 30 === 0) for (const k of E.TIPOS) { const v = E.resistance(s, k); r.res = r.res || {}; for (const m of [0.1, 0.3, 0.5]) if (v >= m - 1e-9 && r.res[`${k}:${m}`] == null) r.res[`${k}:${m}`] = (t - T0) / (24 * HORA); }
      if (SERIES && seg % 30 === 0) for (const n of E.checkSeries(s)) { r.series = r.series || {}; r.series[`${n.serie}:${n.nivel}`] = (t - T0) / (24 * HORA); if (n.premio.estrelas) r.estrelasSeries = (r.estrelasSeries || 0) + n.premio.estrelas; }
    }
    if (BOOST && BOOST.includes('turno') && s.cash > E.boostCost(s, 'turno') * 2 && E.buyBoost(s, 'turno', t)) r.boosts++; // turno da noite antes de fechar
    if (s.order && s.order.status === 'ativa') r.encCortadas++; // fechou o jogo no meio
    if (s.stats.crisesSurvived + s.stats.bankruptcies > crisesAntes) { r.crises += s.stats.crisesSurvived + s.stats.bankruptcies - crisesAntes; crisesAntes = s.stats.crisesSurvived + s.stats.bankruptcies; }
    return t;
  };

  for (let d = 0; d < DIAS; d++) {
    for (const h of HORARIOS) sessao(T0 + d * 24 * HORA + (h - 7) * HORA);
    if (SERIES) E.petCarinho(s);
    r.caixaPorDia.push(Math.round(s.cash));
    r.metaPorDia.push(Math.round(E.goalProgress(s) * 100));
  }
  r.punicoes = { ...s.punishments };
  r.estrelas = s.stars;
  r.lojaFinal = `${s.ramo} nº ${s.run}`;
  r.faturado = s.stats.totalEarned || 0;
  r.score = s.score; r.agiotaEmp = s.stats.agiotaEmprestimos || 0; r.agiotaVis = s.stats.agiotaVisitas || 0;
  return r;
}

const E0 = createEngine(CONFIG, Math.random);
const res = Array.from({ length: SEMENTES }, (_, i) => jogar(i + 1));
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const primeiras = res.map((r) => r.primeiraVendaDias).filter((x) => x != null);
console.log(`Perfil: ${GASTADOR ? 'gastador' : 'cuidadoso'}`);
console.log(`Jogadores simulados: ${SEMENTES} · ${DIAS} dias · ${HORARIOS.length} sessões/dia de ${MINUTOS_POR_SESSAO} min`);
console.log(`1ª loja vendida em média no dia: ${primeiras.length ? media(primeiras).toFixed(1) : '—'} (${primeiras.length}/${SEMENTES} conseguiram)`);
console.log(`Lojas vendidas em ${DIAS} dias: média ${media(res.map((r) => r.vendas)).toFixed(1)} (mín ${Math.min(...res.map((r) => r.vendas))}, máx ${Math.max(...res.map((r) => r.vendas))})`);
console.log(`Crises por jogador: ${media(res.map((r) => r.crises)).toFixed(1)} · falências: ${media(res.map((r) => r.falencias)).toFixed(2)}`);
console.log(`Encomendas por jogador: entregues ${media(res.map((r) => r.encomendas)).toFixed(1)} · perdidas no prazo ${media(res.map((r) => r.encFalhas)).toFixed(1)} · largadas ao fechar ${media(res.map((r) => r.encCortadas)).toFixed(1)}`);
console.log('Progresso da meta (%) por dia, jogador 1:', res[0].metaPorDia.join(' '));
console.log('Caixa no fim de cada dia, jogador 1:', res[0].caixaPorDia.join(' '));
console.log(`Clientes perdidos na prateleira: ${(100 * media(res.map((r) => r.perdidos / Math.max(1, r.clientes)))).toFixed(1)}%`);
console.log(`Rivais por jogador: vencidos ${media(res.map((r) => r.rivais[0])).toFixed(1)} · desistiram ${media(res.map((r) => r.rivais[1])).toFixed(1)} (${RIVAL})`);
console.log(`Faturamento total médio: R$ ${Math.round(media(res.map((r) => r.faturado))).toLocaleString('pt-BR')}`);
if (GERENTE) console.log(`Gerente por jogador: ${media(res.map((r) => r.gerente[0])).toFixed(1)} negociados, ${media(res.map((r) => r.gerente[1])).toFixed(1)} pagos cheio`);
if (BOOST) console.log(`Boosts comprados por jogador: ${media(res.map((r) => r.boosts)).toFixed(1)}`);
if (res[0].score != null) {
  console.log(`Score no fim: média ${Math.round(media(res.map((r) => r.score)))} (mín ${Math.min(...res.map((r) => r.score))}) · protestos por jogador: ${media(res.map((r) => r.protestos)).toFixed(1)} · empréstimos: ${media(res.map((r) => r.emprestimos)).toFixed(1)}`);
  if (SEMANA) { const f = res.flatMap((r) => r.semFechou); console.log(`Semanas fechadas: ${f.length} de ${SEMENTES * Math.floor(DIAS / 7)} · dia médio ${media(f).toFixed(1)}`); for (const k of Object.keys(CONFIG.missoesSemana.tipos)) { const v = res.flatMap((r) => r.sem[k] || []); console.log(`  ${k}: ${v.length} feitas, dia médio ${v.length ? media(v).toFixed(1) : '—'}`); } }
  if (AGIOTA === 'arranque' || AGIOTA === 'banco') { const h = res.flatMap((r) => r.arr.horas).sort((a, b) => a - b); console.log(`Arranque: pagou ${h.length} · horas até pagar: metade em ${(h[h.length >> 1] || 0).toFixed(1)}, 90% em ${(h[Math.floor(h.length * 0.9)] || 0).toFixed(1)}`); }
  if (AGIOTA) console.log(`Agiota: empréstimos ${media(res.map((r) => r.agiotaEmp)).toFixed(1)} · visitas ${media(res.map((r) => r.agiotaVis)).toFixed(1)} por jogador`);
  console.log(`Perda com problemas resolvidos na mão: R$ ${Math.round(media(res.map((r) => r.perdaProblemas))).toLocaleString('pt-BR')}${COBRANCA === 'satisfacao' ? ` · satisfação certo/errado: ${media(res.map((r) => r.satisfacao[0])).toFixed(1)}/${media(res.map((r) => r.satisfacao[1])).toFixed(1)}` : ''}`);
}
if (CONQ) {
  const ks = Object.keys(require('../config.js').conquistas);
  console.log('Conquistas antigas (dia médio em que sai · % dos jogadores):');
  for (const k of ks) { const ds = res.map((r) => (r.conq || {})[k]).filter((x) => x != null);
    console.log(`  ${k.padEnd(15)} ${ds.length ? media(ds).toFixed(2).padStart(6) : '     —'} · ${Math.round(100 * ds.length / res.length)}%`); }
}
if (VISUAL) {
  console.log('Itens especiais (dia médio em que sai · % dos jogadores):');
  for (const it of E0.visualEspeciais()) { const ds = res.map((r) => (r.vis || {})[it.id]).filter((x) => x != null);
    console.log(`  ${(it.lado + '.' + it.espaco + '.' + it.id).padEnd(24)} ${ds.length ? media(ds).toFixed(2).padStart(6) : '     —'} · ${Math.round(100 * ds.length / res.length)}%`); }
}
if (RESIST) {
  console.log('Resistências (dia médio em que chega a 10% / 30% / 50% · punições no fim):');
  for (const k of ['boleto', 'calote', 'fiscal']) {
    const col = (m) => { const ds = res.map((r) => (r.res || {})[`${k}:${m}`]).filter((x) => x != null); return ds.length ? `${media(ds).toFixed(2)} (${Math.round(100 * ds.length / res.length)}%)` : '—'; };
    console.log(`  ${k.padEnd(7)} ${col(0.1).padStart(12)} ${col(0.3).padStart(12)} ${col(0.5).padStart(12)} · ${media(res.map((r) => r.punicoes[k])).toFixed(1)}`);
  }
}
console.log('Loja final dos 5 primeiros:', res.slice(0, 5).map((r) => r.lojaFinal).join(' | '));

// Por loja: dias para vender, % da rede na renda e despesa ÷ vendas na hora da venda
console.log('Loja | dias (média, máx) | rede % | despesa % | jogadores');
for (let i = 0; i < 40; i++) {
  const l = res.map((r) => r.lojas[i]).filter(Boolean);
  if (!l.length) break;
  const d = l.map((x) => x.dias);
  console.log(`${String(i + 1).padStart(4)}ª | ${media(d).toFixed(2)} (${Math.max(...d).toFixed(2)}) | ${(100 * media(l.map((x) => x.rede))).toFixed(0)}% | ${(100 * media(l.map((x) => x.despesa))).toFixed(0)}% | ${l.length}`);
}

if (SERIES) {
  console.log('Série | dia médio do 🥉 / 🥈 / 🥇 (quantos chegaram)');
  for (const k of Object.keys(CONFIG.series)) {
    const cols = [1, 2, 3].map((n) => { const d = res.map((r) => r.series && r.series[`${k}:${n}`]).filter((x) => x != null); return d.length ? `${media(d).toFixed(1)} (${d.length})` : '—'; });
    console.log(`${k.padEnd(12)} | ${cols.join(' / ')}`);
  }
  console.log(`Estrelas extras das pratas em ${DIAS} dias: ${media(res.map((r) => r.estrelasSeries || 0)).toFixed(1)}`);
}
