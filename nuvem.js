// Save na nuvem (Fase 1 do servidor). Lógica separada da tela: decisão de subir/trazer/perguntar e o sincronizador,
// que recebe "auth" e "repo" (Supabase no jogo, falsos nos testes). Desenho: docs/superpowers/specs/2026-12-18-save-na-nuvem-design.md
(function (root) {
  // ---------- Lógica pura ----------
  const soma = (o) => Object.values(o || {}).reduce((a, v) => a + (Number(v) || 0), 0);

  // Marca das ações do jogador (o tempo fora não muda): loja, vendas, níveis comprados e toques em botões
  function marca(s) {
    return `${s.run || 1}|${s.wins || 0}|${soma(s.upgrades)}|${soma(s.uso && s.uso.botoes)}`;
  }
  function jogoNovo(s, cfg) {
    return (s.run || 1) === 1 && ((s.stats && s.stats.totalEarned) || 0) < cfg.jogoNovoAte;
  }
  function resumo(s, C) {
    const r = (C.ramos && C.ramos[s.ramo]) || { nome: s.ramo || 'Loja', icone: '🏪' };
    return { ramo: r.nome, icone: r.icone, loja: s.run || 1, dinheiro: s.cash || 0 };
  }
  function mascararEmail(email) {
    const [u, d] = String(email || '').split('@');
    if (!d) return '';
    return u.slice(0, Math.min(2, Math.max(1, u.length - 1))) + '***@' + d;
  }
  function limparCodigo(txt) { return String(txt || '').replace(/\D+/g, ''); }

  // subir | trazer | perguntar | nada
  function decidir({ local, meta, nuvem, cfg }) {
    meta = meta || {};
    if (!nuvem) return 'subir';
    const mudouAqui = meta.marca !== marca(local);
    if (meta.versaoVista && meta.versaoVista === nuvem.atualizado_em) return mudouAqui ? 'subir' : 'nada';
    if (!meta.versaoVista && jogoNovo(local, cfg)) return 'trazer'; // aparelho que nunca sincronizou, com jogo recém-começado
    if (meta.versaoVista && !mudouAqui) return 'trazer';
    return 'perguntar';
  }

  // ---------- Sincronizador ----------
  const META = 'portas-abertas-nuvem', RESERVA = 'portas-abertas-nuvem-reserva';
  const MAX_SAVE = 500000;
  const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // auth = { enviar(email), confirmar(email, token), sair(), usuario() -> {id,email}|null, apagarConta() }
  // repo = { ler(id) -> linha|null, inserir(linha) -> {atualizado_em}, atualizar(id, campos, versao) -> {atualizado_em}|null }
  // Erros esperados: { offline: true } (rede), { status: 401 } (sessão inválida), { duplicado: true }, { limite: true }
  function criarSincronia({ auth, repo, E, C, armazenamento, agora, tempoLimiteMs = 15000, versaoJogo = '' }) {
    const cfg = (C && C.nuvem) || {};
    let user = null, ocupado = false, pendente = false, erro = null, pediuDeNovo = false;

    function lerMeta() { try { return JSON.parse(armazenamento.getItem(META)) || {}; } catch (e) { return {}; } }
    function gravarMeta(m) { armazenamento.setItem(META, JSON.stringify(m)); }
    let meta = lerMeta();
    if (!meta.aparelho) { meta.aparelho = 'ap-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); gravarMeta(meta); }
    const zerarMeta = () => { meta = { aparelho: meta.aparelho }; gravarMeta(meta); };

    // promessa com tempo-limite: travou → conta como sem internet
    function comTempo(p) {
      let t;
      return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej({ offline: true }), tempoLimiteMs); })])
        .finally(() => clearTimeout(t));
    }
    function motivoDe(e) {
      if (e && e.status === 401) { user = null; return 'saiu'; }
      if (e && e.offline) return 'offline';
      return 'outro';
    }

    // O save deste aparelho se perdeu (não abriu): esquece a versão vista, senão o jogo novo subiria por cima do save bom
    function esquecerLocal() { delete meta.versaoVista; delete meta.marca; gravarMeta(meta); }

    async function iniciar() {
      try { user = await comTempo(auth.usuario()); } catch (e) { user = null; }
      // sessão de outra conta neste aparelho: recomeça a comparação
      if (user && meta.usuario && meta.usuario !== user.id) zerarMeta();
      if (user && !meta.usuario) { meta.usuario = user.id; gravarMeta(meta); }
      return estado();
    }
    function estado() {
      return { logado: !!user, email: user ? user.email : null, pendente, ultimoEnvio: meta.ultimoEnvio || null, ocupado, erro };
    }

    async function enviarCodigo(email) {
      email = String(email || '').trim();
      if (!EMAIL_OK.test(email)) return { ok: false, erro: 'email' };
      try { await comTempo(auth.enviar(email)); return { ok: true }; } catch (e) {
        return { ok: false, erro: e && e.limite ? 'limite' : e && e.offline ? 'offline' : 'outro' };
      }
    }
    async function confirmarCodigo(email, codigo) {
      try { await comTempo(auth.confirmar(String(email || '').trim(), limparCodigo(codigo))); } catch (e) {
        return { ok: false, erro: e && e.offline ? 'offline' : 'codigo' };
      }
      try { user = await comTempo(auth.usuario()); } catch (e) { user = null; }
      if (!user) return { ok: false, erro: 'outro' };
      if (meta.usuario !== user.id) zerarMeta();
      meta.usuario = user.id; meta.aceite = agora(); gravarMeta(meta);
      return { ok: true };
    }

    function campos(s, codigo) {
      const r = resumo(s, C);
      return { save: codigo, ramo: s.ramo, loja: r.loja, dinheiro: r.dinheiro, versao_jogo: versaoJogo, aparelho: meta.aparelho,
        aceite_privacidade: meta.aceite ? new Date(meta.aceite).toISOString() : null };
    }
    // sobe o save: versao null → primeira vez (insere); senão só se a nuvem ainda estiver nessa versão
    async function enviar(s, versao, extra) {
      if (ocupado) { pendente = true; pediuDeNovo = true; return { ok: false, motivo: 'ocupado' }; }
      if (!user) return { ok: false, motivo: 'saiu' };
      const codigo = E.exportBackup(s);
      if (codigo.length > MAX_SAVE) { erro = 'grande'; return { ok: false, motivo: 'grande' }; }
      const m = marca(s), linha = Object.assign(campos(s, codigo), extra || {});
      ocupado = true; pediuDeNovo = false;
      try {
        let r;
        if (!versao) {
          try { r = await comTempo(repo.inserir(Object.assign({ user_id: user.id }, linha))); } catch (e) {
            if (e && e.duplicado) return { ok: false, motivo: 'conflito' };
            throw e;
          }
        } else {
          r = await comTempo(repo.atualizar(user.id, linha, versao));
          if (!r) return { ok: false, motivo: 'conflito' };
        }
        meta.versaoVista = r.atualizado_em; meta.marca = m; meta.ultimoEnvio = agora(); meta.usuario = user.id;
        gravarMeta(meta);
        pendente = pediuDeNovo; erro = null; // pediram outra subida no meio: continua pendente
        return { ok: true };
      } catch (e) {
        const motivo = motivoDe(e);
        pendente = true; erro = motivo;
        return { ok: false, motivo };
      } finally { ocupado = false; }
    }
    const subir = (s) => enviar(s, meta.versaoVista || null);
    async function manterLocal(s, nuvem) {
      const r = await enviar(s, nuvem.atualizado_em, { reserva: nuvem.save });
      if (r.ok) armazenamento.setItem(RESERVA, nuvem.save); // dá para recuperar pela tela, como o outro lado
      return r;
    }

    async function verificar(s) {
      if (!user) return { acao: 'saiu' };
      if (ocupado) return { acao: 'nada' }; // subindo agora: compara depois
      const vistaAntes = meta.versaoVista, marcaAntes = meta.marca;
      let nuvem;
      try { nuvem = await comTempo(repo.ler(user.id)); } catch (e) {
        const m = motivoDe(e);
        return { acao: m === 'saiu' ? 'saiu' : 'offline' };
      }
      // uma subida terminou (ou começou) durante a leitura: o que foi lido pode ser velho
      if (ocupado || meta.versaoVista !== vistaAntes || meta.marca !== marcaAntes) return { acao: 'nada' };
      // a linha sumiu (conta apagada em outro aparelho ou no painel): a próxima subida cria de novo
      if (!nuvem && meta.versaoVista) { meta.versaoVista = null; gravarMeta(meta); }
      // a última gravação foi deste mesmo aparelho, mas a resposta se perdeu (jogo fechado no meio): o daqui é a continuação dela
      if (nuvem && meta.versaoVista && nuvem.aparelho && nuvem.aparelho === meta.aparelho && nuvem.atualizado_em !== meta.versaoVista) {
        meta.versaoVista = nuvem.atualizado_em; gravarMeta(meta);
      }
      return { acao: decidir({ local: s, meta, nuvem, cfg }), nuvem };
    }
    // troca pelo save da nuvem (lança se não abrir; aí nada muda)
    // guardarReserva só na escolha do jogador: o automático não apaga a reserva de uma escolha anterior
    function trazer(nuvem, sAtual, opcoes) {
      const novo = E.importBackup(nuvem.save, agora());
      if (opcoes && opcoes.guardarReserva) armazenamento.setItem(RESERVA, E.exportBackup(sAtual));
      meta.versaoVista = nuvem.atualizado_em; meta.marca = marca(novo); gravarMeta(meta);
      pendente = false;
      return novo;
    }
    function reserva() { return armazenamento.getItem(RESERVA); }
    function limparReserva() { armazenamento.removeItem(RESERVA); }
    function guardarReserva(codigo) { armazenamento.setItem(RESERVA, codigo); }

    async function sair() {
      try { await comTempo(auth.sair()); } catch (e) { /* sai do mesmo jeito */ }
      user = null; pendente = false; zerarMeta();
    }
    async function apagarConta() {
      try { await comTempo(auth.apagarConta()); } catch (e) { return { ok: false, erro: motivoDe(e) }; }
      await sair();
      return { ok: true };
    }

    return { iniciar, esquecerLocal, estado, enviarCodigo, confirmarCodigo, subir, manterLocal, verificar, trazer, reserva, limparReserva, guardarReserva,
      sair, apagarConta, marcaVista: () => meta.marca || null };
  }

  // ---------- Supabase de verdade ----------
  function ativa(C, g) {
    g = g || root;
    if (g && g.__nuvemTeste) return true; // testes do navegador com auth/repo falsos
    return !!(C && C.nuvem && C.nuvem.url && C.nuvem.chave && g && g.supabase);
  }
  const ehRede = (e) => !!e && (e instanceof TypeError || e.status === 0 || /fetch|network|load failed/i.test(e.message || ''));
  // resposta do supabase-js ({ data, error, status }) ou exceção → dado ou erro no formato do sincronizador
  function traduzir(e, status) {
    if (ehRede(e) || (status === 0 && e)) return { offline: true };
    if (status === 401 || (e && (e.status === 401 || /^PGRST30/.test(e.code || '') || /jwt/i.test(e.message || '')))) return { status: 401 };
    if (e && e.code === '23505') return { duplicado: true };
    if (e && (e.status === 429 || /rate limit/i.test(e.message || ''))) return { limite: true };
    return { outro: true, mensagem: e && e.message };
  }
  async function rodar(p) {
    let r;
    try { r = await p; } catch (e) { throw traduzir(e); }
    if (r && r.error) throw traduzir(r.error, r.status);
    return r ? r.data : null;
  }
  const COLUNAS = 'save,reserva,ramo,loja,dinheiro,atualizado_em,aparelho';
  function criarRepoSupabase(cliente) {
    return {
      ler: (id) => rodar(cliente.from('saves').select(COLUNAS).eq('user_id', id).maybeSingle()),
      inserir: (linha) => rodar(cliente.from('saves').insert(linha).select('atualizado_em').single()),
      async atualizar(id, campos, versao) {
        const d = await rodar(cliente.from('saves').update(campos).eq('user_id', id).eq('atualizado_em', versao).select('atualizado_em'));
        return d && d.length ? d[0] : null;
      },
    };
  }
  function criarAuthSupabase(cliente) {
    return {
      enviar: (email) => rodar(cliente.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })),
      confirmar: (email, token) => rodar(cliente.auth.verifyOtp({ email, token, type: 'email' })),
      async usuario() {
        const d = await rodar(cliente.auth.getSession());
        const u = d && d.session && d.session.user;
        return u ? { id: u.id, email: u.email } : null;
      },
      sair: () => cliente.auth.signOut({ scope: 'local' }),
      apagarConta: () => rodar(cliente.rpc('apagar_minha_conta')),
    };
  }
  function conectar(C, g) {
    g = g || root;
    if (g.__nuvemTeste) return g.__nuvemTeste;
    if (!ativa(C, g)) return null;
    const cliente = g.supabase.createClient(C.nuvem.url, C.nuvem.chave, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'portas-abertas-sessao', detectSessionInUrl: false },
    });
    return { auth: criarAuthSupabase(cliente), repo: criarRepoSupabase(cliente), rpc: criarRpcSupabase(cliente) };
  }

  // 🤝 Funções do banco (amigos): o erro do servidor vem como mensagem curta ("nome_ocupado"); vira { codigo }
  function codigoRpc(e) {
    const m = e && /^[a-z_]{3,30}$/.exec(String(e.message || '').trim());
    return m ? m[0] : null;
  }
  function criarRpcSupabase(cliente) {
    return async (nome, args) => {
      let r;
      try { r = await cliente.rpc(nome, args || {}); } catch (e) { throw traduzir(e); }
      if (r && r.error) {
        const codigo = codigoRpc(r.error);
        if (codigo) throw { codigo };
        throw traduzir(r.error, r.status);
      }
      return r ? r.data : null;
    };
  }

  const N = { marca, jogoNovo, resumo, mascararEmail, limparCodigo, decidir, criarSincronia,
    ativa, criarRepoSupabase, criarAuthSupabase, conectar, codigoRpc, criarRpcSupabase };
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
  else root.Nuvem = N;
})(typeof self !== 'undefined' ? self : this);
