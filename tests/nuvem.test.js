// Save na nuvem (18/12). Rodar com:  npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const CONFIG = require('../config.js');
const { createEngine } = require('../engine.js');
const N = require('../nuvem.js');

const T0 = 1_700_000_000_000;
const H = 3600e3;
const eng = () => createEngine(CONFIG, () => 0.5);
const CFG = { jogoNovoAte: 5000 };

function comProgresso(E, run) {
  const s = E.newGame(T0, { run, wins: run - 1 });
  s.stats.totalEarned = 1e6;
  return s;
}

// ---------- Task 1: lógica pura ----------
test('decidir: nuvem vazia → subir', () => {
  const E = eng(); const s = comProgresso(E, 3);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: null, cfg: CFG }), 'subir');
});

test('decidir: aparelho com jogo novo e nuvem com save → trazer', () => {
  const E = eng(); const s = E.newGame(T0);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'trazer');
});

test('decidir: mesma versão e mesma marca → nada; marca diferente → subir', () => {
  const E = eng(); const s = comProgresso(E, 3);
  const nuvem = { save: 'x', atualizado_em: 'v1' };
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: N.marca(s) }, nuvem, cfg: CFG }), 'nada');
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: 'outra' }, nuvem, cfg: CFG }), 'subir');
});

test('decidir: nuvem mudou e o aparelho não → trazer; os dois mudaram → perguntar', () => {
  const E = eng(); const s = comProgresso(E, 3);
  const nuvem = { save: 'x', atualizado_em: 'v2' };
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: N.marca(s) }, nuvem, cfg: CFG }), 'trazer');
  assert.equal(N.decidir({ local: s, meta: { versaoVista: 'v1', marca: 'outra' }, nuvem, cfg: CFG }), 'perguntar');
});

test('decidir: primeiro login com progresso nos dois lados → perguntar', () => {
  const E = eng(); const s = comProgresso(E, 3);
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'perguntar');
});

test('marca: o tempo fora não muda; comprar evolução muda', () => {
  const E = eng(); const s = comProgresso(E, 2);
  s.cash = 1e9;
  const m = N.marca(s);
  E.advance(s, T0 + 5 * H);
  assert.equal(N.marca(s), m);
  assert.ok(E.buyUpgrade(s, 'divulgacao'));
  assert.notEqual(N.marca(s), m);
});

test('jogoNovo: só 1ª loja com menos de R$ 5 mil ganhos', () => {
  const E = eng();
  const a = E.newGame(T0); a.stats.totalEarned = 4999;
  const b = E.newGame(T0); b.stats.totalEarned = 5000;
  const c = E.newGame(T0, { run: 2, wins: 1 }); c.stats.totalEarned = 0;
  assert.equal(N.jogoNovo(a, CFG), true);
  assert.equal(N.jogoNovo(b, CFG), false);
  assert.equal(N.jogoNovo(c, CFG), false);
});

test('resumo, mascararEmail e limparCodigo', () => {
  const E = eng(); const s = comProgresso(E, 4); s.cash = 1234;
  const r = N.resumo(s, CONFIG);
  assert.equal(r.loja, 4); assert.equal(r.dinheiro, 1234);
  assert.equal(r.ramo, CONFIG.ramos[s.ramo].nome); assert.equal(r.icone, CONFIG.ramos[s.ramo].icone);
  assert.equal(N.mascararEmail('fulano@gmail.com'), 'fu***@gmail.com');
  assert.equal(N.mascararEmail('a@b.co'), 'a***@b.co');
  assert.equal(N.limparCodigo(' 123-456 '), '123456');
});

