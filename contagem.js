// Contagem anônima (7.7): o aparelho guarda o dia em que a pessoa chegou e avisa o servidor só do grupo
// ("alguém que chegou dia X pelo TikTok voltou no dia N"). Nenhum identificador sai daqui.
// Desenho: docs/superpowers/specs/2026-12-27-contagem-anonima-design.md
(function (root) {
  const CHAVE = 'portas-abertas-contagem', ORIGENS = ['tiktok', 'instagram', 'grupo', 'amigo'];
  const MAX_DIAS = 60, ESPERA_MS = 10 * 60000;

  // De onde veio: ?de=tiktok no link; sem link, o ícone da tela inicial (no iPhone ele tem memória separada do Safari)
  function origemDe(busca, pelaTelaInicial) {
    const de = (new URLSearchParams(busca || '').get('de') || '').toLowerCase();
    return ORIGENS.includes(de) ? de : pelaTelaInicial ? 'icone' : 'direto';
  }
  function diaDe(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

  // enviar({ p_tipo, p_chegada, p_dia, p_origem }) → promessa (rejeita sem internet)
  function criarContagem({ armazenamento, agora, enviar, origem, tinhaSave }) {
    let ocupado = false, tentarEm = 0, est = null;
    const guardar = () => { try { armazenamento.setItem(CHAVE, JSON.stringify(est)); return true; } catch (e) { return false; } };
    try { est = JSON.parse(armazenamento.getItem(CHAVE)); } catch (e) { est = null; }
    if (!est || !/^\d{4}-\d\d-\d\d$/.test(est.chegada)) est = { chegada: diaDe(agora()), origem: tinhaSave ? 'antigo' : origem, ultimo: '', marcos: {} };
    est.marcos = est.marcos || {};
    const guarda = guardar(); // sem memória no aparelho não dá para saber quem já foi contado

    // Chamado pelo relógio do jogo: manda no máximo uma coisa por vez
    async function passar({ ligada, avisado, tutorial, vendas }) {
      if (!guarda || !ligada || !avisado || ocupado || agora() < tentarEm) return;
      const hoje = diaDe(agora()), n = diasEntre(est.chegada, hoje);
      if (n < 0 || n > MAX_DIAS) return;
      const novo = est.origem !== 'antigo';
      const tipo = est.ultimo !== hoje ? 'visita'
        : novo && tutorial && !est.marcos.tutorial ? 'tutorial'
        : novo && vendas >= 1 && !est.marcos.venda1 ? 'venda1'
        : novo && vendas >= 3 && !est.marcos.venda3 ? 'venda3' : null;
      if (!tipo) return;
      ocupado = true;
      try {
        await enviar({ p_tipo: tipo, p_chegada: est.chegada, p_dia: n, p_origem: est.origem });
        if (tipo === 'visita') est.ultimo = hoje; else est.marcos[tipo] = 1;
        guardar();
      } catch (e) { tentarEm = agora() + ESPERA_MS; }
      ocupado = false;
    }
    return { passar };
  }

  // Envio de verdade: só a chave pública, nunca a sessão de quem tem conta, sem cookies e sem endereço da página
  function enviarPara(cfg, buscar) {
    return async (dados) => {
      const r = await buscar(cfg.url + '/rest/v1/rpc/contar', { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { apikey: cfg.chave, Authorization: 'Bearer ' + cfg.chave, 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
      if (!r.ok) throw new Error('contagem ' + r.status);
    };
  }
  // No computador de quem desenvolve e em robôs não conta (testes usam __contagemTeste)
  function ativa(cfg, g) {
    if (g.__contagemTeste) return true;
    return !!(cfg && cfg.url && cfg.chave) && g.location.protocol === 'https:' && !/^(localhost|127\.)/.test(g.location.hostname) && !g.navigator.webdriver;
  }

  const M = { criarContagem, origemDe, enviarPara, ativa };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.Contagem = M;
})(typeof self !== 'undefined' ? self : this);
