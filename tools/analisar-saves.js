// Relatório de uso a partir dos saves que os jogadores colam na enquete.
// Uso:  node tools/analisar-saves.js respostas.csv   (ou .txt com um save por linha)
// Acha todos os códigos "EMPREENDEDOR1:..." no arquivo (a planilha de respostas do Google Forms
// exportada em CSV serve), lê cada save e mostra o que mais e o que menos se usa no jogo.
const fs = require('fs');
const path = require('path');
const C = require('../config.js');
const { createEngine } = require('../engine.js');

const arquivo = process.argv[2];
if (!arquivo) { console.log('Uso: node tools/analisar-saves.js respostas.csv'); process.exit(1); }
const texto = fs.readFileSync(path.resolve(arquivo), 'utf8');
const codigos = [...texto.matchAll(/EMPREENDEDOR1:[A-Za-z0-9+/=\s]+/g)].map((m) => m[0].replace(/\s+/g, ''));
if (!codigos.length) { console.log('Nenhum save encontrado (procuro textos que começam com EMPREENDEDOR1:).'); process.exit(1); }

const E = createEngine(C, Math.random);
const saves = [];
for (const c of codigos) {
  try { saves.push(E.importBackup(c, Date.now())); } catch (e) { console.log('Save ilegível, pulei:', e.message); }
}
const n = saves.length;
const fmt = (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
const R = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const horas = (s) => Math.max(0.1, (s.stats.playMs || 0) / 3600e3);
const linha = (cols, larg) => cols.map((c, i) => String(c).padEnd(larg[i] || 12)).join(' ');

console.log(`\n=== ${n} save(s) lido(s) ===\n`);
console.log(linha(['Loja', 'Nº', 'Vendidas', 'Ramo', 'Dias', 'Horas', 'Sessões', 'Faturou', 'Score'], [22, 4, 9, 14, 5, 6, 8, 18, 6]));
for (const s of saves) {
  console.log(linha([(s.nomeLoja || '(sem nome)').slice(0, 21), s.run, s.wins, s.ramo, s.stats.daysPlayed || '?', fmt(horas(s)),
    s.stats.sessions || '?', R(s.stats.totalEarned || 0), s.score == null ? '-' : Math.round(s.score)], [22, 4, 9, 14, 5, 6, 8, 18, 6]));
}

// ---------- O que mais se usa (contadores que o jogo já guarda) ----------
const USO = {
  frenzies: '⚡ Frenesi usado', pecaPoderes: '✨ Poder da peça', pecaToques: '👆 Toques na peça', upgradesBought: '⬆️ Evoluções compradas',
  hires: '👥 Contratações', problemsResolved: '🧯 Problemas resolvidos', perfects: '🎯 Minigames perfeitos',
  negotiations: '🤝 Negociações', orders: '📋 Encomendas entregues', missions: '✅ Missões do dia', semanais: '📅 Missões da semana',
  rivaisVencidos: '🥊 Rivais vencidos', emprestimos: '🏦 Empréstimos no banco', agiotaEmprestimos: '🕶️ Empréstimos do agiota',
  cobradores: '📞 Cobrador chamado', satisfacoes: '😤 Tirar satisfação', faiscaToques: '🐉 Toques no Faísca', petToques: '🐾 Toques no pet',
  crisesSurvived: '🌪️ Crises superadas', bankruptcies: '💥 Falências',
};
console.log('\n=== O que mais se usa (média por hora de jogo, do mais ao menos usado) ===\n');
const uso = Object.entries(USO).map(([k, nome]) => {
  const porHora = saves.reduce((t, s) => t + (s.stats[k] || 0) / horas(s), 0) / n;
  const total = saves.reduce((t, s) => t + (s.stats[k] || 0), 0);
  const usaram = saves.filter((s) => (s.stats[k] || 0) > 0).length;
  return { nome, porHora, total, usaram };
}).sort((a, b) => b.porHora - a.porHora);
for (const u of uso) console.log(linha([u.nome, fmt(u.porHora) + '/h', 'total ' + u.total, `${u.usaram}/${n} usaram`], [30, 10, 14, 12]));

// ---------- Contadores detalhados (só em saves de versões com registro de uso) ----------
const comUso = saves.filter((s) => s.uso && typeof s.uso === 'object');
if (comUso.length) {
  const soma = (campo) => {
    const t = {};
    for (const s of comUso) for (const [k, v] of Object.entries(s.uso[campo] || {})) t[k] = (t[k] || 0) + v;
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  };
  console.log(`\n=== Botões mais tocados (${comUso.length} save(s) com registro de uso) ===\n`);
  for (const [k, v] of soma('botoes').slice(0, 25)) console.log(linha([k, v], [30, 8]));
  console.log('\n=== Evoluções mais compradas (todas as lojas) ===\n');
  for (const [k, v] of soma('evolucoes')) console.log(linha([(C.melhorias[k] || {}).nome || k, v], [30, 8]));
  const ordem = {};
  for (const s of comUso) for (const [k, v] of Object.entries(s.uso.ordemMedia || {})) (ordem[k] = ordem[k] || []).push(v);
  if (Object.keys(ordem).length) {
    console.log('\n=== Em que ordem cada evolução é comprada (1 = a primeira da loja) ===\n');
    Object.entries(ordem).map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / l.length]).sort((a, b) => a[1] - b[1])
      .forEach(([k, v]) => console.log(linha([(C.melhorias[k] || {}).nome || k, fmt(v) + 'ª'], [30, 8])));
  }
  console.log('\n=== Tempo em cada aba ===\n');
  for (const [k, v] of soma('abasMs')) console.log(linha([k, fmt(v / 60000) + ' min'], [30, 12]));
}

// ---------- Talentos ----------
console.log('\n=== Talentos: quem comprou e nível médio (dos mais aos menos escolhidos) ===\n');
const tal = [];
for (const g of Object.values(C.talentos)) for (const [k, t] of Object.entries(g.itens)) {
  const niveis = saves.map((s) => (s.skills && s.skills[k]) || 0);
  tal.push({ nome: `${t.icone} ${t.nome}`, compraram: niveis.filter((x) => x > 0).length, media: niveis.reduce((a, b) => a + b, 0) / n, max: t.max });
}
tal.sort((a, b) => b.compraram - a.compraram || b.media - a.media);
for (const t of tal) console.log(linha([t.nome, `${t.compraram}/${n}`, `nível médio ${fmt(t.media)} de ${t.max}`], [30, 8, 22]));

// ---------- Evoluções da loja atual ----------
console.log('\n=== Evoluções da loja atual de cada um (nível médio, só de quem tem a evolução no ramo) ===\n');
const evo = {};
for (const s of saves) for (const k of E.upgradesForRamo(s)) (evo[k] = evo[k] || []).push(s.upgrades[k] || 0);
Object.entries(evo).map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / l.length, l.length]).sort((a, b) => b[1] - a[1])
  .forEach(([k, m, q]) => console.log(linha([(C.melhorias[k] || {}).nome || k, `nível médio ${fmt(m)}`, `${q} loja(s)`], [30, 18, 10])));

// ---------- Ramos ----------
console.log('\n=== Ramos já jogados ===\n');
const ramos = {};
for (const s of saves) for (const r of s.stats.ramosJogados || []) ramos[r] = (ramos[r] || 0) + 1;
Object.entries(ramos).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(linha([(C.ramos[k] || {}).nome || k, `${v}/${n}`], [30, 8])));
console.log('');
