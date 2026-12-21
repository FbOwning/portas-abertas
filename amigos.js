// 🤝 Jogar com amigos (7.0): @nome, pedidos, lista, presente por dia e vitrine.
// Lógica separada da tela: recebe "rpc(nome, args)" (Supabase no jogo, falso nos testes).
// Desenho: docs/superpowers/specs/2026-12-21-amigos-design.md · Banco: docs/nuvem/amigos.sql
(function (root) {
  const FORMATO = /^[a-z0-9_]{3,15}$/;
  const MAX_VITRINE = 8192;

  function normalizarNome(txt) {
    const n = String(txt == null ? '' : txt).trim().replace(/^@/, '').toLowerCase();
    return FORMATO.test(n) ? n : null;
  }

  const TEXTOS = {
    nome_formato: 'Use de 3 a 15 letras sem acento, números ou _ (sem espaço).',
    nome_feio: 'Esse nome não pode. Escolha outro.',
    nome_ocupado: 'Esse @nome já é de outro jogador. Tente outro.',
    nome_cedo: 'Você só pode trocar o @nome 1 vez a cada 30 dias.',
    sem_nome: 'Escolha o seu @nome primeiro.',
    nao_achei: 'Não achei ninguém com esse @nome.',
    voce_mesmo: 'Esse é você! 😄',
    ja_amigos: 'Vocês já são amigos.',
    limite_amigos: 'Limite de 50 amigos atingido.',
    limite_pedidos: 'Você já tem 20 pedidos esperando resposta.',
    nao_amigo: 'Vocês não são amigos (talvez ele tenha desfeito).',
    ja_mandou: 'Você já mandou presente hoje para esse amigo.',
    offline: 'Sem conexão. Tente de novo daqui a pouco.',
  };
  function textoErro(motivo) { return TEXTOS[motivo] || 'Não deu certo agora. Tente de novo daqui a pouco.'; }

  function corta(t, n) { return typeof t === 'string' ? t.slice(0, n) : ''; }
  function vitrineDe(s, E, C, versao) {
    const v = {
      ramo: s.ramo || 'loja',
      nomeLoja: corta(s.nomeLoja, 40),
      loja: s.run || 1,
      wins: s.wins || 0,
      total: Math.round((s.stats && s.stats.totalEarned) || 0),
      titulo: corta(E.tituloAtual ? E.tituloAtual(s) : '', 40),
      visual: E.visualAtual ? E.visualAtual(s) : {},
      versao: corta(versao || '', 12),
    };
    if (JSON.stringify(v).length > MAX_VITRINE) v.visual = {};
    return v;
  }

  // A vitrine vem de outro jogador: cada escolha só vale se existir na lista do jogo (senão fica o padrão).
  // Assim nada de fora entra no desenho do dono nem na prévia da loja.
  function visualSeguro(v, C) {
    const out = {};
    v = v && typeof v === 'object' ? v : {};
    for (const lado of ['dono', 'loja']) {
      out[lado] = {};
      const escolha = v[lado] && typeof v[lado] === 'object' ? v[lado] : {};
      for (const [esp, d] of Object.entries(C.visual[lado])) {
        const x = escolha[esp];
        const ok = typeof x === 'string' && (d.cor ? C.visual.cores[d.cor].includes(x)
          : d.lista ? C.visual[d.lista].includes(x) : !!(d.itens && Object.prototype.hasOwnProperty.call(d.itens, x)));
        out[lado][esp] = ok ? x : d.padrao;
      }
    }
    return out;
  }

  function motivoDe(e) {
    if (e && e.codigo) return e.codigo;
    return 'offline'; // rede, sessão vencida ou erro estranho: para o jogador é "tente de novo"
  }

  function criar({ rpc }) {
    let st = { nome: null, nomeMudadoEm: null, amigos: [], recebidos: [], enviados: [], carregadoEm: 0 };
    async function chamar(nome, args) {
      try { return { ok: true, data: await rpc(nome, args) }; } catch (e) { return { ok: false, motivo: motivoDe(e) }; }
    }
    async function carregar() {
      const p = await chamar('meu_perfil');
      if (!p.ok) return { ok: false, motivo: p.motivo };
      st.nome = (p.data && p.data.nome) || null;
      st.nomeMudadoEm = (p.data && p.data.nome_mudado_em) || null;
      if (st.nome) {
        const a = await chamar('meus_amigos');
        if (!a.ok) return { ok: false, motivo: a.motivo };
        st.amigos = (a.data && a.data.amigos) || [];
        st.recebidos = (a.data && a.data.recebidos) || [];
        st.enviados = (a.data && a.data.enviados) || [];
      } else { st.amigos = []; st.recebidos = []; st.enviados = []; }
      st.carregadoEm = Date.now();
      return { ok: true };
    }
    async function comNome(txt, motivoInvalido, fn) {
      const n = normalizarNome(txt);
      if (!n) return { ok: false, motivo: motivoInvalido };
      return fn(n);
    }
    return {
      carregar,
      estado: () => st,
      definirNome: (txt) => comNome(txt, 'nome_formato', async (n) => {
        const r = await chamar('definir_nome', { p_nome: n });
        if (!r.ok) return r;
        st.nome = r.data || n;
        return { ok: true, nome: st.nome };
      }),
      pedir: (txt) => comNome(txt, 'nao_achei', async (n) => {
        const r = await chamar('pedir_amizade', { p_nome: n });
        if (!r.ok) return r;
        await carregar();
        return { ok: true, resultado: r.data };
      }),
      responder: (txt, sim) => comNome(txt, 'nao_achei', async (n) => {
        const r = await chamar('responder_pedido', { p_nome: n, p_aceitar: !!sim });
        if (!r.ok) return r;
        await carregar();
        return { ok: true };
      }),
      desfazer: (txt) => comNome(txt, 'nao_achei', async (n) => {
        const r = await chamar('desfazer_amizade', { p_nome: n });
        if (!r.ok) return r;
        await carregar();
        return { ok: true };
      }),
      presentear: (txt) => comNome(txt, 'nao_achei', async (n) => {
        const r = await chamar('enviar_presente', { p_nome: n });
        if (!r.ok && r.motivo !== 'ja_mandou') return r;
        const a = st.amigos.find((x) => x.nome === n);
        if (a) a.presente_hoje = true;
        return r.ok ? { ok: true } : r;
      }),
      async resgatar() {
        const r = await chamar('resgatar_presentes');
        if (!r.ok) return r;
        return { ok: true, de: Array.isArray(r.data) ? r.data : [] };
      },
      async subirVitrine(s, E, C, versao) {
        if (!st.nome) return { ok: false, motivo: 'sem_nome' };
        const r = await chamar('atualizar_vitrine', { p: vitrineDe(s, E, C, versao) });
        return r.ok ? { ok: true } : r;
      },
    };
  }

  const A = { normalizarNome, textoErro, vitrineDe, visualSeguro, criar, TEXTOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.Amigos = A;
})(typeof self !== 'undefined' ? self : this);