// ---------- Task 2: sincronizador ----------
function memoria() {
  const m = {};
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m };
}
function falsos(opts = {}) {
  const chamadas = { inserir: [], atualizar: [], ler: 0, confirmar: [], apagar: 0, sair: 0 };
  let linha = opts.linha || null, n = 0, user = opts.user === undefined ? { id: 'u1', email: 'fulano@gmail.com' } : opts.user;
  const auth = {
    async enviar(email) { if (opts.erroEnviar) throw opts.erroEnviar; },
    async confirmar(email, token) { chamadas.confirmar.push([email, token]); if (opts.erroConfirmar) throw opts.erroConfirmar; user = { id: 'u1', email }; },
    async sair() { chamadas.sair++; user = null; },
    async usuario() { return user; },
    async apagarConta() { chamadas.apagar++; linha = null; },
  };
  const repo = {
    async ler(id) { chamadas.ler++; if (opts.erroRepo) throw opts.erroRepo; return linha; },
    async inserir(l) {
      chamadas.inserir.push(l);
      if (opts.erroRepo) throw opts.erroRepo;
      if (opts.travar) return new Promise(() => {});
      if (linha) throw { duplicado: true };
      linha = { ...l, atualizado_em: 'v' + (++n) }; return { atualizado_em: linha.atualizado_em };
    },
    async atualizar(id, campos, versao) {
      chamadas.atualizar.push([id, campos, versao]);
      if (opts.erroRepo) throw opts.erroRepo;
      if (!linha || linha.atualizado_em !== versao) return null;
      linha = { ...linha, ...campos, atualizado_em: 'v' + (++n) }; return { atualizado_em: linha.atualizado_em };
    },
  };
  return { auth, repo, chamadas, get linha() { return linha; }, set linha(v) { linha = v; } };
}
async function sinc(f, extra = {}) {
  const E = eng(), arm = extra.arm || memoria();
  const S = N.criarSincronia({ auth: f.auth, repo: f.repo, E, C: { ...CONFIG, nuvem: { ...CONFIG.nuvem, ...CFG } }, armazenamento: arm, agora: () => T0, versaoJogo: 'v55', tempoLimiteMs: extra.tempoLimiteMs || 1000 });
  await S.iniciar();
  return { S, E, arm };
}

test('sinc: primeira subida insere o save com o resumo; a segunda atualiza pela versão vista', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  assert.deepEqual(await S.subir(s), { ok: true });
  const l = f.chamadas.inserir[0];
  assert.equal(l.user_id, 'u1'); assert.equal(l.save, E.exportBackup(s)); assert.equal(l.loja, 3);
  assert.equal(l.ramo, s.ramo); assert.equal(l.dinheiro, s.cash); assert.equal(l.versao_jogo, 'v55'); assert.ok(l.aparelho);
  assert.deepEqual(await S.subir(s), { ok: true });
  assert.equal(f.chamadas.atualizar[0][2], 'v1');
  assert.equal(S.estado().pendente, false);
});

test('sinc: outro aparelho subiu no meio → conflito, e a meta não muda', async () => {
  const f = falsos(); const { S, E, arm } = await sinc(f);
  const s = comProgresso(E, 3);
  await S.subir(s);
  const antes = arm.getItem('portas-abertas-nuvem');
  f.linha = { ...f.linha, atualizado_em: 'outro' };
  assert.deepEqual(await S.subir(s), { ok: false, motivo: 'conflito' });
  assert.equal(arm.getItem('portas-abertas-nuvem'), antes);
});

test('sinc: inserir duplicado (outro aparelho criou a linha) → conflito', async () => {
  const f = falsos({ linha: { save: 'x', atualizado_em: 'z' } }); const { S, E } = await sinc(f);
  assert.deepEqual(await S.subir(comProgresso(E, 3)), { ok: false, motivo: 'conflito' });
});

test('sinc: sem internet → pendente; a próxima tenta de novo', async () => {
  const f = falsos({ erroRepo: { offline: true } }); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  assert.deepEqual(await S.subir(s), { ok: false, motivo: 'offline' });
  assert.equal(S.estado().pendente, true);
  await S.subir(s);
  assert.equal(f.chamadas.inserir.length, 2);
});

test('sinc: rede que trava vira offline no tempo-limite', async () => {
  const f = falsos({ travar: true }); const { S, E } = await sinc(f, { tempoLimiteMs: 50 });
  const t = Date.now();
  assert.deepEqual(await S.subir(comProgresso(E, 3)), { ok: false, motivo: 'offline' });
  assert.ok(Date.now() - t < 1000);
  assert.equal(S.estado().pendente, true);
});

test('sinc: duas subidas ao mesmo tempo → só uma vai', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  const [a, b] = await Promise.all([S.subir(s), S.subir(s)]);
  assert.deepEqual(a, { ok: true }); assert.deepEqual(b, { ok: false, motivo: 'ocupado' });
  assert.equal(f.chamadas.inserir.length, 1);
  assert.equal(S.estado().pendente, true);
});

test('sinc: save grande demais não sobe', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3); s.lixo = 'x'.repeat(500001);
  assert.deepEqual(await S.subir(s), { ok: false, motivo: 'grande' });
  assert.equal(f.chamadas.inserir.length, 0);
});

test('sinc: sessão que deixou de valer → saiu, sem tocar no save do aparelho', async () => {
  const f = falsos({ erroRepo: { status: 401 } }); const arm = memoria(); arm.setItem('portas-abertas-save-v1', 'meu-save');
  const { S, E } = await sinc(f, { arm });
  assert.deepEqual(await S.subir(comProgresso(E, 3)), { ok: false, motivo: 'saiu' });
  assert.equal(S.estado().logado, false);
  assert.equal(arm.getItem('portas-abertas-save-v1'), 'meu-save');
});

