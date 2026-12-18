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
    if (jogoNovo(local, cfg)) return 'trazer';
    const mudouAqui = meta.marca !== marca(local);
    if (meta.versaoVista && meta.versaoVista === nuvem.atualizado_em) return mudouAqui ? 'subir' : 'nada';
    if (meta.versaoVista && !mudouAqui) return 'trazer';
    return 'perguntar';
  }

  const N = { marca, jogoNovo, resumo, mascararEmail, limparCodigo, decidir };
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
  else root.Nuvem = N;
})(typeof self !== 'undefined' ? self : this);