test('sinc: código com espaços é limpo; código errado → erro codigo', async () => {
  const f = falsos({ user: null }); const { S } = await sinc(f);
  assert.deepEqual(await S.confirmarCodigo('a@b.co', ' 123 456 '), { ok: true });
  assert.deepEqual(f.chamadas.confirmar[0], ['a@b.co', '123456']);
  assert.equal(S.estado().logado, true);
  const g = falsos({ user: null, erroConfirmar: { message: 'Token has expired or is invalid' } }); const r = await sinc(g);
  assert.deepEqual(await r.S.confirmarCodigo('a@b.co', '000000'), { ok: false, erro: 'codigo' });
});

test('sinc: e-mail inválido nem chama o servidor; limite → erro limite', async () => {
  const f = falsos({ user: null }); const { S } = await sinc(f);
  assert.deepEqual(await S.enviarCodigo('sem-arroba'), { ok: false, erro: 'email' });
  const g = falsos({ user: null, erroEnviar: { limite: true } }); const r = await sinc(g);
  assert.deepEqual(await r.S.enviarCodigo('a@b.co'), { ok: false, erro: 'limite' });
});

test('sinc: verificar devolve a decisão com a linha; offline → offline', async () => {
  const f = falsos({ linha: { save: 'x', atualizado_em: 'v9' } }); const { S, E } = await sinc(f);
  const r = await S.verificar(comProgresso(E, 3));
  assert.equal(r.acao, 'perguntar'); assert.equal(r.nuvem.atualizado_em, 'v9');
  const g = falsos({ erroRepo: { offline: true } }); const q = await sinc(g);
  assert.equal((await q.S.verificar(comProgresso(q.E, 3))).acao, 'offline');
});

test('sinc: trazer save estragado lança e não mexe em nada', async () => {
  const f = falsos(); const { S, E, arm } = await sinc(f);
  const antes = arm.getItem('portas-abertas-nuvem');
  assert.throws(() => S.trazer({ save: 'lixo', atualizado_em: 'v1' }, comProgresso(E, 3)));
  assert.equal(S.reserva(), null);
  assert.equal(arm.getItem('portas-abertas-nuvem'), antes);
});

test('sinc: trazer guarda o save antigo como reserva e passa a seguir a versão da nuvem', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const velho = comProgresso(E, 2), daNuvem = comProgresso(E, 7);
  const novo = S.trazer({ save: E.exportBackup(daNuvem), atualizado_em: 'v5' }, velho, { guardarReserva: true });
  assert.equal(novo.run, 7);
  assert.equal(S.reserva(), E.exportBackup(velho));
  assert.equal(await S.verificar(novo).then((r) => r.acao), 'subir'); // a linha falsa está vazia
});

test('sinc: manter o do aparelho grava a nuvem antiga como reserva, condicionado à versão dela', async () => {
  const f = falsos({ linha: { save: 'DA-NUVEM', atualizado_em: 'v7' } }); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  assert.deepEqual(await S.manterLocal(s, { save: 'DA-NUVEM', atualizado_em: 'v7' }), { ok: true });
  const [, campos, versao] = f.chamadas.atualizar[0];
  assert.equal(versao, 'v7'); assert.equal(campos.reserva, 'DA-NUVEM'); assert.equal(campos.save, E.exportBackup(s));
  assert.equal((await S.verificar(s)).acao, 'nada');
});

test('sinc: outra conta no mesmo aparelho recomeça a comparação (pergunta em vez de trazer)', async () => {
  const f = falsos({ linha: { save: 'x', atualizado_em: 'v3' } }); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  await S.manterLocal(s, { save: 'x', atualizado_em: 'v3' });
  await S.sair();
  f.linha = { save: 'y', atualizado_em: 'w1' };
  await S.confirmarCodigo('outra@x.com', '111111');
  assert.equal((await S.verificar(s)).acao, 'perguntar');
});

test('sinc: apagar conta chama o servidor, sai e limpa a meta (o aparelho continua o mesmo)', async () => {
  const f = falsos(); const { S, E, arm } = await sinc(f);
  await S.subir(comProgresso(E, 3));
  const ap = JSON.parse(arm.getItem('portas-abertas-nuvem')).aparelho;
  assert.deepEqual(await S.apagarConta(), { ok: true });
  assert.equal(f.chamadas.apagar, 1); assert.equal(S.estado().logado, false);
  assert.deepEqual(JSON.parse(arm.getItem('portas-abertas-nuvem')), { aparelho: ap });
});

// ---------- Task 3: adaptadores do Supabase ----------
// cliente falso no formato encadeado do supabase-js: cada chamada é anotada e o fim da corrente devolve `resposta`
function clienteFalso(resposta) {
  const log = [];
  const corrente = () => {
    const c = {};
    for (const m of ['select', 'eq', 'insert', 'update', 'maybeSingle', 'single']) c[m] = (...a) => { log.push([m, ...a]); return c; };
    c.then = (ok, falha) => (resposta instanceof Error ? Promise.reject(resposta) : Promise.resolve(resposta)).then(ok, falha);
    return c;
  };
  return { log, from: (t) => { log.push(['from', t]); return corrente(); }, rpc: async (f) => { log.push(['rpc', f]); return resposta; },
    auth: { signInWithOtp: async (o) => { log.push(['otp', o]); return resposta; }, verifyOtp: async (o) => { log.push(['verify', o]); return resposta; },
      getSession: async () => resposta, signOut: async (o) => { log.push(['signOut', o]); return {}; } } };
}

test('supabase: ativa só com url e chave', () => {
  assert.equal(N.ativa({ nuvem: { url: '', chave: '' } }, {}), false);
  assert.equal(N.ativa({ nuvem: { url: 'https://x.supabase.co', chave: 'k' } }, { supabase: {} }), true);
  assert.equal(N.ativa({ nuvem: { url: 'https://x.supabase.co', chave: 'k' } }, {}), false); // biblioteca não carregou
});

test('supabase: repo traduz duplicado, rede e sessão inválida', async () => {
  await assert.rejects(N.criarRepoSupabase(clienteFalso({ data: null, error: { code: '23505', message: 'duplicate' } })).inserir({}), (e) => e.duplicado === true);
  await assert.rejects(N.criarRepoSupabase(clienteFalso(new TypeError('Failed to fetch'))).ler('u1'), (e) => e.offline === true);
  await assert.rejects(N.criarRepoSupabase(clienteFalso({ data: null, error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 })).ler('u1'), (e) => e.offline === true);
  await assert.rejects(N.criarRepoSupabase(clienteFalso({ data: null, error: { code: 'PGRST301', message: 'JWT expired' }, status: 401 })).ler('u1'), (e) => e.status === 401);
});

test('supabase: atualizar só onde a versão bate; sem linha → null', async () => {
  const cli = clienteFalso({ data: [], error: null });
  assert.equal(await N.criarRepoSupabase(cli).atualizar('u1', { save: 's' }, 'v1'), null);
  assert.deepEqual(cli.log.filter((l) => l[0] === 'eq'), [['eq', 'user_id', 'u1'], ['eq', 'atualizado_em', 'v1']]);
  const ok = await N.criarRepoSupabase(clienteFalso({ data: [{ atualizado_em: 'v2' }], error: null })).atualizar('u1', {}, 'v1');
  assert.deepEqual(ok, { atualizado_em: 'v2' });
});

test('supabase: auth pede código de e-mail (não link) e confirma com tipo email; 429 → limite', async () => {
  const cli = clienteFalso({ data: {}, error: null }); const A = N.criarAuthSupabase(cli);
  await A.enviar('a@b.co'); await A.confirmar('a@b.co', '123456');
  assert.deepEqual(cli.log.find((l) => l[0] === 'otp')[1], { email: 'a@b.co', options: { shouldCreateUser: true } });
  assert.deepEqual(cli.log.find((l) => l[0] === 'verify')[1], { email: 'a@b.co', token: '123456', type: 'email' });
  await assert.rejects(N.criarAuthSupabase(clienteFalso({ error: { status: 429, message: 'rate limit' } })).enviar('a@b.co'), (e) => e.limite === true);
  const u = await N.criarAuthSupabase(clienteFalso({ data: { session: { user: { id: 'u9', email: 'z@z.z' } } } })).usuario();
  assert.deepEqual(u, { id: 'u9', email: 'z@z.z' });
});

test('supabase: o jogo guarda a biblioteca e a nuvem no cache offline', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  for (const f of ['lib/supabase.js', 'nuvem.js']) assert.ok(sw.includes(`'${f}'`), f);
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.indexOf('lib/supabase.js') < html.indexOf('ui.js') && html.indexOf('nuvem.js') < html.indexOf('ui.js'));
  assert.deepEqual(Object.keys(CONFIG.nuvem).sort(), ['chave', 'intervaloMin', 'jogoNovoAte', 'url']);
});

test('sw.js guarda a política de privacidade no cache', () => {
  const sw = require('fs').readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8');
  assert.match(sw, /'privacidade\.html'/);
});

// ---------- Revisão final: casos de conflito ----------
test('revisão: trazer automático não apaga a reserva de uma escolha anterior', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const escolhido = comProgresso(E, 2), outro = comProgresso(E, 7);
  S.trazer({ save: E.exportBackup(outro), atualizado_em: 'v5' }, escolhido, { guardarReserva: true });
  assert.equal(S.reserva(), E.exportBackup(escolhido));
  S.trazer({ save: E.exportBackup(comProgresso(E, 8)), atualizado_em: 'v6' }, outro); // automático
  assert.equal(S.reserva(), E.exportBackup(escolhido));
});

test('revisão: ficar com o do aparelho guarda o save da nuvem também na reserva do aparelho', async () => {
  const E0 = eng(); const daNuvem = E0.exportBackup(comProgresso(E0, 7));
  const f = falsos({ linha: { save: daNuvem, atualizado_em: 'v7' } }); const { S, E } = await sinc(f);
  assert.deepEqual(await S.manterLocal(comProgresso(E, 3), { save: daNuvem, atualizado_em: 'v7' }), { ok: true });
  assert.equal(S.reserva(), daNuvem);
});

test('revisão: subida que termina durante a leitura descarta a leitura velha (não traz save antigo)', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  await S.subir(s); // v1
  let soltar; const lerOrig = f.repo.ler;
  f.repo.ler = () => new Promise((r) => { soltar = () => r({ save: E.exportBackup(comProgresso(E, 3)), atualizado_em: 'v1' }); });
  const leitura = S.verificar(s);
  f.repo.ler = lerOrig;
  s.uso = { botoes: { x: 5 } };
  await S.subir(s); // v2, com a marca nova
  soltar();
  assert.notEqual((await leitura).acao, 'trazer');
});

test('revisão: linha sumiu da nuvem → a próxima subida insere de novo (sem laço de conflito)', async () => {
  const f = falsos(); const { S, E } = await sinc(f);
  const s = comProgresso(E, 3);
  await S.subir(s);
  f.linha = null; // conta apagada em outro aparelho / linha apagada no painel
  assert.equal((await S.verificar(s)).acao, 'subir');
  assert.deepEqual(await S.subir(s), { ok: true });
  assert.equal(f.chamadas.inserir.length, 2);
});

test('revisão: jogo novo que já subiu não puxa a própria subida antiga', () => {
  const E = eng(); const s = E.newGame(T0, {}); s.stats.totalEarned = 4900; s.uso = { botoes: { x: 9 } };
  const meta = { versaoVista: 'v1', marca: 'outra' };
  assert.equal(N.decidir({ local: s, meta, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'subir');
  assert.equal(N.decidir({ local: s, meta: {}, nuvem: { save: 'x', atualizado_em: 'v1' }, cfg: CFG }), 'trazer');
});

test('revisão: SQL limita o tamanho dos textos pequenos e tira o truncate', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'docs', 'nuvem', 'supabase.sql'), 'utf8');
  for (const c of ['ramo', 'versao_jogo', 'aparelho']) assert.match(sql, new RegExp(`length\\(${c}\\) <= \\d+`));
  assert.match(sql, /revoke truncate/i);
  assert.match(sql, /grant select, insert, update on public\.saves to authenticated/);
});

test('sinc: a subida chegou na nuvem mas a resposta se perdeu (jogo fechado) → segue subindo, sem perguntar', async () => {
  const f = falsos(); const { S, E } = await sinc(f); const s = comProgresso(E, 3);
  assert.equal((await S.subir(s)).ok, true);
  const real = f.repo.atualizar;
  f.repo.atualizar = async (...a) => { await real(...a); throw { offline: true }; };
  s.wins += 1;
  assert.equal((await S.subir(s)).ok, false);
  f.repo.atualizar = real;
  s.wins += 1; // jogou mais no mesmo aparelho
  assert.equal((await S.verificar(s)).acao, 'subir');
  assert.equal((await S.subir(s)).ok, true);
  assert.equal(E.importBackup(f.linha.save, Date.now()).wins, s.wins);
});

test('sinc: se quem gravou por último foi outro aparelho, continua perguntando', async () => {
  const f = falsos(); const { S, E } = await sinc(f); const s = comProgresso(E, 3);
  await S.subir(s);
  f.linha = { ...f.linha, aparelho: 'ap-outro', atualizado_em: 'v-outro' };
  s.wins += 1;
  assert.equal((await S.verificar(s)).acao, 'perguntar');
});
