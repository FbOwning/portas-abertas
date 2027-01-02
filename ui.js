// Tela do jogo. As regras ficam em engine.js; os números em config.js.
(function () {
  const C = window.CONFIG;
  const E = window.createEngine(C);
  const SAVE_KEY = 'portas-abertas-save-v1';
  const $ = (id) => document.getElementById(id);

  // A resistência da conta pendurada só aparece para quem já chegou ao Bar
  const tiposVisiveis = () => E.TIPOS.filter((t) => !C.problemas.tipos[t].ramo || s.ramo === C.problemas.tipos[t].ramo || (s.punishments[t] || 0) > 0);
  const ICONES = { boleto: '🧾', calote: '🙅', fiscal: '🕵️', fiado: '📒' };
  const ICONES_MELHORIA = { estoque: '📦', divulgacao: '📣', atendimento: '🤝', contador: '🧮', lojaOnline: '💻', megafone: '📢',
    vitrineDecorada: '🪟', fornoMaior: '🔥', ilhaMaior: '🧺', espelhoGrande: '🪞', ferramentasNovas: '🧰', cadeiraPremium: '💺', motoRapida: '🛵', balcaoOrganizado: '📋',
    freezerMaior: '🧊', secadorPotente: '💨', moedorProfissional: '⚙️', fliperamaTurbo: '🕹️',
    halteresNovos: '🏋️', estufa: '🌱', facaSushiman: '🔪', camaKing: '🛏️', telaoHD: '📺', chopeiraDupla: '🍺' };
  const ICONES_CONQ = { faturamento: '💰', bombeiro: '🧯', fenix: '🔥', negociador: '🤝', expansao: '🏬',
    tapeteVermelho: '👑', freguesia: '🧍', blackFriday: '⚡', cascaGrossa: '🛡️', voltaPorCima: '🔁', cofreCheio: '🏦', lojaCompleta: '🌟', sempreNoPrazo: '📦' };
  // Texto do jogador vai para a tela sempre escapado
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = (ms) => { const t = Math.ceil(ms / 1000); return t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : `${t}s`; };

  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const R$ = (v) => moeda.format(Math.abs(v) < 0.005 ? 0 : v);
  const R$int = (v) => moeda.format(Math.round(v)).replace(/,00$/, '');
  const plural = (n, um, varios) => (n === 1 ? um : varios || um + 's');
  const pct = (v) => Math.round(v * 100) + '%';
  const menosPct = (v) => (v > 0 ? '−' : '') + pct(v);

  function duracao(ms) {
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
    if (h > 0) return `${h}h${String(m % 60).padStart(2, '0')}`;
    return `${m} min`;
  }

  // ---------- Cena animada ----------
  const cena = new window.Cena($('cena'), {
    natal: () => E.temaNatal(new Date()),
    formatar: (v) => (v < 100 ? R$(v) : R$int(v)),
    gerarCliente: () => E.rollCustomer(s),
    aoPegar: (c) => E.takeForCustomer(s, c), // leva os itens dele (menos, se faltar)
    aoDevolver: () => E.shelfRestock(s, 1),
    aoComprar: (cliente) => {
      const ganho = E.receivePurchase(s, cliente);
      if (ganho > 0) {
        pulsarCaixa(ganho);
        Som.tocar(cliente.vip ? 'vip' : 'moeda');
        if (cliente.dourado) { aviso(`🌟 Cliente dourado do ${nomePet()}: +${R$(ganho)}!`, 'ouro'); salvar(); }
        else if (cliente.vip) { aviso(`👑 Cliente VIP comprou ${R$(ganho)}!`, 'ouro'); salvar(); }
        depoisDeAcaoLeve();
      }
      return ganho;
    },
  });
  cena.aoVip = () => Som.tocar('sino');
  cena.aoGato = () => { Som.tocar('pet-gato'); E.petCarinho(s); };
  cena.aoPet = (tipo) => { Som.tocar(C.pets.tipos[tipo] && C.pets.tipos[tipo].especial ? 'pop' : 'pet-' + tipo); E.petCarinho(s); };
  cena.aoVipDuplo = () => E.registrarVipDuplo(s);
  cena.aoCliente = () => Som.tocar('porta');
  // Faísca (pet do alfa): tocar quando brilha traz um cliente dourado
  cena.aoFaisca = () => {
    if (!E.tapFaisca(s).ok) return;
    Som.tocar('sino');
    cena.faisca(false);
    cena.novoCliente();
    aviso(`🐉 ${nomePet()} chamou um cliente dourado!`, 'ouro');
    salvar();
  };
  // Cafezinho para quem está cansado (toque na cena ou botão da aba Equipe)
  function servirCafe(k) {
    if (E.darCafe(s, k)) {
      cena.cafezinho(k); Som.tocar('melhoria');
      aviso(`☕ ${C.funcionarios[k].nome}: energia em ${Math.round(E.staffInfo(s, k).energia * 100)}%!`, 'ouro');
      salvar();
      return;
    }
    const f = E.staffInfo(s, k);
    Som.tocar('erro');
    if (f && f.cafeEmMs > 0) aviso(`☕ Próximo café em ${mmss(f.cafeEmMs)}.`);
  }
  $('cena').addEventListener('click', (ev) => {
    // Tocar na peça do ramo (quando ela pede)
    if (ev.target.closest('.peca') && tocarPeca()) return;
    const cansado = !s.crisis && !s.bankrupt && cena.cansadoEm(ev.clientX, ev.clientY);
    if (cansado) { servirCafe(cansado); return; }
    // Tocar na prateleira repõe 1 item
    if (ev.target.closest('.prateleira') && !s.crisis && !s.bankrupt) {
      const ok = E.shelfRestock(s, 1) > 0;
      cena.evento('repor', { ok });
      Som.tocar(ok ? 'prateleira' : 'erro');
      return;
    }
    cena.evento('toque'); Som.tocar('pop');
  });

  // Peça do ramo para a cena: qual é, se pede toque e se o poder está ligado
  function infoPeca() {
    const p = E.pieceOf(s), st = p && E.pieceState(s);
    if (!p) return null;
    return { id: p.id, frase: p.frasePedido, pedindo: st.pedindo && !s.crisis && !s.bankrupt, poderAtivo: st.poder.status === 'ativo' };
  }
  // Texto do evento: a Chuva muda conforme o ramo (na Cafeteria ela traz clientes)
  function descricaoEvento(tipo) {
    const ev = C.eventos.tipos[tipo];
    if (tipo !== 'chuva') return ev.descricao;
    const ef = E.eventEffect(s, 'clientes');
    return ef > 1 ? `Café quente: +${Math.round((ef - 1) * 100)}% de clientes` : ef === 0.5 ? ev.descricao : `${Math.round((1 - ef) * 100)}% menos clientes`;
  }
  // Tocar na peça: o motor decide se valia (janela aberta) e dá o bônus
  function tocarPeca() {
    const r = E.tapPiece(s);
    if (!r.ok) return false;
    Som.tocar('peca-' + E.pieceOf(s).id);
    for (let i = 0; i < r.clientesNovos; i++) setTimeout(() => cena.novoCliente(), i * 450); // um atrás do outro, sem sobrepor
    const p = E.pieceOf(s), b = p.toque.bonus, n = E.pieceState(s).bonusRestam;
    cena.evento(r.venda > 0 ? 'entrega' : 'toque', { valor: r.venda });
    const quem = n > 1 ? `os próximos ${n} clientes` : 'o próximo cliente';
    aviso(r.clientesNovos ? (r.clientesNovos > 1 ? `${p.icone} ${p.nome}: entraram ${r.clientesNovos} clientes!` : `${p.icone} Entrou um cliente pela vitrine!`)
      : r.venda > 0 ? `${p.icone} Entrega feita! +${R$(r.venda)}`
      : b.vip ? `${p.icone} ${p.nome}: ${quem} ${n > 1 ? 'viram' : 'vira'} VIP!`
      : `${p.icone} ${p.nome}: ${quem} ${b.itens > 1 ? (n > 1 ? 'levam' : 'leva') + ' a mais' : (n > 1 ? 'gastam' : 'gasta') + ' mais'}!`, 'ouro');
    salvar();
    return true;
  }

  // ---------- Carregar / salvar ----------
  const ESTRAGADO_KEY = 'portas-abertas-save-estragado';
  let s, tinhaSave = false, saveEstragado = false, raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    tinhaSave = !!raw;
    s = raw ? E.deserialize(raw, Date.now()) : E.newGame(Date.now());
  } catch (e) {
    s = E.newGame(Date.now());
    if (raw) { // não abriu: guarda o texto original antes que o jogo novo salve por cima
      saveEstragado = true;
      try { localStorage.setItem(ESTRAGADO_KEY, raw); } catch (e2) { /* sem espaço */ }
    }
  }
  Som.ligar(s.settings.som);
  function nomePet() {
    const t = C.pets.tipos[s.settings.pet];
    return s.settings.petNome || (t ? t.nome : '');
  }
  function aplicarPet() { cena.definirPet(s.settings.pet, nomePet()); }
  // Aparência: classes no <body> (modo escuro, letra maior, menos animação)
  function aplicarAparencia() {
    document.body.classList.toggle('escuro', !!s.settings.escuro);
    document.body.classList.toggle('letra-maior', !!s.settings.letraMaior);
    document.body.classList.toggle('menos-animacao', !!s.settings.menosAnimacao);
    cena.reduzido = !!s.settings.menosAnimacao;
  }
  aplicarPet();
  aplicarVisual();
  aplicarAparencia();
  let semEspaco = false; // avisa uma vez só até voltar a salvar
  function salvar() {
    try { localStorage.setItem(SAVE_KEY, E.serialize(s)); semEspaco = false; } catch (e) {
      if (!semEspaco) aviso('⚠️ O aparelho não deixou salvar o jogo. Libere espaço e guarde um backup em Ajustes.');
      semEspaco = true;
    }
  }

  // ---------- Save na nuvem (desenho: docs/superpowers/specs/2026-12-18-save-na-nuvem-design.md) ----------
  // Nada aqui trava o jogo: tudo é assíncrono e, sem internet, fica pendente para a próxima chance.
  const VERSAO_JOGO = typeof NOTAS !== 'undefined' && NOTAS[0] ? NOTAS[0].versao : '';
  const nuvemCon = typeof Nuvem !== 'undefined' && Nuvem.ativa(C) ? Nuvem.conectar(C) : null;
  const nuvem = nuvemCon && Nuvem.criarSincronia({ auth: nuvemCon.auth, repo: nuvemCon.repo, E, C, armazenamento: localStorage,
    agora: () => Date.now(), versaoJogo: VERSAO_JOGO });
  // 🤝 Amigos (7.0): só com a nuvem (precisa de conta); desenho em docs/superpowers/specs/2026-12-21-amigos-design.md
  const amigos = nuvem && nuvemCon.rpc && typeof Amigos !== 'undefined' ? Amigos.criar({ rpc: nuvemCon.rpc }) : null;
  let nuvemTela = { passo: 'email', email: '', aceite: false, codigo: '', enviadoEm: 0, msg: '' };
  let nuvemConflito = null;
  let ultimoResumo = null, resumoGuardado = null; // "Bem-vindo de volta" que a pergunta da nuvem cobriu: volta depois da escolha
  // sozinho = ninguém tocou em nada (relógio, subida automática): não troca a tela de quem está digitando
  const digitando = () => !!document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && $('ajustes').contains(document.activeElement);
  const redesenharNuvem = (sozinho) => { if (sozinho && digitando()) return; if (abaAtual === 'ajustes' && !janelaAtual) abrirMenu(); };

  function quandoTxt(t) {
    if (!t) return '';
    const min = Math.floor((Date.now() - t) / 60000);
    if (min < 1) return 'agora há pouco';
    if (min < 60) return `há ${min} min`;
    return 'em ' + new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function cartaoNuvem() {
    if (!nuvem) return '';
    const st = nuvem.estado(), t = nuvemTela;
    let corpo;
    if (st.logado) {
      const status = st.pendente
        ? (st.erro === 'offline' || !navigator.onLine ? '⏳ Vai salvar quando a internet voltar' : '⏳ Salvando…')
        : st.ultimoEnvio ? `✅ Salvo na nuvem ${quandoTxt(st.ultimoEnvio)}` : '✅ Conectado';
      corpo = `<p class="nuvem-status"><b>${status}</b><br><span class="dica">${esc(Nuvem.mascararEmail(st.email))}</span></p>
        ${cartaoNome('nvNome')}
        <div class="linha-btn"><button class="btn" data-acao="nuvem-salvar">Salvar agora</button>
        <button class="btn claro" data-acao="nuvem-sair">Sair</button></div>
        <button class="btn claro vermelho-txt" data-acao="nuvem-apagar">Apagar minha conta</button>
        <p class="dica" style="margin:6px 0 0"><a href="privacidade.html">🔒 Política de privacidade</a></p>`;
    } else if (t.passo === 'codigo') {
      const falta = Math.max(0, 60 - Math.floor((Date.now() - t.enviadoEm) / 1000));
      corpo = `<p>Digite o código que chegou em <b>${esc(t.email)}</b>:</p>
        <input class="campo codigo" id="nvCodigo" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="123456" value="${esc(t.codigo)}">
        <button class="btn grande" data-acao="nuvem-confirmar">Entrar</button>
        <p class="dica">Não chegou? Veja o spam. ·
          <button class="link" data-acao="nuvem-reenviar" ${falta ? 'disabled' : ''}>${falta ? `Reenviar em ${falta}s` : 'Reenviar'}</button> ·
          <button class="link" data-acao="nuvem-trocar-email">Trocar e-mail</button></p>`;
      if (falta) setTimeout(() => { if (nuvemTela === t && t.passo === 'codigo') redesenharNuvem(true); }, falta * 1000 + 50);
    } else {
      corpo = `<p class="dica" style="margin:0 0 8px">Entre com seu e-mail e o jogo salva sozinho na nuvem. Se o celular apagar o jogo
          ou você trocar de aparelho, é só entrar de novo que o progresso volta.</p>
        <input class="campo" id="nvEmail" type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com" value="${esc(t.email)}">
        <label class="aceite"><input type="checkbox" id="nvAceite" ${t.aceite ? 'checked' : ''}> Li e aceito a
          <a href="privacidade.html">política de privacidade</a></label>
        <button class="btn grande" data-acao="nuvem-enviar" id="nvEnviar">Enviar código</button>`;
    }
    return `<h3 style="font-size:18px">☁️ Salvar na nuvem</h3>${corpo}${t.msg ? `<p class="nuvem-msg">${esc(t.msg)}</p>` : ''}<hr>`;
  }
  // depois de desenhar Ajustes: guarda o que foi digitado e liga/desliga o "Enviar código"
  function ligarCartaoNuvem() {
    const em = $('nvEmail'), ac = $('nvAceite'), bt = $('nvEnviar'), cod = $('nvCodigo');
    const conferir = () => { if (bt) bt.disabled = !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nuvemTela.email.trim()) && nuvemTela.aceite); };
    if (em) em.addEventListener('input', () => { nuvemTela.email = em.value; conferir(); });
    if (ac) ac.addEventListener('change', () => { nuvemTela.aceite = ac.checked; conferir(); });
    if (cod) cod.addEventListener('input', () => { nuvemTela.codigo = cod.value; });
    conferir();
    ligarCampoNome('nvNome');
  }
  const MSG_ERRO = {
    email: 'Confira o e-mail.', limite: 'Muitos pedidos agora. Espere uns minutos e tente de novo.',
    offline: 'Sem internet agora. Tente de novo quando a conexão voltar.', codigo: 'Código errado ou vencido. Confira ou peça outro.',
    outro: 'Não deu certo. Tente de novo.',
  };
  async function nuvemEnviar() {
    nuvemTela.msg = 'Enviando…'; redesenharNuvem();
    const r = await nuvem.enviarCodigo(nuvemTela.email);
    if (r.ok) nuvemTela = { passo: 'codigo', email: nuvemTela.email.trim(), aceite: true, codigo: '', enviadoEm: Date.now(), msg: '' };
    else nuvemTela.msg = MSG_ERRO[r.erro] || MSG_ERRO.outro;
    redesenharNuvem();
  }
  async function nuvemConfirmar() {
    nuvemTela.msg = 'Conferindo…'; redesenharNuvem();
    const r = await nuvem.confirmarCodigo(nuvemTela.email, nuvemTela.codigo);
    if (!r.ok) { nuvemTela.msg = MSG_ERRO[r.erro] || MSG_ERRO.outro; redesenharNuvem(); return; }
    nuvemTela = { passo: 'email', email: '', aceite: false, codigo: '', enviadoEm: 0, msg: '' };
    aviso('☁️ Conectado!');
    redesenharNuvem();
    await verificarNuvem();
    atualizarAmigos();
  }
  // compara aparelho × nuvem e faz o que a regra mandar
  let nuvemVerificando = 0;
  async function verificarNuvem(depoisDeConflito) {
    if (!nuvem || !nuvem.estado().logado) return;
    nuvemVerificando++;
    try { await verificarNuvemAgora(depoisDeConflito); } finally { nuvemVerificando--; }
  }
  async function verificarNuvemAgora(depoisDeConflito) {
    const r = await nuvem.verificar(s);
    if (r.acao === 'subir') await subirNuvem(depoisDeConflito); // no máximo uma volta subir → conflito → verificar
    else if (r.acao === 'trazer') trazerNuvem(r.nuvem, true);
    else if (r.acao === 'perguntar') mostrarEscolhaNuvem(r.nuvem);
    redesenharNuvem();
  }
  function trazerNuvem(linha, avisar, escolha) {
    try {
      s = nuvem.trazer(linha, s, { guardarReserva: !!escolha });
    } catch (e) {
      aviso('O save da nuvem não abriu. O deste aparelho continua.');
      return false;
    }
    if (janelaAtual === 'resumo' || janelaAtual === 'estragado') limparJanela(); // era do save que saiu
    resumoGuardado = null;
    aplicarPet(); aplicarVisual(); aplicarAparencia(); Som.ligar(s.settings.som);
    salvar();
    if (avisar) aviso('☁️ Progresso trazido da nuvem');
    iniciarSessao();
    return true;
  }
  async function subirNuvem(jaVerificou) {
    if (!nuvem || !nuvem.estado().logado) return null;
    salvar();
    const r = await nuvem.subir(s);
    if (!r.ok && r.motivo === 'conflito' && !jaVerificou) await verificarNuvem(true);
    if (r.ok) subirVitrine();
    redesenharNuvem(true);
    return r;
  }
  function mostrarEscolhaNuvem(linha) {
    let daNuvem = null;
    try { daNuvem = E.importBackup(linha.save, Date.now()); } catch (e) { /* estragado: só dá para ficar com o daqui */ }
    nuvemConflito = linha;
    if (janelaAtual === 'resumo') resumoGuardado = ultimoResumo;
    const lado = (sv, quando, k) => {
      const r = sv ? Nuvem.resumo(sv, C) : null;
      return `<div class="lado-nuvem"><b>${k === 'aqui' ? '📱 Aqui neste aparelho' : '☁️ Na nuvem'}</b>
        ${r ? `<span>${r.icone} ${esc(r.ramo)} · loja nº ${r.loja}</span><span>${R$int(r.dinheiro)}</span><span class="dica">${quando}</span>`
          : '<span class="dica">Não deu para abrir este save.</span>'}
        <button class="btn ${k === 'aqui' ? '' : 'claro'}" data-acao="nuvem-escolher" data-lado="${k}" ${r ? '' : 'disabled'}>Ficar com este</button></div>`;
    };
    const quandoNuvem = linha.atualizado_em ? new Date(linha.atualizado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    abrir('nuvem-escolha', `<h3>☁️ Dois saves diferentes</h3>
      <p>Este aparelho e a nuvem têm jogos diferentes. Qual fica? O outro vira uma reserva, que dá para recuperar em ⚙️ Ajustes → 💾 Backup.</p>
      <div class="escolha-nuvem">${lado(s, 'agora', 'aqui')}${lado(daNuvem, quandoNuvem, 'nuvem')}</div>`);
  }
  async function nuvemEscolher(lado) {
    const linha = nuvemConflito; if (!linha) return;
    nuvemConflito = null;
    limparJanela(); // sem verificarEstado: ele abriria janelas do save que pode sair
    const resumo = resumoGuardado; resumoGuardado = null;
    if (lado === 'nuvem') { // o tempo fora do save da nuvem é calculado ao trazer, com o resumo dele
      if (!trazerNuvem(linha, true, true) && resumo) mostrarResumo(resumo);
      salvar(); atualizarAmigos();
    } else {
      if (resumo) mostrarResumo(resumo);
      const r = await nuvem.manterLocal(s, linha);
      atualizarAmigos();
      if (r.ok) aviso('☁️ Ficou o deste aparelho. O da nuvem virou reserva.');
      else if (r.motivo === 'conflito') await verificarNuvem();
      else aviso('Sem internet agora: a escolha vale quando a conexão voltar.');
    }
    redesenharNuvem();
  }
  function usarReservaNuvem() {
    const r = nuvem && nuvem.reserva();
    if (!r || !confirm('Trocar o jogo de agora pelo save que ficou de fora? O de agora vira a reserva.')) return;
    const atual = E.exportBackup(s);
    try { E.importBackup(r, Date.now()); } catch (e) { aviso('A reserva não abriu.'); return; }
    importar(r);
    nuvem.guardarReserva(atual);
    subirNuvem();
  }
  // ganchos: a cada intervalo (se mudou), ao esconder/fechar, ao voltar a internet
  if (nuvem) {
    // amigos só depois de comparar com a nuvem: senão o presente resgatado entra num save que a nuvem substitui
    if (saveEstragado) nuvem.esquecerLocal();
    nuvem.iniciar().then(async () => { redesenharNuvem(); await verificarNuvem(); atualizarAmigos(); });
    setInterval(() => {
      const st = nuvem.estado();
      if (st.logado && (st.pendente || Nuvem.marca(s) !== nuvem.marcaVista())) subirNuvem();
    }, (C.nuvem.intervaloMin || 2) * 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) subirNuvem(); });
    window.addEventListener('pagehide', () => { subirNuvem(); });
    window.addEventListener('online', () => { if (nuvem.estado().pendente) subirNuvem(); });
  }

  // ---------- 🤝 Amigos ----------
  // Nada aqui trava o jogo: sem internet a seção mostra o último estado e "sem conexão".
  let amTela = { msg: '', ranking: 'lojas', trocandoNome: false, nomeDigitado: '', carregando: false, erro: null };
  let ultimaVitrine = '';
  const amLogado = () => !!(amigos && nuvem && nuvem.estado().logado);
  const amPendentes = () => (amLogado() && amigos.estado().nome ? amigos.estado().recebidos.length : 0);
  function redesenharAmigos() {
    if (abaAtual === 'progresso') desenharAmigos();
    if (abaAtual === 'ajustes' && !janelaAtual && !digitando()) redesenharNuvem();
    desenharAvisosAbas();
  }
  async function atualizarAmigos() {
    if (!amLogado() || amTela.carregando) return;
    amTela.carregando = true;
    const r = await amigos.carregar();
    amTela.carregando = false;
    amTela.erro = r.ok ? null : r.motivo;
    if (r.ok && amigos.estado().nome) { await resgatarPresentes(); subirVitrine(); }
    redesenharAmigos();
  }
  async function resgatarPresentes() {
    if (nuvemVerificando || nuvemConflito) return; // o save pode ser trocado agora: resgata na próxima atualização
    const r = await amigos.resgatar();
    if (!r.ok || !r.de.length) return;
    const g = E.receberPresentesAmigos(s, r.de.length, hoje());
    salvar();
    const quem = r.de.slice(0, 3).map((n) => '@' + n).join(', ') + (r.de.length > 3 ? ` e mais ${r.de.length - 3}` : '');
    if (g.contados) { Som.tocar('caixa'); aviso(`🎁 ${quem} ${r.de.length > 1 ? 'te mandaram presente' : 'te mandou um presente'}: +${R$int(g.valor)}`, 'ouro'); }
    else aviso(`🤗 ${quem} ${r.de.length > 1 ? 'te mandaram' : 'te mandou'} um abraço (os presentes de hoje já chegaram ao limite)`);
  }
  async function subirVitrine() {
    if (!amLogado() || !amigos.estado().nome) return;
    const v = JSON.stringify(Amigos.vitrineDe(s, E, C, VERSAO_JOGO));
    if (v === ultimaVitrine) return;
    const r = await amigos.subirVitrine(s, E, C, VERSAO_JOGO);
    if (r.ok) ultimaVitrine = v;
  }
  function nomeLiberaEm() {
    const t = Date.parse(amigos.estado().nomeMudadoEm || '');
    return t ? t + 30 * 864e5 : 0;
  }
  // @nome: no cartão da nuvem (campo "nvNome") e na seção de amigos sem nome ("amNome")
  function cartaoNome(campo) {
    if (!amigos || !amLogado()) return '';
    const st = amigos.estado();
    if (!st.carregadoEm && !st.nome) return '';
    if (st.nome && !(amTela.trocandoNome && campo === 'nvNome')) {
      const libera = nomeLiberaEm();
      const troca = libera > Date.now()
        ? `<span class="dica">troca de novo em ${new Date(libera).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>`
        : `<button class="link" data-acao="amigos-trocar-nome">Trocar</button>`;
      return `<p class="am-eu">🤝 Seu nome de jogador: <b>@${esc(st.nome)}</b> ${troca}</p>`;
    }
    return `<div class="am-nome"><label for="${campo}"><b>${campo === 'nvNome' ? '🤝 ' : ''}${st.nome ? 'Novo @nome' : 'Escolha seu @nome de jogador'}</b></label>
      <div class="am-linha"><span class="am-arroba">@</span><input class="campo" id="${campo}" maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="seu_nome" value="${esc(amTela.nomeDigitado)}">
      <button class="btn" data-acao="amigos-nome" data-campo="${campo}" id="${campo}Bt">Salvar</button></div>
      <p class="dica am-dica" id="${campo}Dica">3 a 15 letras sem acento, números ou _ · é como seus amigos te acham · a 1ª troca é livre, depois 1 vez por mês</p></div>`;
  }
  function ligarCampoNome(campo) {
    const c = $(campo); if (!c) return;
    const conferir = () => {
      amTela.nomeDigitado = c.value;
      const ok = !!Amigos.normalizarNome(c.value), bt = $(campo + 'Bt'), d = $(campo + 'Dica');
      if (bt) bt.disabled = !ok;
      if (d) d.classList.toggle('vermelho-txt', !!c.value.trim() && !ok);
    };
    c.addEventListener('input', conferir);
    conferir();
  }
  const amRamo = (k) => (C.ramos[k] || C.ramos.loja);
  function htmlAmigos() {
    if (!amLogado()) return `<p class="dica" style="margin:0 0 8px">Entre na nuvem e escolha seu <b>@nome</b> para jogar com amigos: ver a loja deles,
      mandar um presente por dia e disputar o ranking.</p><button class="btn" data-acao="convite-nuvem-ir">☁️ Entrar na nuvem</button>`;
    const st = amigos.estado(), off = amTela.erro ? `<p class="dica">📡 Sem conexão agora. Mostrando o que deu para carregar.</p>` : '';
    if (!st.carregadoEm) return amTela.erro ? `${off}<button class="btn claro" data-acao="amigos-atualizar">Tentar de novo</button>` : '<p class="dica">Carregando…</p>';
    if (!st.nome) return cartaoNome('amNome') + (amTela.msg ? `<p class="am-msg${amTela.msgErro ? ' erro' : ''}">${esc(amTela.msg)}</p>` : '') + off;
    const rec = st.recebidos.map((n) => `<div class="am-pedido"><span>📨 <b>@${esc(n)}</b> quer ser seu amigo</span>
      <span class="am-bts"><button class="btn" data-acao="amigos-responder" data-nome="${esc(n)}" data-sim="1">Aceitar</button>
      <button class="btn claro" data-acao="amigos-responder" data-nome="${esc(n)}" data-sim="0">Recusar</button></span></div>`).join('');
    const env = st.enviados.length ? `<p class="dica am-esperando">⏳ Esperando resposta: ${st.enviados.map((n) => `@${esc(n)} <button class="link" data-acao="amigos-desfazer" data-nome="${esc(n)}" aria-label="Cancelar pedido para @${esc(n)}">✕</button>`).join(' · ')}</p>` : '';
    const lista = st.amigos.length ? `<div class="am-lista">${st.amigos.map((a) => {
      const v = a.vitrine || {}, r = amRamo(v.ramo), vendidas = Math.max(0, Number(v.wins) || 0);
      return `<div class="am-amigo"><button class="am-visitar" data-acao="amigos-visitar" data-nome="${esc(a.nome)}">
        <span class="am-ico">${r.icone}</span><span class="am-txt"><b>@${esc(a.nome)}</b><small>${v.titulo ? esc(String(v.titulo)) + ' · ' : ''}🏪 ${vendidas} ${vendidas === 1 ? 'loja vendida' : 'lojas vendidas'}</small></span></button>
        ${a.presente_hoje ? '<span class="am-dado" title="Presente de hoje já mandado">✓🎁</span>' : `<button class="btn ouro am-presente" data-acao="amigos-presente" data-nome="${esc(a.nome)}" aria-label="Mandar presente para @${esc(a.nome)}">🎁</button>`}</div>`;
    }).join('')}</div>` : '<p class="dica">Ainda sem amigos. Mande seu @nome no grupo e adicione o de quem você conhece!</p>';
    const meu = { nome: st.nome, eu: true, lojas: s.wins || 0, total: (s.stats && s.stats.totalEarned) || 0 };
    const todos = [meu, ...st.amigos.map((a) => ({ nome: a.nome, lojas: Math.max(0, Number(a.vitrine && a.vitrine.wins) || 0), total: Math.max(0, Number(a.vitrine && a.vitrine.total) || 0) }))];
    const k = amTela.ranking === 'total' ? 'total' : 'lojas';
    todos.sort((a, b) => b[k] - a[k] || (a.eu ? -1 : b.eu ? 1 : a.nome.localeCompare(b.nome)));
    const MED = ['🥇', '🥈', '🥉'];
    const ranking = st.amigos.length ? `<h3 class="am-sub">🏆 Ranking</h3>
      <div class="abas-missoes am-seg"><button class="${k === 'lojas' ? 'ativa' : ''}" data-acao="amigos-ranking" data-r="lojas">🏪 Lojas vendidas</button><button class="${k === 'total' ? 'ativa' : ''}" data-acao="amigos-ranking" data-r="total">💰 Faturamento</button></div>
      <ol class="am-ranking">${todos.map((p, i) => `<li class="${p.eu ? 'eu' : ''}"><span>${MED[i] || (i + 1) + 'º'} @${esc(p.nome)}${p.eu ? ' (você)' : ''}</span><b>${k === 'total' ? R$int(p.total) : p.lojas}</b></li>`).join('')}</ol>` : '';
    return `<p class="am-eu">Você é <b>@${esc(st.nome)}</b></p>${off}
      ${rec}
      <div class="am-linha"><span class="am-arroba">@</span><input class="campo" id="amAdd" maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="nome do amigo" aria-label="@nome do amigo">
      <button class="btn" data-acao="amigos-pedir">Adicionar</button></div>
      ${amTela.msg ? `<p class="am-msg${amTela.msgErro ? ' erro' : ''}">${esc(amTela.msg)}</p>` : ''}${env}${lista}${ranking}`;
  }
  function desenharAmigos() {
    const sec = $('secAmigos'); if (!sec) return;
    sec.hidden = !amigos;
    if (!amigos) return;
    const st = amigos.estado();
    trocar('contAmigos', amLogado() && st.nome && st.amigos.length ? String(st.amigos.length) : '');
    trocar('amigos', htmlAmigos());
    ligarCampoNome('amNome');
  }
  function visitarAmigo(nome) {
    const a = amigos && amigos.estado().amigos.find((x) => x.nome === nome);
    if (!a) return;
    const v = a.vitrine || {}, r = amRamo(v.ramo), vis = Amigos.visualSeguro(v.visual, C);
    const n = (x) => Math.max(0, Number(x) || 0);
    abrir('amigo', `<h3>${r.icone} @${esc(a.nome)}</h3>
      ${v.titulo ? `<p class="am-titulo">🎖️ ${esc(String(v.titulo))}</p>` : ''}
      <div class="am-visita"><div class="previa-dono">${window.Cena.svgDono(vis.dono)}</div>${previaLoja(vis.loja, String(v.nomeLoja || r.nome))}</div>
      <div class="resumo">
        <div><span>Negócio agora</span><span>${r.icone} ${esc(r.nome)} · loja nº ${n(v.loja) || 1}</span></div>
        <div><span>Lojas vendidas</span><span>${n(v.wins)}</span></div>
        <div><span>Faturamento total</span><span>${R$int(n(v.total))}</span></div>
      </div>
      ${a.vitrine ? '' : '<p class="dica">Este amigo ainda não abriu o jogo depois da atualização, então a loja dele aparece no padrão.</p>'}
      ${a.presente_hoje ? '<button class="btn grande" disabled>✓ Presente de hoje já mandado</button>' : `<button class="btn ouro grande" data-acao="amigos-presente" data-nome="${esc(a.nome)}">🎁 Mandar presente</button>`}
      <button class="btn claro grande" data-acao="fechar">Fechar</button>
      <p style="text-align:center;margin:10px 0 0"><button class="link vermelho-txt" data-acao="amigos-desfazer" data-nome="${esc(a.nome)}" data-confirmar="1">Desfazer amizade</button></p>`);
  }
  async function acaoAmigos(acao, b) {
    if (!amigos) return;
    const nome = b.dataset.nome, falha = (r) => { amTela.msg = Amigos.textoErro(r.motivo); amTela.msgErro = true; redesenharAmigos(); };
    amTela.msgErro = false;
    switch (acao) {
      case 'amigos-atualizar': amTela.msg = ''; await atualizarAmigos(); break;
      case 'amigos-trocar-nome': amTela.trocandoNome = true; amTela.nomeDigitado = ''; redesenharNuvem(); break;
      case 'amigos-nome': {
        const c = $(b.dataset.campo), txt = c ? c.value : '';
        b.disabled = true;
        const r = await amigos.definirNome(txt);
        if (!r.ok) { const m = Amigos.textoErro(r.motivo); if (b.dataset.campo === 'nvNome') { nuvemTela.msg = m; redesenharNuvem(); } else falha(r); return; }
        amTela = { ...amTela, msg: '', trocandoNome: false, nomeDigitado: '' }; nuvemTela.msg = '';
        aviso(`🤝 Agora você é @${r.nome}!`);
        await atualizarAmigos();
        redesenharNuvem();
        break;
      }
      case 'amigos-pedir': {
        const c = $('amAdd'), txt = c ? c.value : '';
        if (!txt.trim()) return;
        const r = await amigos.pedir(txt);
        if (!r.ok) return falha(r);
        amTela.msg = r.resultado === 'aceita' ? `🤝 Vocês agora são amigos!` : `📨 Pedido mandado para @${Amigos.normalizarNome(txt)}.`;
        if (c) c.value = '';
        redesenharAmigos();
        break;
      }
      case 'amigos-responder': {
        const sim = b.dataset.sim === '1', r = await amigos.responder(nome, sim);
        if (!r.ok) return falha(r);
        amTela.msg = sim ? `🤝 Você e @${nome} agora são amigos!` : '';
        redesenharAmigos();
        break;
      }
      case 'amigos-desfazer': {
        if (b.dataset.confirmar && !confirm(`Desfazer a amizade com @${nome}? Vocês deixam de ver a loja um do outro.`)) return;
        const r = await amigos.desfazer(nome);
        if (!r.ok) { if (janelaAtual === 'amigo') aviso(Amigos.textoErro(r.motivo)); return falha(r); }
        if (janelaAtual === 'amigo') fechar();
        amTela.msg = '';
        redesenharAmigos();
        break;
      }
      case 'amigos-presente': {
        b.disabled = true;
        const r = await amigos.presentear(nome);
        if (janelaAtual === 'amigo') visitarAmigo(nome);
        if (r.ok) { Som.tocar('caixa'); aviso(`🎁 Presente mandado para @${nome}!`); amTela.msg = ''; }
        else if (r.motivo === 'ja_mandou') amTela.msg = '';
        else { aviso(Amigos.textoErro(r.motivo)); b.disabled = false; }
        redesenharAmigos();
        break;
      }
      case 'amigos-ranking': amTela.ranking = b.dataset.r; desenharAmigos(); break;
      case 'amigos-visitar': visitarAmigo(nome); break;
    }
  }
  if (amigos) {
    setInterval(() => { if (abaAtual === 'progresso' && !document.hidden) atualizarAmigos(); }, (C.amigos.atualizaMin || 2) * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizarAmigos(); });
  }

  // ---------- Avisos ----------
  function aviso(txt, classe) {
    const d = document.createElement('div');
    d.className = 'aviso' + (classe ? ' ' + classe : '');
    d.textContent = txt;
    $('avisos').appendChild(d);
    while ($('avisos').children.length > (janelaAtual ? 2 : 3)) $('avisos').firstChild.remove(); // não cobre o título da janela
    setTimeout(() => d.remove(), 3700);
  }

  // ---------- Janelas ----------
  const ACAO_PROBLEMA = { boleto: 'Negociar', calote: 'Cobrar', fiscal: 'Papéis', fiado: 'Caderninho' };
  let janelaAtual = null; // 'resumo' | 'minigame' | 'crise' | 'falencia' | 'novidades' | 'faq' | 'pet' …
  let janelaDesde = 0; // quando a janela de agora apareceu: o 2º toque de um toque duplo não vale nela
  const TOQUE_DUPLO_MS = 450;
  function abrir(tipo, html, opcoes) {
    const rolagem = janelaAtual === tipo && ['personalizar', 'pet', 'titulos'].includes(tipo) ? $('janela').scrollTop : 0; // escolheu um item: fica no lugar
    if (janelaAtual !== tipo) janelaDesde = performance.now();
    janelaAtual = tipo;
    const j = $('janela');
    j.className = 'janela' + (opcoes && opcoes.classe ? ' ' + opcoes.classe : '');
    j.innerHTML = html;
    $('modal').hidden = false;
    j.scrollTop = rolagem;
  }
  function limparJanela() {
    janelaAtual = null;
    $('modal').hidden = true;
    $('janela').innerHTML = '';
  }
  function fechar() {
    limparJanela();
    pararMinigame();
    if (resumoGuardado) { mostrarResumoGuardado(); return; }
    verificarEstado();
    if (!janelaAtual && conviteNuvemPronto()) mostrarConviteNuvem();
  }
  $('modal').addEventListener('click', (ev) => {
    if (ev.target === $('modal') && (janelaAtual === 'resumo' || janelaAtual === 'banco' || janelaAtual === 'talentos' || janelaAtual === 'pet' || janelaAtual === 'personalizar' || janelaAtual === 'titulos')) fechar();
  });
  // Sem zoom de pinça nem de toque duplo: o Safari do iPhone ignora o "user-scalable=no" e
  // entende toques rápidos com dois dedos (minigames) como gesto de zoom
  for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, (ev) => ev.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (ev) => { if (ev.touches.length > 1) ev.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', (ev) => { if (ev.touches.length > 1 && janelaAtual === 'minigame') ev.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && janelaAtual) { const f = document.querySelector('#janela [data-acao="fechar"]'); if (f) f.click(); return; } // no PC
    if (ev.key === 'Enter' && janelaAtual === 'nome') { ev.preventDefault(); salvarNome(); }
  });

  // ---------- Resumo do tempo fora ----------
  function mostrarResumo(r) {
    ultimoResumo = r;
    const saldo = r.sales - r.expenses - (r.divida || 0);
    const limitado = r.elapsedMs > r.simulatedMs && !s.crisis;
    abrir('resumo', `
      <h3>Bem-vindo de volta!</h3>
      <p>Você ficou fora por <b>${duracao(r.elapsedMs)}</b>.
      ${limitado ? `A loja rendeu só as primeiras ${Math.round(r.simulatedMs / 3600000 * 10) / 10}h.<br><small>Dica: a evolução Loja online aumenta esse limite.</small>` : ''}
      ${r.gerente ? `<br>👔 O gerente resolveu <b>${r.gerente.total}</b> problema${r.gerente.total > 1 ? 's' : ''}: ${r.gerente.negociados} negociado${r.gerente.negociados === 1 ? '' : 's'}, ${r.gerente.cheios} pago${r.gerente.cheios === 1 ? '' : 's'} cheio (<b class="neg">${R$int(r.gerente.gasto)}</b>).` : ''}
      ${(r.equipeSubiu || []).map((x) => `<br>⭐ ${C.funcionarios[x.k].nome} subiu para o <b>nível ${x.nivel}</b>.`).join('')}
      ${r.turno ? `<br>🌙 O Turno da noite deu <b>+${C.boosts.turno.horas}h</b> de loja aberta.` : ''}
      ${r.lojaOnline > 0 ? `<br>💻 A Loja online vendeu <b class="pos">${R$int(r.lojaOnline)}</b> enquanto você estava fora.` : ''}</p>
      <div class="resumo">
        <div><span>Vendas</span><span class="pos">+ ${R$(r.sales)}</span></div>
        <div><span>Despesas</span><span class="neg">− ${R$(r.expenses)}</span></div>
        ${r.divida > 0 ? `<div><span>🏦 Para a dívida</span><span class="neg">− ${R$(r.divida)}</span></div>` : ''}
        <div><span>Saldo</span><span class="${saldo >= 0 ? 'pos' : 'neg'}">${saldo >= 0 ? '+' : '−'} ${R$(Math.abs(saldo))}</span></div>
      </div>
      <p>${r.newProblems ? `${r.newProblems > 1 ? 'Chegaram' : 'Chegou'} <b>${r.newProblems}</b> ${plural(r.newProblems, 'problema')}.` : 'Nenhum problema novo.'}
      ${s.problems.length >= E.maxPending(s) ? ' As pendências estão no limite.' : ''}
      ${r.crisis ? ' <b class="neg">O caixa zerou e a loja entrou em crise.</b>' : ''}
      ${r.cobrador ? `<br>🕴️ O cobrador voltou e resolveu ${r.cobrador.length} ${plural(r.cobrador.length, 'calote')}: −${R$int(r.cobrador.reduce((a, c) => a + c.total, 0))}.` : ''}
      ${r.protestos ? `<br><b class="neg">📛 ${r.protestos} ${r.protestos > 1 ? 'boletos foram protestados' : 'boleto foi protestado'}.</b> O score caiu e o banco só empresta depois de pagar.` : ''}
      ${r.aVistaVenceu ? '<br><b class="neg">🏦 O prazo do empréstimo à vista acabou:</b> o score caiu e ele virou dívida parcelada com multa.' : ''}
      ${r.agiotaVisita ? `<br><b class="neg">🕶️ O agiota passou na loja</b> e levou ${r.agiotaVisita.evolucao ? `${niveisTxt(r.agiotaVisita.niveis)} de ${esc(C.melhorias[r.agiotaVisita.evolucao].nome)}` : 'o que achou'}. Pague para ele parar de vir.` : ''}
      ${r.rivalAbriu ? `<br><b class="neg">🥊 Abriu a ${esc(r.rivalAbriu)}</b> do outro lado da rua. Dispute na aba Loja!` : ''}
      ${r.rivalDesistiu ? `<br>🥊 A ${esc(r.rivalDesistiu)} não aguentou e fechou.` : ''}
      ${r.guardiao ? `<br>🐉 ${esc(nomePet())} espantou um problema (${C.problemas.tipos[r.guardiao].nome.toLowerCase()}) enquanto você estava fora!` : ''}</p>
      <button class="btn grande" data-acao="fechar">Bora resolver</button>`);
  }

  // O tempo fora acabou com outra janela aberta: o resumo espera ela fechar
  function mostrarResumoGuardado() {
    const r = resumoGuardado; resumoGuardado = null;
    mostrarResumo(r);
  }
  // O save deste aparelho não abriu (o texto original ficou guardado em ESTRAGADO_KEY)
  function mostrarEstragado() {
    abrir('estragado', `<h3>😥 O seu jogo salvo não abriu</h3>
      <p>O arquivo deste aparelho está estragado, então a loja começou do zero. <b>Guardamos uma cópia dele</b> em ⚙️ Ajustes → 💾 Backup.</p>
      <p>Se você tem conta na nuvem ou um código de backup, dá para voltar de onde parou.</p>
      <button class="btn grande" data-acao="estragado-ir">Recuperar em Ajustes</button>
      <button class="btn grande claro" data-acao="estragado-novo">Começar do zero</button>`);
  }
  // Pagar que zera o caixa: a loja entraria em crise sem o jogador esperar
  function mostrarPagarCrise(p, total) {
    abrir('pagar-crise', `<h3>⚠️ Isso deixa a loja em crise</h3>
      <p>${C.problemas.tipos[p.type].nome}: <b>${R$int(total)}</b>. No caixa: <b>${R$int(s.cash)}</b>.</p>
      <p class="dica" style="margin:0">Com o caixa zerado, a loja para de vender. Dá para negociar um desconto ou esperar vender mais.</p>
      <button class="btn grande laranja" data-acao="negociar" data-id="${p.id}">${ACAO_PROBLEMA[p.type]}</button>
      <button class="btn grande claro" data-acao="fechar">Esperar</button>
      <button class="btn grande claro vermelho-txt" data-acao="pagar-ok" data-id="${p.id}">Pagar mesmo assim</button>`);
  }
  let pagoEm = -1e9; // o cartão de baixo sobe para o dedo: o 2º toque pagaria outro problema
  function pagarProblema(id) {
    const p = s.problems.find((x) => x.id === id);
    const c = E.resolveProblem(s, id);
    if (c) {
      pagoEm = performance.now();
      aviso(`${C.problemas.tipos[p.type].nome}: −${R$int(c.total)}`);
      cena.evento('pagar', { tipo: p.type, valor: c.total });
      Som.tocar('perda');
    }
    depoisDeAcao();
  }

  // ---------- Crise e falência ----------
  let ultimoResultadoCrise = '';
  function mostrarCrise() {
    const restantes = E.crisisActionsLeft(s, hoje());
    const acoes = Object.entries(C.crise.acoes).map(([k, a]) => {
      const usado = s.crisis.used[k];
      const pv = E.crisisPreview(s, k, hoje());
      const faixa = !pv.disponivel ? `<span class="indisp">🚫 ${pv.motivo || 'Nenhuma evolução para vender'}</span>`
        : pv.min === pv.max ? `+${R$int(pv.min)}` : `+${R$int(pv.min)} a ${R$int(pv.max)}`;
      const chance = pv.chance < 1 ? ` · ${pct(pv.chance)} de chance` : '';
      const pode = !usado && pv.disponivel && restantes > 0;
      return `<div class="cartao acao-crise ${usado ? 'usada' : ''}">
        <div class="emoji">${a.icone || '•'}</div>
        <div class="info"><div class="titulo">${a.nome}</div><div class="sub">${a.descricao}</div>
          <div class="faixa-valor">${faixa}${chance}</div></div>
        <div class="acoes"><button class="btn ${pode ? 'vermelho' : 'claro'}" data-acao="crise" data-k="${k}" ${pode ? '' : 'disabled'}>${usado ? 'Usado' : 'Escolher'}</button></div>
      </div>`;
    }).join('');
    abrir('crise', `
      <h3>🚨 Crise!</h3>
      <p>O caixa está em <b class="neg">${R$(s.cash)}</b> e a loja parou de vender.
      Escolha com cuidado: algumas saídas cobram um preço depois.</p>
      <p class="dica" style="margin:0">Você ainda pode escolher <b>${restantes}</b> ${plural(restantes, 'ação', 'ações')}. Se o caixa não voltar ao positivo, a empresa quebra.</p>
      ${ultimoResultadoCrise ? `<p class="resultado">${ultimoResultadoCrise}</p>` : ''}
      <div style="margin-top:12px">${acoes}${cartaoAgiotaCrise()}</div>`, { classe: 'crise' });
  }

  function cartaoAgiotaCrise() {
    if (!C.agiota) return '';
    const o = E.agiotaOffer(s);
    return `<div class="cartao acao-crise"><div class="emoji">🕶️</div>
      <div class="info"><div class="titulo">Agiota</div><div class="sub">Muito dinheiro na hora, sem gastar ação. Os juros sobem toda hora e, se não pagar, ele visita a loja.</div>
        <div class="faixa-valor">${o.disponivel ? `até +${R$int(o.limite)}` : `<span class="indisp">🚫 ${esc(o.motivo)}</span>`}</div></div>
      <div class="acoes"><button class="btn ${o.disponivel ? 'vermelho' : 'claro'}" data-acao="agiota" ${o.disponivel ? '' : 'disabled'}>Ver</button></div></div>`;
  }

  function mostrarFalencia() {
    const r = tiposVisiveis().map((t) => `<div class="resist"><div class="pct">${menosPct(E.resistance(s, t))}</div><div class="nome">${C.problemas.tipos[t].resistencia}</div></div>`).join('');
    const conq = Object.keys(s.achievements).length;
    abrir('falencia', `
      <h3>A loja nº ${s.run} quebrou</h3>
      <p>Faturou <b>${R$int(s.earnedThisRun)}</b> enquanto esteve aberta. Faz parte: cada tombo deixa você mais preparado.</p>
      <p><b>Você leva para a próxima loja:</b></p>
      <div class="grade3">${r}</div>
      <p>e <b>${conq}</b> ${plural(conq, 'conquista')}, seus talentos ⭐ e o nome da loja.</p>
      <p><b>Que negócio abrir agora?</b></p>
      ${botoesRamo('recomecar', 0)}
      <button class="btn grande claro" data-acao="nome" data-volta="falencia">✏️ Trocar o nome da loja</button>`, { classe: 'crise' });
  }

  function verificarEstado() {
    if (janelaAtual) return;
    if (s.bankrupt) mostrarFalencia();
    else if (s.crisis) mostrarCrise();
    else if (s.tutorialDone && !s.nomeLoja) mostrarNome();
    else if (s.tutorialDone && (s.settings.novidades || 0) < NOVIDADES) mostrarNovidades();
    else if (s.daily.bonusPendente > 0 && s.tutorialDone && !novatoEspera(60)) mostrarBonusDiario();
    else if (E.canSell(s) && !s.goalNotified) {
      s.goalNotified = true;
      salvar();
      Som.tocar('vitoria');
      cena.festa('🏆');
      mostrarMeta();
    }
  }

  // ---------- Nome da loja ----------
  let nomeVolta = null, notaTalentos = null;
  // nova = acabou de vender: loja nova, nome novo (dá para manter o antigo)
  function mostrarNome(volta, nova) {
    nomeVolta = volta || null;
    const primeira = !s.nomeLoja;
    const ramo = (C.ramos[s.ramo] || C.ramos.loja).nome;
    const valor = primeira ? E.storeNameIdea(s.ramo) : s.nomeLoja; // Enter não troca o nome sem querer
    const titulo = nova ? '🏪 Loja nova, nome novo!' : primeira ? '🏪 Como vai se chamar a sua loja?' : '✏️ Novo nome da loja';
    const texto = nova ? `Seu novo negócio: <b>${ramo}</b>. Mantenha o nome, escreva outro ou toque no 🎲 para sortear um do ramo.`
      : `${primeira ? 'Todo negócio de sucesso começa com um nome na fachada. ' : ''}Escreva o nome ou toque no 🎲 para sortear.`;
    abrir('nome', `
      <h3>${titulo}</h3>
      <p>${texto}</p>
      <div class="nome-linha">
        <input class="campo" id="nomeIn" maxlength="${C.nomeLoja.maximoLetras}" autocomplete="off" value="${esc(valor)}" placeholder="Ex.: ${esc(E.storeNameIdea(s.ramo))}">
        <button class="btn claro dado" data-acao="nome-dado" aria-label="Sortear um nome">🎲</button>
      </div>
      <button class="btn grande" data-acao="salvar-nome">Pendurar o letreiro</button>
      ${primeira || nova ? '' : '<button class="btn grande claro" data-acao="nome-cancelar">Cancelar</button>'}`);
    setTimeout(() => { const i = $('nomeIn'); if (i && !primeira) i.select(); }, 50); // digitar já substitui
  }
  function sortearNome() {
    const i = $('nomeIn'), d = document.querySelector('.dado');
    if (!i) return;
    i.value = E.storeNameIdea(s.ramo, i.value.trim());
    if (d) { d.classList.remove('rola'); void d.offsetWidth; d.classList.add('rola'); }
    Som.tocar('pop');
  }
  function salvarNome() {
    const antes = s.nomeLoja;
    if (!E.setStoreName(s, $('nomeIn').value)) { aviso('Escreva um nome para a loja.'); return; }
    salvar();
    Som.tocar('sucesso');
    aviso(antes ? `Agora é "${s.nomeLoja}"!` : `"${s.nomeLoja}" de portas abertas! 🎉`, 'ouro');
    cena.festa('🏪');
    voltarDoNome();
  }
  function voltarDoNome() {
    const v = nomeVolta;
    nomeVolta = null;
    janelaAtual = null;
    if (!v) novatoDesde = performance.now(); // a espera do presente conta a partir do nome
    if (v === 'meta') mostrarMeta();
    else if (v === 'falencia') mostrarFalencia();
    else if (v === 'menu') abrirMenu();
    else if (v === 'talentos') { const n = notaTalentos; notaTalentos = null; mostrarTalentos(n); }
    else fechar();
  }

  // ---------- Novidades da atualização (só para quem já jogava) ----------
  const NOVIDADES = 34;
  const TALENTOS_4B = `<div class="novidade"><b>☕ Cafeteria, 🎮 Loja de games e talentos novos</b><span>Dois ramos novos!
    A <b>Cafeteria</b> (libera com 4 lojas vendidas) lota de manhã e é a única que <b>ganha clientes na Chuva</b>; a Máquina de espresso faz entrar 2 clientes de uma vez.
    A <b>Loja de games</b> (7 lojas vendidas) tem VIP 2× mais comum, o Fliperama e o evento 🎮 Lançamento.
    E a árvore ganhou os ramos <b>👥 Equipe</b> e <b>🛠️ Ofício</b>, mais a <b>Maestria ♾️</b>: com tudo completo, cada nível dá +1% de vendas, sem limite.</span></div>`;
  const CONQ_4A = `<div class="novidade"><b>🏆 Conquistas em séries e pets especiais</b><span>Chegaram <b>11 séries de conquistas</b> com 🥉 bronze (dinheiro), 🥈 prata (1 ⭐) e 🥇 ouro (um <b>título</b> para mostrar no topo), mais <b>6 secretas</b>. Tudo com barra de progresso na aba ⭐ Progresso.
    O ouro de algumas séries libera <b>pets especiais</b> com bônus: 🦊 Raposa de fogo, 🧑‍🚀 Gato astronauta, 🦉 Coruja sábia e 🐢 Tartaruga dourada.</span></div>`;
  const ABAS = `<div class="novidade"><b>🗂️ Abas embaixo</b><span>A tela ficou organizada em abas: <b>🏪 Loja</b> (tudo do dia a dia), <b>⬆️ Crescer</b>, <b>👥 Equipe</b>, <b>⭐ Progresso</b> (missões, talentos, conquistas, rede e estatísticas) e <b>⚙︎ Ajustes</b>. A bolinha vermelha avisa quando tem algo para ver.
    E o botão rápido ganhou um seletor ao lado: <b>⭐ melhor</b> compra o que mais rende, <b>💲 barato</b> compra o mais barato primeiro.</span></div>`;
  const RAMOS_NOVOS = `<div class="novidade"><b>🍕 Pizzaria e 💊 Farmácia</b><span>Dois ramos novos!
    A <b>Pizzaria</b> (libera com 4 lojas vendidas) lota à noite, das 17h às 3h, e fica fraca de manhã.
    A <b>Farmácia</b> (5 lojas vendidas) tem bem menos problemas, mas o frenesi rende menos.</span></div>`;
  const NOME_DADO = `<div class="novidade"><b>🎲 Loja nova, nome novo</b><span>Ao vender a loja, você dá nome à próxima.
    O 🎲 sorteia nomes do ramo: de salão no Salão, de pizzaria na Pizzaria… E a Pizzaria agora lota das <b>17h às 3h</b>.</span></div>`;
  const PECAS = `<div class="novidade"><b>🪄 Peças dos ramos + 2 ramos novos</b><span>Lojinha, Padaria, Mercadinho e Loja de roupas ganharam uma <b>peça</b>: toque quando ela pedir e ligue o <b>poder</b> no botão verde, ao lado do Frenesi. Chegaram o <b>🛒 Mercadinho</b> (já na 1ª venda) e a <b>👗 Loja de roupas</b>, com datas especiais.</span></div>`;
  const PECAS_2B = `<div class="novidade"><b>🛵 Peças em todos os ramos</b><span>Agora todo ramo tem a sua peça: <b>🚗 Elevador</b> na Oficina, <b>💺 Cadeira com espelho</b> no Salão (o cliente vira VIP!), <b>🛵 Moto de entrega</b> na Pizzaria (venda sem cliente na loja) e <b>📋 Balcão de receitas</b> na Farmácia. As melhorias das peças ficaram bem mais baratas.</span></div>`;
  const PETS_3A = `<div class="novidade"><b>🐾 Pets, missões da semana e mais</b><span>Em ⚙︎ Ajustes: escolha o <b>pet da loja</b> (cachorro, papagaio, coelho, aquário… ou nenhum) e dê um nome com o 🎲.
    Chegaram as <b>missões da semana</b> (aba Semana): feche as 3 e ganhe ⭐. E também modo escuro, letra maior e menos animação.
    Vender a loja agora pede confirmação.</span></div>`;
  const SONS_BOTAO = `<div class="novidade"><b>🔊 Sons e ⬆️ botão rápido</b><span>A loja agora tem som: sino da porta, burburinho dos clientes, chuva e um som para cada peça e pet.
    Quer música? Ligue a <b>🎵 Música</b> em ⚙︎ Ajustes. E o <b>botão verde</b> embaixo do Frenesi compra a evolução que mais rende, sem descer a tela!</span></div>`;
  const RAMOS_3B = `<div class="novidade"><b>🍦 Sorveteria e 🐾 Pet shop</b><span>Dois ramos novos!
    A <b>Sorveteria</b> (libera com 2 lojas vendidas) lota à tarde, das 12h às 17h; toque no <b>🍨 Balcão de sabores</b> para a cobertura extra.
    O <b>Pet shop</b> (3 lojas vendidas) tem a <b>🛁 Banheira</b>: banho pronto, dinheiro na hora. E tem cliente que chega com o bichinho!</span></div>`;
  const FAISCA_ALFA = `<div class="novidade alfa"><b><i class="dragao">🐉</i> Obrigado por jogar o alfa!</b><span>Você ganhou o <b>Faísca</b>, um dragãozinho exclusivo. Toque nele quando brilhar e ele chama um <b>cliente dourado</b>. E, 1 vez por dia, ele espanta um problema da loja! Escolha em ⚙︎ Ajustes → Pet da loja.</span></div>`;
  const DUVIDAS = `<div class="novidade"><b>❓ Dúvidas</b><span>Ficou com alguma dúvida? Agora ⚙︎ Ajustes tem as <b>perguntas frequentes</b>, com busca.</span></div>`;
  const EQUILIBRIO = `<div class="novidade"><b>⚖️ Atualização Equilíbrio</b><span>Cada loja nova é um <b>ponto maior</b>, e a vendida vira <b>filial</b> que rende um pouco (veja em ⭐ Progresso).
    Na crise, o empréstimo vira <b>dívida</b> e a família ajuda 1 vez por dia. Missões novas a cada <b>8 horas</b>.</span></div>`;
  const LOJA_VIVA = `<div class="novidade"><b>🧑‍🤝‍🧑 Funcionários em ação</b><span>Caixa cobra, Vendedora recebe e Estoquista repõe.
    A prateleira esvazia com as vendas e, vazia, o cliente vai embora. <b>Toque nela para repor.</b></span></div>`;
  const PRESENTE_SEMANAS = `<div class="novidade"><b>🎁 Presente diário em semanas</b><span>Passou do 7º dia seguido? A tela mostra a <b>semana 2</b> (dias 8 a 14…) e o presente <b>nunca para de crescer</b>: cada dia seguido vale mais que o anterior. Só não pode pular um dia!</span></div>`;
  const FAISCA_RAPIDO = `<div class="novidade alfa"><b><i class="dragao">🐉</i> Faísca mais esperto</b><span>Agora ele brilha a cada <b>3 a 5 minutos</b> e espera seu toque por <b>45 segundos</b>.</span></div>`;
  const DINHEIRO_5A = `<div class="novidade"><b>💳 Dinheiro e dívidas</b><span>Seu nome agora tem <b>score de crédito</b> (veja em ⭐ Progresso).
    O <b>🏦 Banco</b> empresta a qualquer hora, parcelado ou à vista. O <b>boleto</b> parado fica mais caro a cada hora e, depois de ${C.boleto.protestoHoras} h, é <b>protestado</b>.
    E o cliente que não paga tem 3 jeitos de cobrar: você mesmo, o <b>cobrador</b> ou <b>tirar satisfação</b>!</span></div>`;
  const CONQ_SEMANA = `<div class="novidade"><b>🏆 Conquistas antigas pela semana</b><span>As conquistas da primeira lista pedem um pouco mais agora (ex.: <b>600 clientes</b>, <b>20 VIPs</b>, faturar <b>R$ 100.000</b> numa loja), para cada uma chegar num dia diferente da sua 1ª semana. Os bônus são os mesmos, e quem já tem não perde nenhuma.</span></div>`;
  const RESIST_CURVA = `<div class="novidade"><b>🛡️ Resistências que crescem aos poucos</b><span>Cada punição ainda deixa a loja mais resistente, mas agora as primeiras sobem rápido e, perto dos <b>50%</b>, cada vez mais devagar: é uma meta para a semana toda. A conquista <b>Casca grossa</b> pede 40%. Quem já tinha resistência <b>não perde nada</b>.</span></div>`;
  const MINIGAMES_TETO = `<div class="novidade"><b>🎯 Minigames mais justos</b><span>A <b>🤝 Lábia</b> agora dá +5% por nível. No fiscal, cada papel certo tira 25% da multa (até <b>85%</b> com bônus). No boleto, só a parada <b>perfeita</b> tira 100% dos juros. Jogar bem vale mais do que acumular bônus!</span></div>`;
  const NOTAS_PAGINA = `<div class="novidade"><b>📜 Notas de atualização</b><span>Agora tem uma página com <b>todas as versões</b> do jogo: o que entrou, o que mudou e o que foi consertado, com busca. Fica em ⚙️ Ajustes e no botão aqui embaixo.</span></div>`;
  const CONTADORES = `<div class="novidade"><b>📊 O jogo anota o que você mais usa</b><span>Quantas vezes cada botão é tocado, quais evoluções você compra primeiro e quanto tempo fica em cada aba. Fica <b>só no seu save</b>, sem nada pessoal e sem sair do celular. Quando você manda o save na enquete, a gente usa isso para equilibrar o jogo.</span></div>`;
  const RITMO_PORTA = `<div class="novidade"><b>🐢 Lojas que crescem com calma</b><span>Cada loja nova agora pede um pouco mais de tempo que a anterior: a 1ª continua em ~1 dia, a 5ª leva ~2 e as grandes, ~4. A loja que você está tocando agora fica com a meta de antes. E a <b>porta de vidro</b> mostra a rua de verdade, com gente passando!</span></div>`;
  const VENDA_DIVIDA = `<div class="novidade"><b>🏦 Aviso de dívida e toques</b><span>Ao vender a loja com <b>empréstimo ou agiota</b> pendente, o jogo avisa quanto você deve: a dívida vai junto para a loja nova, então vale quitar antes. E os botões não pedem mais <b>dois toques</b> às vezes.</span></div>`;
  const CONCORRENTE = `<div class="novidade"><b>🥊 Concorrente na rua</b><span>Da 2ª loja em diante, uma <b>loja rival</b> abre do outro lado da rua e leva parte do seu movimento. Toque em <b>🥊 Disputar</b> e puxe os clientes da calçada para a sua porta: venceu, ele fecha e você ganha um prêmio! Nova série de conquistas: <b>Briga de rua</b>.</span></div>`;
  const AGIOTA_5B = `<div class="novidade"><b>🕶️ O agiota chegou</b><span>Empresta até com <b>nome sujo</b> e no meio da crise, sem gastar ação. Mas os juros sobem toda hora e,
    se você não pagar em ${C.agiota.visitaHoras} h, ele visita a loja, <b>leva 1 nível da sua maior evolução</b> e espanta os clientes. Fica em 🏪 Loja, junto do Banco.</span></div>`;
  const PERSONALIZAR_63 = `<div class="novidade"><b>🎨 Personalização</b><span>Em <b>⚙︎ Ajustes → 🎨 Personalizar</b> você monta a cara do dono (pele, cabelo, camisa, chapéu, óculos...) e da loja (letreiro, tapete, planta, quadro e balcão). Os <b>itens especiais</b> saem das conquistas e dão bônus enquanto estão em uso.</span></div>`;
  const BAR_62 = `<div class="novidade"><b>🍺 Bar</b><span>Depois do Shopping (13ª venda) chega o <b>Bar</b>: boteco que lota de noite e mais ainda na sexta e no sábado.
    Toque na <b>Chopeira</b> ("Chope gelado!"), ligue o <b>🍻 Happy hour</b> e aproveite o <b>⚽ Jogo do Brasil na TV</b>. E cuidado com a <b>📒 conta pendurada</b>: ache o nome do freguês no caderninho para ele pagar!</span></div>`;
  const RAMOS_5B = `<div class="novidade"><b>🏬 5 negócios novos</b><span>Depois da Loja de games, um novo a cada loja vendida:
    <b>🏋️ Academia</b> (8ª venda), <b>🌸 Floricultura</b> (9ª), <b>🍣 Restaurante japonês</b> (10ª), <b>🏨 Pousada</b> (11ª) e o grande final, o <b>🏬 Shopping</b> (12ª). Cada um com a sua peça e o seu poder!</span></div>`;
  const CONTAGEM_77 = `<div class="novidade"><b>📊 Contagem anônima</b><span>O jogo passa a contar <b>quantas pessoas voltam</b> a cada dia, <b>sem identificar ninguém</b>: não vai nome, e-mail nem save. Isso ajuda a decidir o que melhorar. Dá para desligar em ⚙️ Ajustes, e a <a href="privacidade.html">política de privacidade</a> explica tudo.</span></div>`;
  const EQUIPE_76 = `<div class="novidade"><b>👥 Equipe com nível e cansaço</b><span>Caixa, Vendedora e Estoquista agora <b>sobem até o nível 5 trabalhando</b>, até com o jogo fechado (mais devagar), e rendem mais. Com muito movimento eles <b>cansam</b> 🥱 e rendem metade: toque neles na loja, ou em 👥 Equipe, para dar um ☕ <b>cafezinho de graça</b>.</span></div>`;
  const GERENTE_69 = `<div class="novidade"><b>👔 Gerente</b><span>Depois de vender a 1ª loja, contrate o <b>Gerente</b> na aba 👥 Equipe. Ele cuida da loja quando o jogo está fechado:
    cada problema pendente ele negocia (−50%) ou paga cheio, e <b>boleto nunca chega a protestar</b>. Começa com 20% de chance de negociar; o botão 🎓 treina até 50%. Ele e o treino valem na loja atual: na próxima loja, contrate e treine de novo. Ideia do jogador Dã!</span></div>`;
  const ESTRELA_68 = `<div class="novidade"><b>⭐ Evoluções sem fim</b><span>Chegou no nível máximo? A evolução continua: <b>⭐1, ⭐2, ⭐3...</b> sem limite.
    Cada nível ⭐ dá metade do efeito de um nível normal e custa mais que o anterior. O botão rápido também compra níveis ⭐. Zera ao vender a loja, como as evoluções.</span></div>
    <div class="novidade"><b>🚀 Boosts</b><span>No fim da aba <b>Crescer</b>: 📣 Panfletagem (+50% de clientes e vendas por 10 min), 💎 Noite VIP (VIP em dobro por 5 min),
    🌙 Turno da noite (+3 h vendendo na próxima vez que você fechar o jogo) e 🛡️ Seguro da loja (nada de problema novo por 30 min). Cada compra deixa o próximo mais caro, até vender a loja.</span></div>`;
  const AMIGOS_70 = `<div class="novidade"><b>🤝 Jogar com amigos</b><span>Entre na nuvem e escolha seu <b>@nome de jogador</b> (é único: ninguém mais pode usar).
    Em <b>⭐ Progresso → 🤝 Amigos</b>, adicione o @nome de quem você conhece: vocês veem a loja e o dono um do outro, disputam o <b>ranking</b>
    (lojas vendidas e faturamento) e mandam <b>🎁 1 presente por dia</b> para cada amigo, que vale ${C.amigos.presenteMin} minutos de vendas de quem recebe.</span></div>`;
  // Convite da nuvem: na janela de novidades (quem já joga) ou uma vez depois da 1ª venda (quem é novo). Nunca mais que isso.
  const NUVEM_6 = `<div class="novidade"><b>☁️ Save na nuvem</b><span>Agora dá para guardar o progresso na nuvem: entre com seu e-mail em <b>⚙️ Ajustes → Salvar na nuvem</b> e o jogo salva sozinho.
    Se o celular apagar o jogo ou você trocar de aparelho, é só entrar de novo que tudo volta. É opcional e você só entra uma vez.</span></div>`;
  function conviteNuvemPronto() {
    return !!nuvem && !s.settings.conviteNuvem && (s.wins || 0) >= 1 && !nuvem.estado().logado;
  }
  function mostrarConviteNuvem() {
    s.settings.conviteNuvem = true;
    salvar();
    abrir('convite-nuvem', `<h3>☁️ Guarde seu progresso</h3>
      <p>Você vendeu sua primeira loja! Para não perder nada se o celular apagar o jogo ou se você trocar de aparelho, entre com seu e-mail e o jogo salva sozinho na nuvem.</p>
      <p class="dica">É opcional. Você entra uma vez só e depois o jogo entra sozinho.</p>
      <button class="btn grande" data-acao="convite-nuvem-ir">☁️ Salvar na nuvem</button>
      <button class="btn grande claro" data-acao="fechar">Agora não</button>`);
  }
  function mostrarNovidades() {
    const antes = s.settings.novidades || 0;
    const conviteAgora = antes < 27 && !!nuvem && !nuvem.estado().logado;
    if (conviteAgora) s.settings.conviteNuvem = true;
    const viuMetas = antes >= 1; // aviso nº 1 (metas mais justas) já saiu no main
    s.settings.novidades = NOVIDADES;
    salvar();
    if (antes >= 2) { // já viu a atualização grande: só o que é novo agora
      abrir('novidades', `<h3>🆕 Novidades no jogo!</h3>${antes < 34 ? CONTAGEM_77 : ''}${antes < 33 ? EQUIPE_76 : ''}${antes < 32 ? AMIGOS_70 : ''}${antes < 31 ? PERSONALIZAR_63 : ''}${antes < 30 ? GERENTE_69 : ''}${antes < 29 ? ESTRELA_68 : ''}${antes < 28 ? BAR_62 : ''}${conviteAgora ? NUVEM_6 : ''}${antes < 26 ? NOTAS_PAGINA : ''}${antes < 25 ? CONTADORES : ''}${antes < 24 ? RITMO_PORTA : ''}${antes < 23 ? VENDA_DIVIDA : ''}${antes < 22 ? CONCORRENTE : ''}${antes < 21 ? MINIGAMES_TETO : ''}${antes < 20 ? RESIST_CURVA : ''}${antes < 19 ? CONQ_SEMANA : ''}${antes < 18 ? RAMOS_5B : ''}${antes < 18 ? AGIOTA_5B : ''}${antes < 17 ? DINHEIRO_5A : ''}${antes < 16 ? PRESENTE_SEMANAS : ''}${s.alfa && antes < 16 ? FAISCA_RAPIDO : ''}${antes < 15 ? TALENTOS_4B : ''}${antes < 14 ? CONQ_4A : ''}${antes < 13 ? ABAS : ''}${antes < 12 ? SONS_BOTAO : ''}${antes < 11 ? RAMOS_3B : ''}${s.alfa && antes < 10 ? FAISCA_ALFA : ''}${antes < 10 ? PETS_3A : ''}${antes < 9 ? PECAS_2B : ''}${antes < 8 ? PECAS : ''}${antes < 7 ? DUVIDAS : ''}${antes < 6 ? EQUILIBRIO : ''}${antes < 5 ? NOME_DADO : ''}${antes < 4 ? LOJA_VIVA : ''}${antes < 3 ? RAMOS_NOVOS : ''}${linkNotas('claro')}<button class="btn grande" data-acao="fechar">Bora!</button>`, { classe: 'novidades' });
      return;
    }
    abrir('novidades', `
      <h3>🆕 Novidades no jogo!</h3>
      <div class="novidade"><b>🏪 Nome e letreiro</b><span>Sua loja agora tem nome na fachada. Dá para trocar em ⚙︎ Ajustes.</span></div>
      <div class="novidade"><b>🌳 Árvore de talentos</b><span>Estrelas ⭐ agora compram talentos que valem para sempre.
        ${s.stars ? `O bônus das estrelas agora vem dos talentos. Suas estrelas foram convertidas: você tem <b>⭐ ${E.starsAvailable(s)}</b>. Gaste para não perder força!` : 'Venda uma loja para ganhar as primeiras.'}</span></div>
      ${viuMetas ? '' : '<div class="novidade"><b>🎯 Metas mais justas</b><span>A meta de cada loja nova agora cresce bem menos.</span></div>'}
      <div class="novidade"><b>📋 Encomendas</b><span>Com o jogo aberto, clientes pedem encomendas com prazo. Aceite, atenda a tempo e ganhe um prêmio.</span></div>
      ${RAMOS_NOVOS}
      ${LOJA_VIVA}
      ${NOME_DADO}
      ${EQUILIBRIO}
      ${PECAS}${PECAS_2B}${PETS_3A}${RAMOS_3B}${SONS_BOTAO}${ABAS}${CONQ_4A}${DUVIDAS}
      <div class="novidade"><b>🐈 Loja mais viva</b><span>Janela com o céu da hora de verdade, gente passando na rua e um gato que mora na prateleira (toque nele!).</span></div>
      ${E.starsAvailable(s) ? '<button class="btn grande ouro" data-acao="talentos">Ver talentos ⭐</button>' : ''}
      <button class="btn grande ${E.starsAvailable(s) ? 'claro' : ''}" data-acao="fechar">Bora!</button>`, { classe: 'novidades' });
  }

  // ---------- Personalização (6.10) ----------
  let abaVisual = 'dono';
  const avisadosVisual = new Set();
  function aplicarVisual() { cena.definirVisual(E.visualAtual(s)); }
  function liberaTexto(l) {
    if (l.secreta) return '❓ Conquista secreta';
    const se = C.series[l.serie];
    return `${l.nivel === 3 ? '🥇 ouro' : '🥈 prata'} em ${se.nome}: ${se.dinheiro ? 'R$ ' : ''}${Number(se.metas[l.nivel - 1]).toLocaleString('pt-BR')} ${se.unidade}`;
  }
  function previaLoja(a, nome) {
    const l = C.visual.loja, let_ = l.letreiro.itens[a.letreiro];
    const ic = (esp) => { const it = l[esp].itens[a[esp]]; return it && a[esp] !== 'nenhum' ? `<span title="${esc(it.nome)}">${it.icone}</span>` : ''; };
    return `<div class="previa-loja"><div class="pl-letreiro ${a.letreiro === 'neon' ? 'neon' : ''}" style="${let_ && let_.cor ? `background:${let_.cor}` : ''}">${esc(nome || s.nomeLoja || "Minha loja")}</div>
      <div class="pl-itens">${ic('quadro')}${ic('planta')}${ic('balcao')}</div><div class="pl-tapete t-${a.tapete}"></div></div>`;
  }
  function mostrarPersonalizar() {
    const a = E.visualAtual(s), lado = abaVisual, cat = C.visual[lado];
    const filas = Object.entries(cat).map(([esp, d]) => {
      let bts;
      if (d.cor) bts = C.visual.cores[d.cor].map((cor, i) => `<button class="vis-cor ${a[lado][esp] === cor ? 'ativo' : ''}" style="background:${cor}" data-acao="vis" data-lado="${lado}" data-esp="${esp}" data-v="${cor}" aria-label="${d.nome} ${i + 1}"></button>`).join('');
      else if (d.lista) bts = C.visual[d.lista].map((k) => `<button class="vis-op ${a[lado][esp] === k ? 'ativo' : ''}" data-acao="vis" data-lado="${lado}" data-esp="${esp}" data-v="${k}"><span>${k[0].toUpperCase() + k.slice(1)}</span></button>`).join('');
      else bts = Object.entries(d.itens).map(([id, it]) => {
        if (it.basico) return `<button class="vis-op ${a[lado][esp] === id ? 'ativo' : ''}" data-acao="vis" data-lado="${lado}" data-esp="${esp}" data-v="${id}">${it.cor ? `<i class="vis-amostra" style="background:${it.cor}"></i>` : `<b>${it.icone}</b>`}<span>${esc(it.nome)}</span></button>`;
        if (!E.visualGanho(s, lado, esp, id)) return `<button class="vis-op especial bloqueado" disabled><b>${it.icone}</b><span>🔒 ${esc(it.nome)}</span><small>${esc(liberaTexto(it.libera))}<br>${esc(it.efeito)}</small></button>`;
        return `<button class="vis-op especial ${a[lado][esp] === id ? 'ativo' : ''}" data-acao="vis" data-lado="${lado}" data-esp="${esp}" data-v="${id}"><b>${it.icone}</b><span>${esc(it.nome)}</span><small>⭐ ${esc(it.efeito)}</small></button>`;
      }).join('');
      return `<p class="vis-titulo"><b>${d.nome}</b></p><div class="vis-fila ${d.cor ? 'cores' : ''}">${bts}</div>`;
    }).join('');
    const previa = lado === 'dono' ? `<div class="previa-dono">${window.Cena.svgDono(a)}</div>` : previaLoja(a.loja);
    abrir('personalizar', `
      <h3>🎨 Personalizar</h3>
      <div class="abas-missoes"><button class="${lado === 'dono' ? 'ativa' : ''}" data-acao="vis-aba" data-aba="dono">👤 Dono</button><button class="${lado === 'loja' ? 'ativa' : ''}" data-acao="vis-aba" data-aba="loja">🏪 Loja</button></div>
      ${previa}
      <p class="dica" style="margin:6px 0 0">Vale para todas as lojas. Itens com ⭐ saem das conquistas e dão bônus enquanto estão em uso. O piso, a parede e o toldo continuam sendo do ramo.</p>
      ${filas}
      <div class="linha-btn"><button class="btn claro" data-acao="menu">⬅︎ Ajustes</button><button class="btn" data-acao="fechar">Fechar</button></div>`, { classe: 'personalizar' });
    E.marcarVisualVisto(s); salvar(); desenharAvisosAbas();
  }
  function checarVisualNovo() {
    const novos = E.visualNovos(s).filter((x) => !avisadosVisual.has(`${x.lado}.${x.espaco}.${x.id}`));
    if (!novos.length) return;
    novos.forEach((x) => avisadosVisual.add(`${x.lado}.${x.espaco}.${x.id}`));
    const it = C.visual[novos[0].lado][novos[0].espaco].itens[novos[0].id];
    aviso(novos.length === 1 ? `🎁 Item novo para personalizar: ${it.icone} ${it.nome}` : `🎁 ${novos.length} itens novos para personalizar! Veja em ⚙︎ Ajustes → Personalizar.`, 'ouro');
    desenharAvisosAbas();
  }

  // ---------- Pet da loja ----------
  function mostrarPet() {
    const opcoes = E.petOptions(s);
    const grade = opcoes.map((k) => {
      const t = C.pets.tipos[k] || { nome: 'Sem pet', icone: '🚫' };
      return `<button class="pet-op ${s.settings.pet === k ? 'ativo' : ''} ${t.alfa ? 'alfa' : ''} ${t.especial ? 'especial' : ''}" data-acao="pet-escolher" data-pet="${k}">
        <b>${t.icone}</b><span>${t.nome}</span>${t.alfa ? '<small>exclusivo do alfa</small>' : t.especial ? `<small>⭐ ${t.efeito}</small>` : ''}</button>`;
    }).join('') + E.petBloqueados(s).map((p) => { const t = C.pets.tipos[p.tipo];
      return `<button class="pet-op bloqueado" disabled><b>${t.icone}</b><span>🔒 ${t.nome}</span><small>${esc(p.dica)}<br>${t.efeito}</small></button>`; }).join('');
    const tem = s.settings.pet !== 'nenhum';
    abrir('pet', `
      <h3>🐾 Pet da loja</h3>
      <p class="dica" style="margin-top:0">Escolha o bicho que mora na loja (vale para todas). ${s.alfa ? 'O <b><i class="dragao">🐉</i> Faísca</b> é só de quem jogou o alfa: toque nele quando brilhar e ele chama um cliente dourado. E, 1 vez por dia, espanta um problema!' : 'Os pets domésticos são só para enfeitar.'} Os <b>pets especiais ⭐</b> vêm do 🥇 ouro de algumas séries de conquistas e dão um bônus enquanto estão na loja.</p>
      <div class="pet-grade">${grade}</div>
      ${tem ? `<p><b>Nome do pet</b></p>
      <div class="nome-linha">
        <input class="campo" id="petIn" maxlength="${C.pets.maximoLetras}" autocomplete="off" value="${esc(nomePet())}">
        <button class="btn claro dado" data-acao="pet-dado" aria-label="Sortear um nome">🎲</button>
      </div>
      <button class="btn grande" data-acao="pet-salvar-nome">Salvar o nome</button>` : ''}
      <div class="linha-btn"><button class="btn claro" data-acao="menu">⬅︎ Ajustes</button><button class="btn" data-acao="fechar">Fechar</button></div>`);
  }
  // Todas as novidades, da mais nova para a mais antiga (aba Ajustes)
  // Página com todas as versões do jogo (notas.html, dados em notas.js)
  function linkNotas(cor) {
    const v = typeof NOTAS !== 'undefined' && NOTAS[0] ? ` · v${NOTAS[0].versao}` : '';
    return `<a class="btn grande ${cor || ''} link-notas" href="notas.html">📜 Notas de atualização${v}</a>`;
  }
  function mostrarTodasNovidades() {
    s.settings.novidades = NOVIDADES;
    salvar();
    abrir('novidades', `<h3>📰 Novidades</h3>${CONTAGEM_77}${EQUIPE_76}${nuvem ? AMIGOS_70 : ''}${GERENTE_69}${ESTRELA_68}${PERSONALIZAR_63}${BAR_62}${nuvem ? NUVEM_6 : ''}${NOTAS_PAGINA}${CONTADORES}${RITMO_PORTA}${VENDA_DIVIDA}${CONCORRENTE}${MINIGAMES_TETO}${RESIST_CURVA}${CONQ_SEMANA}${RAMOS_5B}${AGIOTA_5B}${DINHEIRO_5A}${PRESENTE_SEMANAS}${TALENTOS_4B}${CONQ_4A}${ABAS}${SONS_BOTAO}${RAMOS_3B}${PETS_3A}${PECAS_2B}${PECAS}${DUVIDAS}${EQUILIBRIO}${NOME_DADO}${LOJA_VIVA}${RAMOS_NOVOS}
      ${linkNotas('claro')}
      <div class="linha-btn"><button class="btn claro" data-acao="menu">⬅︎ Ajustes</button><button class="btn" data-acao="fechar">Fechar</button></div>`, { classe: 'novidades' });
  }

  // ---------- Árvore de talentos ----------
  let talentoAberto = null;
  function mostrarTalentos(nota) {
    const disp = E.starsAvailable(s);
    const ramos = Object.entries(C.talentos).map(([r, ramo]) => {
      const nos = Object.entries(ramo.itens).map(([k, t]) => {
        const nv = E.skillLevel(s, k), livre = E.skillUnlocked(s, k), max = nv >= t.max;
        const pode = E.canBuySkill(s, k);
        const req = Object.entries(t.requer || {}).map(([rk, rn]) => `${E.TALENTOS[rk].nome} nv ${rn}`).join(', ');
        return `<button class="no-talento ${nv ? 'tem' : ''} ${livre ? '' : 'trancado'} ${max ? 'max' : ''} ${pode ? 'pode' : ''} ${talentoAberto === k ? 'aberto' : ''}" data-acao="talento" data-k="${k}">
          <span class="nt-ico">${livre ? t.icone : '🔒'}</span>
          <span class="nt-nome">${t.nome}</span>
          <span class="nt-nv">${Array.from({ length: t.max }, (_, i) => `<i class="${i < nv ? 'on' : ''}"></i>`).join('')}</span>
          <span class="nt-efeito">${t.efeito}${t.max > 1 ? ' por nível' : ''}</span>
          <span class="nt-custo">${max ? 'Completo' : !livre ? `Precisa: ${req}` : `${pode ? 'Comprar' : 'Custa'} ⭐${t.custo}`}</span>
        </button>`;
      }).join('');
      return `<div class="ramo-talento"><div class="rt-topo">${ramo.icone} ${ramo.nome}</div>${nos}</div>`;
    }).join('');
    // Maestria ♾️: abre com todos os talentos no máximo; nível n custa n estrelas, sem limite
    const M = C.maestria, mNv = E.skillLevel(s, 'maestria'), mLivre = E.maestriaAberta(s), mPode = E.canBuySkill(s, 'maestria');
    const maestria = M ? `<div class="ramo-talento maestria"><div class="rt-topo">${M.icone} ${M.nome}</div>
      <button class="no-talento ${mNv ? 'tem' : ''} ${mLivre ? '' : 'trancado'} ${mPode ? 'pode' : ''}" data-acao="talento" data-k="maestria">
        <span class="nt-ico">${mLivre ? M.icone : '🔒'}</span>
        <span class="nt-nome">${M.nome}${mNv ? ` nv ${mNv}` : ''}</span>
        <span class="nt-efeito">${M.efeito}${mNv ? ` (hoje +${mNv}%)` : ''}</span>
        <span class="nt-custo">${!mLivre ? 'Abre com todos os talentos completos' : `${mPode ? 'Comprar' : 'Custa'} ⭐${E.skillCost(s, 'maestria')}`}</span>
      </button></div>` : '';
    const j = $('janela'), rolagem = janelaAtual === 'talentos' ? j.scrollTop : 0;
    abrir('talentos', `
      <h3>⭐ Talentos</h3>
      ${nota ? `<p class="resultado pos" style="font-size:16px">${nota}</p>` : ''}
      <p>Você tem <b class="estrelas-disp">⭐ ${disp}</b> para gastar${s.stars ? ` (de ${s.stars} ganhas)` : ''}.
      Ganhe estrelas vendendo lojas. Os talentos valem para sempre, em todas as lojas.</p>
      <div class="arvore">${ramos}</div>${maestria}
      <div class="linha-btn">
        <button class="btn claro" data-acao="talentos-refazer" ${E.canResetSkills(s) ? '' : 'disabled'}>↺ Refazer</button>
        <button class="btn" data-acao="fechar">Fechar</button>
      </div>`, { classe: 'larga' });
    j.scrollTop = rolagem;
  }
  function comprarTalento(k) {
    const t = E.TALENTOS[k] || (k === 'maestria' ? { ...C.maestria, max: Infinity } : null);
    if (!t) return;
    const caixaAntes = s.cash;
    if (E.buySkill(s, k)) {
      Som.tocar('conquista');
      cena.evento('talento');
      aviso(`${t.icone} ${t.nome} nível ${E.skillLevel(s, k)}!${s.cash > caixaAntes ? ` +${R$int(s.cash - caixaAntes)} no caixa` : ''}`, 'ouro');
      salvar();
    } else if (!E.skillUnlocked(s, k)) aviso(k === 'maestria' ? 'A Maestria abre quando todos os talentos estiverem completos.' : 'Libere o talento de cima antes.');
    else if (E.skillLevel(s, k) >= t.max) aviso('Esse talento já está completo.');
    else if (s.crisis) aviso('Saia da crise antes.');
    else { aviso('Faltam estrelas. Venda uma loja para ganhar mais ⭐'); Som.tocar('erro'); }
    talentoAberto = k;
    mostrarTalentos();
  }
  function desenharTalentos() {
    const disp = E.starsAvailable(s);
    $('contEstrelas').textContent = s.stars ? `⭐ ${disp} para gastar` : '';
    const ativos = Object.keys(E.TALENTOS).filter((k) => E.skillLevel(s, k) > 0)
      .map((k) => `<span class="chip-talento">${E.TALENTOS[k].icone} ${E.TALENTOS[k].nome} <b>${E.skillLevel(s, k)}</b></span>`).join('')
      + (E.skillLevel(s, 'maestria') ? `<span class="chip-talento">${C.maestria.icone} ${C.maestria.nome} <b>${E.skillLevel(s, 'maestria')}</b></span>` : '');
    trocar('talentosResumo', `
      <div class="cartao talentos-cartao ${E.podeGastarEstrelas(s) ? 'tem-estrela' : ''}">
        <div class="emoji">🌳</div>
        <div class="info"><div class="titulo">Árvore de talentos</div>
          <div class="sub">${s.stars ? (disp > 0 ? `Você tem ⭐ ${disp} para gastar!` : 'Todas as estrelas estão investidas.') : 'Venda sua primeira loja para ganhar estrelas ⭐ e liberar talentos que valem para sempre.'}</div>
          ${ativos ? `<div class="chips-talento">${ativos}</div>` : ''}</div>
        <div class="acoes"><button class="btn ${disp > 0 ? 'ouro' : 'claro'}" data-acao="talentos">Abrir</button></div>
      </div>`);
  }

  // ---------- Encomendas ----------
  function desenharEncomenda() {
    const o = s.order, el = $('encomenda');
    const vivo = o && (o.status === 'oferta' || o.status === 'ativa') && !s.crisis && !s.bankrupt;
    el.hidden = !vivo;
    if (!vivo) { ultimo.encomenda = null; return; }
    const restante = mmss(Math.max(0, o.ate - s.lastTick));
    const meta = E.orderMeta(s, o), chuva = (o.desconto || 0) >= 0.5;
    const urgente = o.ate - s.lastTick < 30000;
    el.className = 'encomenda ' + o.status + (urgente ? ' urgente' : '');
    const html = o.status === 'oferta' ? `
      <div class="enc-topo"><span>📋 <b>${esc(o.cliente)}</b> quer uma encomenda!</span></div>
      <div class="enc-sub">Atenda <b>${meta} ${esc(o.itens)}</b> em ${mmss(C.encomendas.prazoSeg * 1000)} · prêmio <b class="pos">${R$int(o.recompensa)}</b>
        <br><small>VIP conta como ${C.encomendas.vipVale} · a oferta some em ${restante}</small>${s.stats.orders ? '' : '<br><small>👉 Aceite e atenda os clientes antes do tempo acabar.</small>'}</div>
      <div class="linha-btn"><button class="btn ouro" data-acao="enc-aceitar">Aceitar</button><button class="btn claro" data-acao="enc-recusar">Agora não</button></div>`
      : `
      <div class="enc-topo"><span>📋 Encomenda de <b>${esc(o.cliente)}</b></span><span class="enc-tempo">⏱ ${restante}</span></div>
      <div class="meta-trilho"><i style="width:${(100 * o.feitos / meta).toFixed(1)}%"></i></div>
      <div class="enc-sub">${o.feitos}/${meta} ${esc(o.itens)}${chuva ? ' (pedido reduzido pela chuva ☔)' : ''} · prêmio <b class="pos">${R$int(o.recompensa)}</b>${E.frenzyState(s).status === 'pronto' ? ' · dica: use o frenesi ⚡' : ''}</div>`;
    if (ultimo.encomenda !== html) { ultimo.encomenda = html; remendar(el, html); }
  }
  // Depois que a cena mostrou: avisa o resultado e tira a encomenda
  function fecharEncomenda() {
    const o = s.order;
    if (!o || o.status === 'oferta' || o.status === 'ativa') return;
    if (o.status === 'concluida') { aviso(`📦 Encomenda de ${o.cliente} entregue! +${R$int(o.recompensa)}`, 'ouro'); Som.tocar('vitoria'); pulsarCaixa(1); }
    else if (o.status === 'falhou') { aviso(`⌛ Não deu tempo: ${o.cliente} cancelou a encomenda.`); Som.tocar('falha'); }
    else if (o.status === 'expirada') aviso(`${o.cliente} encomendou em outro lugar.`);
    E.clearOrder(s);
    salvar();
  }

  // ---------- Bônus de dias seguidos ----------
  function mostrarBonusDiario() {
    const d = s.daily, n = C.bonusDiario.length, p = E.diaDoPresente(d.streak), base = (p.semana - 1) * n;
    const bolinhas = C.bonusDiario.map((_, i) => {
      const dia = i + 1, atual = p.dia;
      return `<div class="dia ${dia < atual ? 'feito' : dia === atual ? 'hoje' : ''}"><b>${base + dia}</b><span>${dia === n ? '🎁' : dia < atual ? '✓' : '🪙'}</span></div>`;
    }).join('');
    const semana = p.semana > 1 ? `<p class="semana-presente">Semana ${p.semana} · amanhã vale <b>+${C.bonusDiarioPorDia} min</b> de vendas</p>` : '';
    abrir('bonus', `
      <h3>${d.streak > 1 ? `🔥 ${d.streak} dias seguidos!` : '☀️ Bom dia, empreendedor!'}</h3>
      <p>${d.streak > 1 ? 'Você voltou mais um dia. O presente cresce a cada dia seguido.' : 'Volte amanhã para o presente crescer. Se pular um dia, recomeça.'}</p>
      ${semana}
      <div class="dias">${bolinhas}</div>
      <p class="resultado pos">+${R$int(d.bonusPendente)}</p>
      <button class="btn grande ouro" data-acao="bonus-diario">Pegar o presente</button>`);
  }

  // ---------- Missões ----------
  let abaMissoes = 'hoje';
  function desenharSemana() {
    const w = s.daily.semana, ms = (w && w.missions) || [];
    const travado = s.crisis || s.bankrupt;
    const todas = ms.length && ms.every((m) => m.claimed);
    return ms.map((m, i) => {
      const def = C.missoesSemana.tipos[m.tipo];
      const pr = E.weeklyProgress(s, m), mil = (v) => Number(v).toLocaleString('pt-BR');
      return `<div class="cartao missao ${m.claimed ? 'pega' : pr.pronto ? 'pronta' : ''}">
        <div class="info"><div class="titulo">${(m.meta === 1 && def.textoUm || def.texto).replace('{n}', mil(m.meta))}</div>
          <div class="meta-trilho"><i style="width:${(100 * pr.feito / pr.meta).toFixed(1)}%"></i></div>
          <div class="sub">${m.claimed ? '✓ Recompensa recebida' : `${mil(pr.feito)}/${mil(pr.meta)} · prêmio ${R$int(E.weeklyReward(s, m))}`}</div></div>
        ${!m.claimed && pr.pronto ? `<div class="acoes"><button class="btn ouro" data-acao="semanal" data-i="${i}" ${travado ? 'disabled' : ''}>Pegar</button></div>` : ''}
      </div>`;
    }).join('') + `<div class="cartao missao estrela-semana ${w && w.estrela ? 'pega' : todas ? 'pronta' : ''}">
        <div class="info"><div class="titulo">⭐ Feche as ${ms.length} da semana</div>
          <div class="sub">${w && w.estrela ? `✓ +${C.missoesSemana.estrelas} ⭐ recebida` : `Prêmio: +${C.missoesSemana.estrelas} ⭐ para os talentos`}</div></div>
        ${todas && !w.estrela ? `<div class="acoes"><button class="btn ouro" data-acao="semanal-estrela">Pegar ⭐</button></div>` : ''}
      </div><p class="dica">A semana vira na segunda-feira.</p>`;
  }
  function desenharMissoes() {
    const ms = s.daily.missions || [];
    const w = s.daily.semana, sem = (w && w.missions) || [];
    const prontasSemana = sem.filter((m) => !m.claimed && E.weeklyProgress(s, m).pronto).length + (sem.length && sem.every((m) => m.claimed) && !w.estrela ? 1 : 0);
    const abas = `<div class="abas-missoes"><button class="${abaMissoes === 'hoje' ? 'ativa' : ''}" data-acao="aba-missoes" data-aba="hoje">Hoje</button>`
      + `<button class="${abaMissoes === 'semana' ? 'ativa' : ''}" data-acao="aba-missoes" data-aba="semana">Semana${prontasSemana ? ' <i class="ponto"></i>' : ''}</button></div>`;
    if (abaMissoes === 'semana') {
      $('contMissoes').textContent = `${sem.filter((m) => m.claimed).length}/${sem.length}`;
      trocar('missoes', abas + desenharSemana());
      return;
    }
    $('contMissoes').textContent = `${ms.filter((m) => m.claimed).length}/${ms.length}`;
    const travado = s.crisis || s.bankrupt;
    trocar('missoes', abas + (ms.length ? ms.map((m, i) => {
      const def = C.missoes.tipos[m.tipo];
      const pr = E.missionProgress(s, m);
      const ehDinheiro = def.stat === 'totalEarned';
      const n = ehDinheiro ? R$int(m.meta) : m.meta;
      const feito = ehDinheiro ? `${R$int(pr.feito)} / ${R$int(pr.meta)}` : `${pr.feito}/${pr.meta}`;
      return `<div class="cartao missao ${m.claimed ? 'pega' : pr.pronto ? 'pronta' : ''}">
        <div class="info"><div class="titulo">${def.texto.replace('{n}', n)}</div>
          <div class="meta-trilho"><i style="width:${(100 * pr.feito / pr.meta).toFixed(1)}%"></i></div>
          <div class="sub">${m.claimed ? '✓ Recompensa recebida' : `${feito} · prêmio ${R$int(m.recompensa)}`}</div></div>
        ${!m.claimed && pr.pronto ? `<div class="acoes"><button class="btn ouro" data-acao="missao" data-i="${i}" ${travado ? 'disabled' : ''}>Pegar</button></div>` : ''}
      </div>`;
    }).join('') + `<p class="dica">Novas missões em ${duracao(Math.max(60000, E.nextMissionsAt(s) - Date.now()))}.</p>` : '<div class="vazio">As missões chegam ao abrir o jogo.</div>'));
  }

  // ---------- Poder da peça (botão ao lado do Frenesi) ----------
  // Sons de fundo: burburinho conforme os clientes na cena, chuva no evento Chuva, música opcional
  function tocarAmbiente() {
    const e = E.eventActive(s), h = new Date().getHours(), parado = !!s.crisis || s.bankrupt;
    Som.ambiente({ clientes: cena.clientes ? cena.clientes.length : 0, chuva: !!e && e.type === 'chuva', ativo: !parado });
    Som.musica(s.settings.musica && !parado, { noite: h >= 19 || h < 6, frenesi: E.frenzyActive(s) });
  }
  // Botão rápido: a evolução que mais rende pelo preço, sem descer a tela
  // Compra o que o botão mostrava quando foi apertado, mesmo que a sugestão mude antes de soltar.
  // Só o aperto que vem colado na troca (toque duplo sem querer) não compra a sugestão seguinte.
  const RAPIDO_TOQUE_DUPLO = 150;
  let rapidoTrocouEm = 0, rapidoAperto = null;
  $('btnRapido').addEventListener('pointerdown', () => {
    rapidoAperto = { k: $('btnRapido').dataset.k, cedo: Date.now() - rapidoTrocouEm < RAPIDO_TOQUE_DUPLO };
  });
  $('btnRapido').addEventListener('keydown', () => { rapidoAperto = null; });
  function desenharBotaoRapido() {
    const b = $('btnRapido'), r = E.bestUpgrade(s);
    $('rapidoLinha').hidden = !r;
    if (!r) return;
    const barato = s.settings.rapidoModo === 'barato', bm = $('btnRapidoModo');
    const htmlModo = barato ? '💲<small>barato</small>' : '⭐<small>melhor</small>';
    trocar('btnRapidoModo', htmlModo); // trocar: muda o texto sem recriar o que está sob o dedo ou o mouse (senão o clique se perde)
    bm.hidden = !!r.tudoMax;
    let html, k = '', apagado = false;
    if (r.tudoMax) { html = '<span class="nome">✅ Tudo no máximo</span>'; apagado = true; }
    else {
      k = r.key;
      // O preço nunca some: o nome encolhe com reticências, o preço não
      html = `<span class="nome">⬆️ ${ICONES_MELHORIA[k] || ''} ${esc(C.melhorias[k].nome)} ${r.nivel > C.melhorias[k].nivelMaximo ? '⭐' + (r.nivel - C.melhorias[k].nivelMaximo) : 'nv ' + r.nivel}</span><span class="preco">${r.pode ? R$int(r.custo) : 'faltam ' + R$int(r.falta)}</span>`;
      apagado = !r.pode;
    }
    if (b.dataset.k !== k || b.dataset.nivel !== String(r.nivel)) rapidoTrocouEm = Date.now();
    trocar('btnRapido', html);
    b.dataset.k = k; b.dataset.nivel = String(r.nivel);
    b.disabled = !!r.tudoMax;
    b.classList.toggle('apagado', apagado);
  }
  function desenharBotaoPeca(fr) {
    const p = E.pieceOf(s), bp = $('btnPeca');
    bp.hidden = !p;
    $('poderes').classList.toggle('dois', !!p);
    if (!p) return;
    const st = E.pieceState(s).poder, parado = !!s.crisis || s.bankrupt;
    bp.className = 'frenesi-btn peca-btn ' + st.status;
    bp.disabled = st.status !== 'pronto' || parado;
    $('pecaTxt').textContent = st.status === 'ativo' ? `${p.poder.icone} ${p.poder.nome} ${mmss(st.restanteMs)}`
      : st.status === 'recarregando' ? `${p.poder.icone} ${p.poder.nome} · ${mmss(st.restanteMs)}`
      : parado ? `${p.poder.icone} Indisponível na crise`
      : `${p.poder.icone} ${p.poder.nome} · ${mmss(p.poder.duracaoSeg * 1000)}`;
    $('pecaBarra').style.width = st.status === 'pronto' ? '100%'
      : st.status === 'ativo' ? (100 * st.restanteMs / st.totalMs) + '%'
      : (100 * (1 - st.restanteMs / st.totalMs)) + '%';
    if (fr && $('poderes').classList.contains('dois')) { // texto curto do Frenesi quando divide a linha
      $('frenesiTxt').textContent = fr.status === 'ativo' ? `⚡ FRENESI! ${mmss(fr.restanteMs)}`
        : fr.status === 'recarregando' ? `⚡ Frenesi · ${mmss(fr.restanteMs)}`
        : parado ? '⚡ Indisponível na crise' : '⚡ Frenesi de vendas';
    }
  }
  // Explicação da peça na primeira vez em cada ramo
  function explicarPeca() {
    const p = E.pieceOf(s);
    if (!p || janelaAtual || !s.tutorialDone || novatoEspera(120)) return;
    const vistas = s.settings.pecasVistas || (s.settings.pecasVistas = {});
    if (vistas[s.ramo]) return;
    vistas[s.ramo] = 1; salvar();
    abrir('peca', `<h3>${p.icone} ${p.nome}</h3>
      <div class="novidade"><b>👆 Toque quando ela pedir</b><span>Quando aparecer "${p.frasePedido}", toque na peça: ${window.FAQ.efeitoToque(p.toque.bonus, p)}. Se não tocar, nada muda.</span></div>
      <div class="novidade"><b>${p.poder.icone} ${p.poder.nome}</b><span>O botão verde, ao lado do Frenesi, liga o poder da peça por ${mmss(p.poder.duracaoSeg * 1000)}. Depois ele recarrega.</span></div>
      <button class="btn grande" data-acao="fechar">Entendi!</button>`, { classe: 'novidades' });
  }

  // Loja de roupas num dia de data real: avisa uma vez por dia
  function avisoDataReal() {
    if ((s.ramo !== 'roupas' && s.ramo !== 'floricultura') || s.crisis || s.bankrupt) return;
    const data = s.ramo === 'floricultura' ? E.realFlowerDate(new Date()) : E.realSpecialDate(new Date());
    if (!data || s.settings.avisoDataReal === hoje()) return;
    s.settings.avisoDataReal = hoje(); salvar();
    aviso(`🎁 Hoje é ${data}! Datas especiais em dobro`, 'ouro');
  }

  // ---------- Evento ativo ----------
  // Faixa do Natal: fica à parte, porque o bônus soma com os eventos da loja
  function desenharNatal() {
    const on = E.temaNatal(new Date(s.lastTick)) && !s.crisis && !s.bankrupt, el = $('natalAtivo');
    el.hidden = !on;
    if (!on) return;
    const h = Math.ceil(E.natalAcabaEm(s.lastTick) / 3600000);
    const txt = `🎄 Natal: +${pct(C.temaNatal.clientesEVendas - 1)} de clientes e vendas ·\u00a0${h > 24 ? `${Math.floor(h / 24)}d\u00a0${h % 24}h` : `${h}h`}`;
    if (el.textContent !== txt) el.textContent = txt;
  }
  function desenharEvento() {
    desenharNatal();
    const e = E.eventActive(s);
    const el = $('eventoAtivo');
    const pico = !e && !s.crisis && !s.bankrupt && E.isPeakHour(s);
    el.hidden = !e && !pico;
    if (pico) {
      el.className = 'evento-ativo ev-pico';
      delete el.dataset.acao;
      const faixa = E.ramoHourBand(s);
      el.textContent = `${faixa.de >= 17 || faixa.de < 5 ? '🌙' : '☀️'} Horário de pico! ${String(faixa.x).replace('.', ',')}× clientes até ${faixa.ate % 24}h`;
      return;
    }
    if (!e) return;
    const ev = C.eventos.tipos[e.type];
    el.className = 'evento-ativo ev-' + e.type;
    if (C.eventos.tipos[e.type].minigame) el.dataset.acao = 'entrega'; else delete el.dataset.acao;
    el.textContent = `${ev.icone} ${e.nome || ev.nome} · ${e.real ? e.real + ': em dobro!' : descricaoEvento(e.type)} · ${mmss(e.until - s.lastTick)}`;
  }

  // ---------- Meta da loja ----------
  function desenharMeta() {
    const g = E.goal(s), p = E.goalProgress(s), pode = E.canSell(s);
    $('metaTitulo').textContent = pode ? '🏆 Meta batida!' : `🎯 Meta da loja nº ${s.run}: faturar ${R$int(g)}`;
    $('metaPct').textContent = Math.floor(p * 100 + 1e-9) + '%'; // só chega a 100% quando bate de verdade
    const larg = (p * 100).toFixed(1) + '%'; // só mexe quando dá para ver: cada mudança repinta os cartões de baixo
    if ($('metaBarra').style.width !== larg) $('metaBarra').style.width = larg;
    $('meta').classList.toggle('batida', pode);
    $('metaSub').textContent = pode
      ? 'Venda quando quiser: ganha ⭐ e abre uma loja maior. Ou continue faturando aqui.'
      : `Faturado nesta loja: ${R$int(s.earnedThisRun)}. Ao bater a meta, venda a loja e ganhe ${C.metas.estrelasPorVenda} estrelas ⭐.`;
    $('btnVender').hidden = !pode;
  }

  function mostrarMeta() {
    if (!E.canSell(s)) return;
    const proxima = E.goalForWins((s.wins || 0) + 1, true);
    abrir('meta', `
      <h3>🏆 Meta batida!</h3>
      <p>A loja nº ${s.run} faturou <b>${R$int(s.earnedThisRun)}</b>. Você conseguiu!</p>
      <div class="resumo">
        <div><span>Vender agora rende</span><span class="pos">+${C.metas.estrelasPorVenda} ⭐</span></div>
        <div><span>Estrelas compram</span><span class="pos">talentos para sempre</span></div>
        <div><span>Próxima meta</span><span>${R$int(proxima)}</span></div>
        <div><span>Tamanho do próximo ponto</span><span class="pos">${tamanhoTxt(E.sizeForWins((s.wins || 0) + 1))} <small>(a 1ª loja é ×1)</small></span></div>
        <div><span>Esta loja vira filial</span><span class="pos">+${R$(E.baseSalesPerMin(s) * C.rede.fracao)}/min</span></div>
      </div>
      <p class="dica" style="margin:0">Ao vender, você abre uma loja nova do zero e mantém o nome, estrelas, talentos, resistências e conquistas.</p>
      ${s.order && s.order.status === 'ativa' ? `<p class="dica" style="margin:0">⚠️ A encomenda de ${esc(s.order.cliente)} (${s.order.feitos}/${E.orderMeta(s, s.order)}) fica para trás e o prêmio se perde. Termine antes de vender!</p>` : ''}
      ${avisoDividasVenda()}
      <p><b>Vender e abrir:</b></p>
      ${botoesRamo('vender', 1)}
      <button class="btn grande claro" data-acao="nome" data-volta="meta">✏️ Trocar o nome da loja</button>
      <button class="btn grande claro" data-acao="fechar">Continuar nesta loja</button>`);
  }

  // Dívidas não somem na venda: avisa e sugere quitar antes
  function avisoDividasVenda() {
    const d = E.dividasPendentes(s);
    if (!d.itens.length) return '';
    const nomes = { divida: '🏦 Dívida no banco', aVista: '⏳ Empréstimo à vista', agiota: '🕶️ Agiota' };
    const tem = (t) => d.itens.some((i) => i.tipo === t);
    return `<div class="resumo divida-venda">
        <p>⚠️ <b>Você ainda deve.</b> A dívida não some com a venda: ela vai junto para a loja nova${tem('agiota') ? ', e os juros do agiota continuam subindo' : ''}. O melhor é quitar antes de vender.</p>
        ${d.itens.map((i) => `<div><span>${nomes[i.tipo]}</span><span class="neg">${R$int(i.valor)}</span></div>`).join('')}
        <div><span>Total</span><span class="neg">${R$int(d.total)}</span></div>
      </div>
      <div class="linha-btn">${tem('divida') || tem('aVista') ? '<button class="btn ouro" data-acao="banco">🏦 Pagar o banco</button>' : ''}${tem('agiota') ? '<button class="btn ouro" data-acao="agiota">🕶️ Pagar o agiota</button>' : ''}</div>`;
  }

  // ---------- Ramos ----------
  function botoesRamo(acao, winsExtra) {
    const hist = E.historicoRamos(s);
    const etiqueta = (k) => {
      const n = hist[k] || 0;
      const partes = [];
      if (k === s.ramo) partes.push('<span class="ramo-tag atual">📍 Aberta agora</span>');
      if (n) partes.push(`<span class="ramo-tag vendida">✅ Vendeu ${n === 1 ? '1 vez' : n + ' vezes'}</span>`);
      if (!n && k !== s.ramo) partes.push('<span class="ramo-tag nova">🆕 Nunca abriu</span>');
      return `<span class="ramo-tags">${partes.join('')}</span>`;
    };
    return Object.entries(C.ramos).sort((a, b) => a[1].lojasVendidasParaLiberar - b[1].lojasVendidasParaLiberar).map(([k, r]) => { // na ordem em que liberam
      const livre = E.ramoLiberado(s, k, winsExtra);
      const faltam = r.lojasVendidasParaLiberar - (s.wins || 0) - winsExtra;
      return `<button class="ramo-opcao ${livre ? '' : 'trancado'} ${k === s.ramo ? 'atual' : ''}" data-acao="${acao}" data-ramo="${k}" ${livre ? '' : 'disabled'}>
        <span class="ri">${livre ? r.icone : '🔒'}</span>
        <span class="rt"><b>${r.nome}</b><small>${livre ? r.descricao : `Venda mais ${faltam} ${plural(faltam, 'loja')} para liberar`}</small>${livre ? etiqueta(k) : ''}</span>
      </button>`;
    }).join('');
  }
  const tamanhoTxt = (t) => '×' + (Math.round(t * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const nomeNegocio = () => `${(C.ramos[s.ramo] || C.ramos.loja).nome} nº ${s.run}`;
  const nomeCompleto = () => (s.nomeLoja ? `${s.nomeLoja} · ` : '') + nomeNegocio();

  // ---------- Equipe ----------
  function desenharEquipe() {
    const ks = Object.keys(C.funcionarios);
    $('contEquipe').textContent = `${E.staffCount(s)}/${ks.filter((k) => (s.wins || 0) >= (C.funcionarios[k].libera || 0)).length}`;
    trocar('equipe', ks.map((k) => {
      const f = C.funcionarios[k], tem = !!s.staff[k];
      if (k === 'gerente') return cartaoGerente(f, tem);
      if (tem && E.staffInfo(s, k)) return cartaoMembro(k, f);
      return `<div class="cartao ${tem ? 'contratado' : ''}">
        <div class="emoji">${f.icone}</div>
        <div class="info"><div class="titulo">${f.nome}${tem ? ' <small class="pos">✓ na equipe</small>' : ''}</div>
          <div class="sub">${f.descricao} · salário ${R$(f.salarioPorMinuto * Math.max(0.2, 1 - E.bonus(s, 'salarioMenor')) * Math.pow(E.storeSize(s), C.despesa.aluguelExpoente))}/min</div></div>
        <div class="acoes">${tem
          ? `<button class="btn claro" data-acao="dispensar" data-k="${k}">Dispensar</button>`
          : `<button class="btn" data-acao="contratar" data-k="${k}" ${E.canHire(s, k) ? '' : 'disabled'}>${R$int(E.hireCost(s, k))}</button>`}</div>
      </div>`;
    }).join(''));
  }

  // Contratado: nível, experiência e energia
  function cartaoMembro(k, f) {
    const i = E.staffInfo(s, k), pct = (v) => String(Math.round(v * 1000) / 10).replace('.', ',') + '%';
    const faz = k === 'caixa' ? `+${pct(f.maisClientes * i.rende)} de clientes`
      : k === 'vendedor' ? `Clientes gastam +${pct(f.gastoClientes * i.rende)}`
      : `+${pct(f.bonusVendas * i.rende)} de vendas automáticas${i.repoe > 1 ? ` · repõe ${pct(i.repoe - 1)} mais rápido` : i.repoe < 1 ? ' · repõe devagar' : ''}`;
    const xp = Math.floor(i.progresso * 100), en = Math.round(i.energia * 100);
    return `<div class="cartao contratado membro">
      <div class="emoji">${f.icone}</div>
      <div class="info"><div class="titulo">${f.nome} <small class="nv">Nv ${i.nivel} ${'★'.repeat(i.nivel)}${'☆'.repeat(i.max - i.nivel)}</small></div>
        <div class="sub">${i.cansado ? `<b class="neg">🥱 ${k === 'vendedor' ? 'Cansada' : 'Cansado'}, rende metade</b> · ` : ''}${faz} · salário ${R$(f.salarioPorMinuto * Math.max(0.2, 1 - E.bonus(s, 'salarioMenor')) * Math.pow(E.storeSize(s), C.despesa.aluguelExpoente))}/min</div></div>
      <div class="eq-barras"><div class="eq-linha"><span>⭐ Experiência</span><div class="eq-trilho"><i style="width:${xp}%"></i></div><b>${i.nivel >= i.max ? 'máx' : xp + '%'}</b></div>
        <div class="eq-linha"><span>🔋 Energia</span><div class="eq-trilho energia ${i.cansado ? 'baixa' : ''}"><i style="width:${en}%"></i></div><b>${en}%</b></div></div>
      <div class="acoes"><button class="btn ouro" data-acao="cafe" data-k="${k}" ${i.podeCafe ? '' : 'disabled'}>☕ ${i.cafeEmMs > 0 ? Math.ceil(i.cafeEmMs / 60000) + ' min' : 'Cafezinho'}</button>
        <button class="btn claro" data-acao="dispensar" data-k="${k}">Dispensar</button></div>
    </div>`;
  }
  // Subiu de nível com o jogo aberto: aviso e estrela na cena (save trocado ou loja nova não contam)
  let niveisVistos = null;
  function avisarNiveis() {
    const agora = {};
    for (const k of C.equipe.quem) { const i = E.staffInfo(s, k); if (i) agora[k] = i.nivel; }
    if (niveisVistos && niveisVistos.save === s) for (const k in agora) {
      if (!(agora[k] > niveisVistos.n[k])) continue;
      cena.subiuNivel(k); Som.tocar('melhoria');
      aviso(`⭐ ${C.funcionarios[k].nome} subiu para o nível ${agora[k]}!`, 'ouro');
    }
    niveisVistos = { save: s, n: agora };
  }

  // Gerente: trava até a 2ª loja; mostra a chance e o treino (só desta loja)
  function cartaoGerente(f, tem) {
    if ((s.wins || 0) < (f.libera || 0)) {
      return `<div class="cartao travado"><div class="emoji">${f.icone}</div>
        <div class="info"><div class="titulo">${f.nome}</div><div class="sub">🔒 Libera quando você vender a 1ª loja. ${f.descricao}.</div></div></div>`;
    }
    const salario = R$(f.salarioPorMinuto * Math.max(0.2, 1 - E.bonus(s, 'salarioMenor')) * Math.pow(E.storeSize(s), C.despesa.aluguelExpoente));
    const preco = E.treinoCost(s);
    return `<div class="cartao gerente ${tem ? 'contratado' : ''}">
      <div class="emoji">${f.icone}</div>
      <div class="info"><div class="titulo">${f.nome}${tem ? ' <small class="pos">✓ na equipe</small>' : ''}</div>
        <div class="sub">${f.descricao}: negocia (−${Math.round(C.gerente.desconto * 100)}%) ou paga cheio, e nunca deixa boleto protestar · salário ${salario}/min</div>
        <div class="sub chance-gerente">🎓 Chance de negociar: <b>${Math.round(E.gerenteChance(s) * 100)}%</b>${preco == null ? ' (treino completo)' : ''}</div></div>
      <div class="acoes acoes-col">${tem
        ? `<button class="btn claro" data-acao="dispensar" data-k="gerente">Dispensar</button>`
        : `<button class="btn" data-acao="contratar" data-k="gerente" ${E.canHire(s, 'gerente') ? '' : 'disabled'}>${R$int(E.hireCost(s, 'gerente'))}</button>`}
        ${preco == null ? '' : `<button class="btn ouro" data-acao="treinar" ${E.canTrain(s) ? '' : 'disabled'}>🎓 ${R$int(preco)}</button>`}</div>
    </div>`;
  }

  // ---------- Estatísticas ----------
  function tabelaEstatisticas() {
    const st = s.stats;
    const linhas = [
      ['💰 Faturamento total', R$int(st.totalEarned || 0)],
      ['🧍 Clientes atendidos', st.customers || 0],
      ['👑 Clientes VIP', st.vips || 0],
      ['💎 Maior compra VIP', R$(st.biggestVip || 0)],
      ['⚡ Frenesis usados', st.frenzies || 0],
      ['📋 Problemas resolvidos', st.problemsResolved || 0],
      ['🎯 Negociações perfeitas', st.perfects || 0],
      ['🥊 Rivais vencidos', st.rivaisVencidos || 0],
      ['💪 Crises superadas', st.crisesSurvived || 0],
      ['💥 Falências', st.bankruptcies || 0],
      ['🏪 Lojas abertas', s.run],
      ['🏆 Lojas vendidas', s.wins || 0],
      ['📦 Encomendas entregues', st.orders || 0],
      ['📅 Dias jogados', st.daysPlayed || 0],
      ['📲 Vezes que abriu o jogo', st.sessions || 0],
      ['⏱️ Tempo com o jogo aberto', duracao(st.playMs || 0)],
      ['⭐ Estrelas', `${s.stars || 0} (${E.starsAvailable(s)} para gastar)`],
    ];
    return `<div class="resumo stats">${linhas.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
  }

  // ---------- Tutorial ----------
  const PASSOS = [
    ['caixa', 'loja', 'Este é o <b>caixa</b> da sua loja. Ele sobe sozinho com as vendas, até com o jogo fechado.'],
    ['rapidoLinha', 'loja', 'Este botão <b>evolui a loja</b> com 1 toque. Loja melhor vende mais.'],
    ['meta', 'loja', 'Bata a <b>meta</b>, venda a loja, ganhe <b>estrelas ⭐</b> e abra uma maior. Boa sorte! 🍀'],
  ];
  let passo = -1;
  function iniciarTutorial() { tutorialDesde = Date.now(); passo = -1; $('tutorial').hidden = false; passoTutorial(+1); }
  function passoTutorial(d) {
    passo += d;
    if (passo >= PASSOS.length) return terminarTutorial();
    const [id, aba, txt] = PASSOS[passo];
    if (abaAtual !== aba) irAba(aba);
    const alvo = $(id);
    $('tutTexto').innerHTML = txt + (passo === 0 && !s.tutorialDone ? '<br><small class="tut-aviso">📊 Contamos as visitas sem identificar ninguém. Dá para desligar em Ajustes. <a href="privacidade.html" target="_blank" rel="noopener">Saiba mais</a></small>' : '');
    $('tutPasso').textContent = `${passo + 1} de ${PASSOS.length}`;
    $('tutProximo').textContent = passo === PASSOS.length - 1 ? 'Começar!' : 'Próximo';
    if (id !== 'caixa') alvo.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => posicionarTutorial(alvo), 380);
    setTimeout(() => { if (PASSOS[passo] && PASSOS[passo][0] === id) posicionarTutorial(alvo); }, 900);
  }
  function posicionarTutorial(alvo) {
    const r = alvo.getBoundingClientRect(), m = 8;
    const b = $('tutBuraco');
    b.style.left = (r.left - m) + 'px'; b.style.top = (r.top - m) + 'px';
    b.style.width = (r.width + 2 * m) + 'px'; b.style.height = (r.height + 2 * m) + 'px';
    const balao = $('tutBalao');
    const embaixo = r.bottom + 14 + 170 < window.innerHeight;
    balao.style.top = embaixo ? (r.bottom + m + 10) + 'px' : '';
    balao.style.bottom = embaixo ? '' : (window.innerHeight - r.top + m + 10) + 'px';
  }
  function terminarTutorial() {
    $('tutorial').hidden = true;
    passo = -1;
    s.tutorialDone = true;
    s.settings.novidades = NOVIDADES; // jogador novo não precisa das novidades
    novatoDesde = performance.now();
    salvar();
    window.scrollTo(0, 0); // o letreiro com o nome novo fica à vista
    verificarEstado();
  }

  // ---------- Primeiros passos (7.8) ----------
  // Quem nunca jogou: o presente e a explicação da vitrine esperam, para não empilhar janelas no começo
  let novatoDesde = null;
  function novatoEspera(seg) {
    if (s.primeiros == null || (s.stats.daysPlayed || 0) > 1) return false;
    if (novatoDesde == null) novatoDesde = performance.now();
    return performance.now() - novatoDesde < seg * 1000;
  }
  function primeirosPassos() {
    if (s.primeiros != null && s.tutorialDone && s.nomeLoja && !janelaAtual) {
      const r = E.avancarPrimeiros(s);
      if (r) {
        Som.tocar('sucesso'); cena.moeda(false, 5); pulsarCaixa(1);
        aviso(`🌱 ${r.texto}: +${R$int(r.premio)}`, 'ouro');
        if (r.fim) { cena.festa('🎓'); aviso('🎓 Loja no caminho certo! Agora siga as missões em ⭐ Progresso.', 'ouro'); }
        salvar();
      }
    }
    const m = s.tutorialDone ? E.primeiroPasso(s) : null;
    const dica = m && m.espera && !s.problems.length ? m.espera : m && m.dica;
    trocar('primeirosPassos', m ? `<div class="primeiros"><div class="meta-topo"><span>🌱 ${m.texto}</span><b>+${R$int(m.premio)}</b></div>
      <div class="meta-trilho"><i style="width:${(100 * m.feito / m.meta).toFixed(1)}%"></i></div>
      <div class="meta-sub">${m.meta > 1 ? `<b>${m.feito}/${m.meta}</b> · ` : ''}${dica} <span class="primeiros-n">Passo ${m.n} de ${m.de}</span></div></div>` : '');
  }

  // ---------- Minigame ----------
  let mg = null;
  function abrirMinigame(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p) return;
    const cheio = E.problemCost(s, p, 0);
    abrir('minigame', `
      <h3>Negociar o boleto</h3>
      <p>Boleto de <b>${R$int(p.amount)}</b> com <b>${R$int(cheio.punishment)}</b> de juros.
      Toque quando o ponteiro estiver no centro verde. Quanto mais perto, menos juros.</p>
      <div class="trilho" id="trilho"><div class="alvo"></div><div class="ponteiro" id="ponteiro"></div></div>
      <div class="legenda"><span>juros cheios</span><span>sem juros</span><span>juros cheios</span></div>
      <p class="resultado" id="mgResultado"></p>
      <button class="btn grande laranja" id="mgBotao" data-acao="mg-tocar">Fechar acordo!</button>
      <button class="btn grande claro" data-acao="fechar">Desistir</button>`);
    mg = { id, inicio: performance.now(), pos: 0, parado: false, raf: 0 };
    const anima = (t) => {
      if (!mg || mg.parado) return;
      const fase = ((t - mg.inicio) / 1000) * C.minigame.voltasPorSegundo; // voltas
      const tri = 1 - 4 * Math.abs((fase % 1) - 0.5); // -1..1 (onda triangular)
      mg.pos = tri;
      const el = $('ponteiro');
      if (el) el.style.left = (50 + tri * 50) + '%';
      mg.raf = requestAnimationFrame(anima);
    };
    mg.raf = requestAnimationFrame(anima);
    // tocar na barra também vale
    $('trilho').addEventListener('pointerdown', () => tocarMinigame());
  }
  let jogo = null; // minigames novos
  function pararMinigame() {
    if (mg) { cancelAnimationFrame(mg.raf); mg = null; }
    if (jogo) { jogo.timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); jogo = null; }
  }

  // Termina um minigame de problema: aplica o desconto e mostra o resultado
  function concluirProblema(id, r, textoBom, textoRuim) {
    const p = s.problems.find((x) => x.id === id);
    const c = p ? E.resolveProblem(s, id, r.discount) : null;
    Som.tocar(r.perfect ? 'vip' : r.discount > 0 ? 'sucesso' : 'falha');
    if (r.perfect) cena.festa('🎯');
    if (c) cena.evento('pagar', { tipo: p.type, valor: c.total });
    $('jogoArea').innerHTML = `<p class="resultado ${r.discount > 0 ? 'pos' : 'neg'}">${r.discount > 0 ? textoBom.replace('{d}', pct(r.discount)) : textoRuim}</p>
      <button class="btn grande" data-acao="fechar">Pago: ${R$int(c ? c.total : 0)} · continuar</button>`;
    depoisDeAcao();
  }

  // ----- Cliente que não paga: escolher como cobrar (5a) -----
  function abrirCalote(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p || p.cobrador) return;
    const g = C.minigames.cobranca, cc = C.calote.cobrador, sat = C.calote.satisfacao;
    const cheio = E.problemCost(s, p, 0).total;
    const comMini = E.problemCost(s, p, Math.min(g.tetoComBonus, g.descontoMaximo + E.bonus(s, 'descontoExtra'))).total;
    const comCobrador = E.problemCost(s, p, (cc.recupera[0] + cc.recupera[1]) / 2 * (1 - cc.comissao)).total;
    const ganho = p.amount * sat.ganho, perda = cheio + p.amount * sat.multa;
    abrir('minigame', `
      <h3>🙅 Cliente que não paga</h3>
      <p>Ele deve <b>${R$int(cheio)}</b>. Como você quer cobrar?</p>
      <div class="cartao acao-crise"><div class="emoji">🙋</div>
        <div class="info"><div class="titulo">Você mesmo</div><div class="sub">Toques rápidos por ${g.segundos} s. Jogando bem, perde só <b>${R$int(comMini)}</b>.</div></div>
        <div class="acoes"><button class="btn laranja" data-acao="calote-mini" data-id="${id}">Cobrar</button></div></div>
      <div class="cartao acao-crise"><div class="emoji">🕴️</div>
        <div class="info"><div class="titulo">Cobrador</div><div class="sub">Volta em ${cc.minutos} min, mesmo com o jogo fechado. Fica com ${pct(cc.comissao)}: perda de uns <b>${R$int(comCobrador)}</b>.</div></div>
        <div class="acoes"><button class="btn" data-acao="calote-cobrador" data-id="${id}">Chamar</button></div></div>
      <div class="cartao acao-crise"><div class="emoji">😤</div>
        <div class="info"><div class="titulo">Tirar satisfação</div><div class="sub">${pct(sat.chance)} de chance: recebe tudo <b class="pos">+${R$int(ganho)}</b>. Se der ruim: <b class="neg">−${R$int(perda)}</b> e clientes com medo por ${sat.penalidade.minutos} min.</div></div>
        <div class="acoes"><button class="btn vermelho" data-acao="calote-satisfacao" data-id="${id}">Arriscar</button></div></div>
      <button class="btn grande claro" data-acao="fechar">Depois</button>`);
  }

  // ----- Banco (5a) -----
  let bancoUltimo = 0;
  const FAIXAS_SCORE = { limpo: ['🟢', 'Nome limpo'], atencao: ['🟡', 'Atenção'], sujo: ['🔴', 'Nome sujo'] };
  const faixaTxt = () => { const f = FAIXAS_SCORE[E.scoreFaixa(s)]; return `${f[0]} ${f[1]} · ${s.score}`; };
  const horasTxt = (ms) => (ms <= 0 ? 'agora' : ms < 3600e3 ? `${Math.ceil(ms / 60000)} min` : `${Math.floor(ms / 3600e3)}h${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}`);
  function abrirBanco() {
    const o = E.bankOffer(s);
    const partes = [];
    if (s.aVista) {
      partes.push(`<div class="cartao"><div class="emoji">⏳</div><div class="info"><div class="titulo">À vista: ${R$int(s.aVista.saldo)}</div>
        <div class="sub">Pague tudo em <b>${horasTxt(s.aVista.ate - Date.now())}</b>. Se o prazo estourar, o score cai muito e vira dívida com multa.</div></div>
        <div class="acoes"><button class="btn ouro" data-acao="banco-pagar-avista" ${s.cash >= s.aVista.saldo ? '' : 'disabled'}>Pagar</button></div></div>`);
    }
    if (s.divida > 0) {
      partes.push(`<div class="cartao"><div class="emoji">📉</div><div class="info"><div class="titulo">Dívida parcelada: ${R$int(s.divida)}</div>
        <div class="sub">Paga com parte das vendas. Quitar agora sai por <b>${R$int(E.quitarPreco(s))}</b> (desconto nos juros).</div></div>
        <div class="acoes"><button class="btn" data-acao="banco-quitar" ${s.cash >= E.quitarPreco(s) && !s.crisis ? '' : 'disabled'}>Quitar</button></div></div>`);
    }
    if (o.disponivel) {
      const v = Math.max(1, Math.round(o.limite / 2));
      partes.push(`<p>Quanto você quer? <b id="bancoValorTxt">${R$int(v)}</b> <small>(limite ${R$int(o.limite)})</small></p>
        <input type="range" id="bancoValor" class="banco-valor" min="1" max="${o.limite}" value="${v}" step="1">
        <button class="btn grande" data-acao="banco-pegar" data-forma="parcelado">Parcelado · juros ${pct(o.jurosParcelado)}<br><small id="bancoParc">devolve ${R$int(v * (1 + o.jurosParcelado))} com parte das vendas</small></button>
        <button class="btn grande ouro" data-acao="banco-pegar" data-forma="avista">À vista · juros ${pct(o.jurosAVista)}<br><small id="bancoAVista">devolve ${R$int(v * (1 + o.jurosAVista))} em até ${o.prazoHoras} h</small></button>`);
    } else partes.push(`<p class="resultado neg">🚫 ${esc(o.motivo)}</p>`);
    abrir('banco', `<h3>🏦 Banco</h3>
      <p>Seu score: <b>${faixaTxt()}</b>. Score melhor = limite maior e juros menores.</p>
      ${partes.join('')}
      <button class="btn grande claro" data-acao="fechar">Fechar</button>`);
    const r = $('bancoValor');
    if (r) r.addEventListener('input', () => {
      const x = Number(r.value);
      $('bancoValorTxt').textContent = R$int(x);
      $('bancoParc').textContent = `devolve ${R$int(x * (1 + o.jurosParcelado))} com parte das vendas`;
      $('bancoAVista').textContent = `devolve ${R$int(x * (1 + o.jurosAVista))} em até ${o.prazoHoras} h`;
    });
  }
  // ----- Agiota (5b): empresta até com nome sujo e na crise; juros sobem toda hora; não pagou, ele visita -----
  let agiotaUltimo = 0;
  const niveisTxt = (n) => n === 1 ? '1 nível' : `${n} níveis`;
  const horasVenda = (a) => String(Math.round(a.limiteMinutos / 6) / 10).replace('.', ',');
  // o que você deve se pagar logo e se esperar até a visita
  const agiotaDevolve = (a, v) => `em 1 h você deve ${R$int(v * (1 + a.jurosInicial + a.jurosPorHora))} · em ${a.visitaHoras} h, ${R$int(v * (1 + a.jurosInicial + a.jurosPorHora * a.visitaHoras))}`;
  function abrirAgiota() {
    const a = C.agiota, o = E.agiotaOffer(s);
    let corpo;
    if (s.agiota) {
      const saldo = E.agiotaSaldo(s), pode = s.cash >= saldo && !s.bankrupt;
      corpo = `<div class="cartao"><div class="emoji">💰</div><div class="info"><div class="titulo">Você deve ${R$int(saldo)}</div>
        <div class="sub">Pegou ${R$int(s.agiota.principal)}. Sobe ${pct(a.jurosPorHora)} por hora, mesmo com o jogo fechado.
        ${s.agiota.proximaVisita > Date.now() ? `Ele passa na loja em <b>${horasTxt(s.agiota.proximaVisita - Date.now())}</b>` : 'Ele está chegando'} e leva <b>${niveisTxt(E.agiotaLeva(s))}</b> da sua maior evolução.</div></div>
        <div class="acoes"><button class="btn ouro" data-acao="agiota-pagar" ${pode ? '' : 'disabled'}>Pagar</button></div></div>
        ${pode ? '' : '<p class="dica">Junte o dinheiro no caixa para pagar tudo de uma vez.</p>'}`;
    } else if (o.disponivel) {
      const v = Math.max(1, Math.round(o.limite / 2));
      corpo = `<p>💰 <b>Dinheiro grande e rápido:</b> até ${horasVenda(a)} h de vendas de uma vez. Bom para comprar várias evoluções no começo da loja e pagar logo.</p>
        <p>Ele não olha o score e empresta até na crise. Mas cobra <b>${pct(a.jurosInicial)}</b> na hora e mais <b>${pct(a.jurosPorHora)} por hora</b>.
        Se não pagar em ${a.visitaHoras} h, ele <b>leva 1 nível da sua maior evolução</b> e espanta os clientes. Depois volta a cada ${a.repeteHoras} h e leva <b>${niveisTxt(a.niveisVisita[a.niveisVisita.length - 1])}</b> por vez.</p>
        <p>Quanto? <b id="agiotaValorTxt">${R$int(v)}</b> <small>(até ${R$int(o.limite)})</small></p>
        <input type="range" id="agiotaValor" class="banco-valor" min="1" max="${o.limite}" value="${v}" step="1">
        <button class="btn grande vermelho" data-acao="agiota-pegar">Pegar do agiota<br><small id="agiotaDevolve">${agiotaDevolve(a, v)}</small></button>`;
    } else corpo = `<p class="resultado neg">🚫 ${esc(o.motivo)}</p>`;
    abrir('banco', `<h3>🕶️ Agiota</h3>${corpo}
      <button class="btn grande claro" data-acao="fechar">${s.crisis ? 'Voltar' : 'Fechar'}</button>`);
    const r = $('agiotaValor');
    if (r) r.addEventListener('input', () => {
      const x = Number(r.value);
      $('agiotaValorTxt').textContent = R$int(x);
      $('agiotaDevolve').textContent = agiotaDevolve(a, x);
    });
  }
  function desenharBanco() {
    $('faixaBanco').textContent = faixaTxt();
    const linhas = [];
    if (s.aVista) linhas.push(`⏳ À vista: ${R$int(s.aVista.saldo)} · vence em ${horasTxt(s.aVista.ate - Date.now())}`);
    if (s.divida > 0) linhas.push(`📉 Dívida: ${R$int(s.divida)}`);
    const o = E.bankOffer(s);
    if (!linhas.length) linhas.push(o.disponivel ? `Limite de até ${R$int(o.limite)}` : o.motivo);
    const ag = s.agiota ? `Você deve ${R$int(E.agiotaSaldo(s))} · ${s.agiota.proximaVisita > Date.now() ? `visita em ${horasTxt(s.agiota.proximaVisita - Date.now())}` : 'chegando!'}`
      : `Empresta até ${R$int(E.agiotaOffer(s).limite)}, até com nome sujo. Os juros sobem toda hora`;
    trocar('banco', `<div class="cartao"><div class="emoji">🏦</div><div class="info"><div class="titulo">Empréstimo</div>
      <div class="sub">${linhas.map(esc).join('<br>')}</div></div>
      <div class="acoes"><button class="btn claro" data-acao="banco" ${s.bankrupt ? 'disabled' : ''}>Abrir</button></div></div>
      <div class="cartao ${s.agiota ? 'alerta' : ''}"><div class="emoji">🕶️</div><div class="info"><div class="titulo">Agiota</div>
      <div class="sub">${esc(ag)}</div></div>
      <div class="acoes"><button class="btn ${s.agiota ? 'ouro' : 'claro'}" data-acao="agiota" ${s.bankrupt ? 'disabled' : ''}>${s.agiota ? 'Pagar' : 'Abrir'}</button></div></div>`);
  }
  function desenharScore() {
    const f = E.scoreFaixa(s), F = C.credito.faixas;
    trocar('score', `<div class="score-medidor ${f}"><div class="score-topo"><b>${FAIXAS_SCORE[f][0]} ${FAIXAS_SCORE[f][1]}</b><b>${s.score} / 1000</b></div>
      <div class="score-trilho"><i style="width:${s.score / 10}%"></i><span style="left:${F.sujo / 10}%"></span><span style="left:${F.limpo / 10}%"></span></div></div>
      <p class="dica" style="margin:6px 0 0">Sobe pagando boleto (mais se for logo), quitando empréstimo e a cada hora jogada sem nada protestado. Cai com boleto protestado e empréstimo à vista fora do prazo. É o seu nome: continua nas lojas novas.</p>`);
  }
  // Aviso quando o score muda de faixa (uma vez por mudança)
  function avisarScore() {
    const u = s.scoreUltimo;
    if (!u || u.avisado) return;
    u.avisado = true;
    if (u.faixa !== u.faixaAntes) {
      const f = FAIXAS_SCORE[u.faixa];
      aviso(`${f[0]} Score: ${f[1]} (${s.score})${u.faixa === 'sujo' ? ' · o banco não empresta' : ''}`, u.delta > 0 ? 'ouro' : '');
      salvar();
    }
  }

  // ----- Cliente que não paga: toques rápidos -----
  function abrirCobranca(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p) return;
    const g = C.minigames.cobranca;
    abrir('minigame', `
      <h3>📞 Cobrar o cliente</h3>
      <p>O cliente deve <b>${R$int(E.problemCost(s, p).total)}</b>. Toque no botão o mais rápido que puder por ${g.segundos} segundos. Quanto mais insistir, mais ele paga.</p>
      <div id="jogoArea">
        <div class="cliente-devedor" id="devedor">🙅</div>
        <div class="meta-trilho grosso"><i id="cobrBarra"></i></div>
        <div class="legenda"><span id="cobrTempo">${g.segundos},0s</span><span id="cobrToques">0 toques</span></div>
        <button class="btn grande laranja botao-gigante" id="botaoCobrar">Cobrar! 📞</button>
        <button class="btn grande claro" data-acao="fechar">Desistir</button>
      </div>`);
    jogo = { tipo: 'cobranca', id, toques: 0, inicio: 0, timers: [] };
    // Conta no toque (cada dedo vale um), sem esperar o "clique" do navegador, e sem deixar virar zoom
    $('botaoCobrar').addEventListener('pointerdown', (ev) => { ev.preventDefault(); toqueCobranca(); });
  }
  function toqueCobranca() {
    if (!jogo || jogo.tipo !== 'cobranca' || jogo.fim) return;
    const g = C.minigames.cobranca;
    if (!jogo.inicio) {
      jogo.inicio = performance.now();
      jogo.timers.push(setInterval(() => {
        const rest = Math.max(0, g.segundos - (performance.now() - jogo.inicio) / 1000);
        $('cobrTempo').textContent = rest.toFixed(1).replace('.', ',') + 's';
        if (rest <= 0) fimCobranca();
      }, 100));
    }
    jogo.toques++;
    const f = Math.min(1, jogo.toques / g.toquesParaMaximo);
    $('cobrBarra').style.width = (f * 100) + '%';
    $('cobrToques').textContent = `${jogo.toques} toques`;
    $('devedor').textContent = f < 0.3 ? '🙅' : f < 0.6 ? '😒' : f < 0.95 ? '😓' : '😅💸';
    $('devedor').classList.remove('balanca'); void $('devedor').offsetWidth; $('devedor').classList.add('balanca');
    Som.tocar('pop');
  }
  function fimCobranca() {
    const j = jogo;
    j.fim = true;
    j.timers.forEach((t) => clearInterval(t));
    const r = E.cobrancaResult(s, j.toques);
    jogo = null;
    concluirProblema(j.id, r, 'Ele pagou parte! Prejuízo {d} menor.', 'Ele não se convenceu. Prejuízo cheio.');
  }

  // ----- Concorrente: disputa na calçada -----
  // Clientes atravessam da esquerda (sua loja) para a direita (rival); tocar puxa o cliente para a sua porta.
  function abrirDisputa() {
    if (!E.rivalPodeDisputar(s, Date.now())) return;
    const d = E.rivalDificuldade(s);
    abrir('minigame', `
      <h3>🥊 Disputa com a ${esc(s.rival.nome)}</h3>
      <p>Os clientes vão passar na calçada. <b>Toque neles</b> antes que cheguem na loja rival! Cuidado com os <b>🏃 apressados</b>: passam correndo. Quem levar mais em ${d.segundos} segundos vence.</p>
      <div id="jogoArea">
        <div class="placar-disputa"><span>🏪 Você <b id="dispMeus">0</b></span><span id="dispTempo">${d.segundos},0s</span><span><b id="dispDele">0</b> Rival 🥊</span></div>
        <div class="calcada" id="calcada"><div class="porta sua">🏪</div><div class="porta dele">🥊</div></div>
        <button class="btn grande laranja" id="dispComecar">Começar!</button>
      </div>`);
    jogo = { tipo: 'disputa', meus: 0, dele: 0, timers: [], fim: false };
    $('dispComecar').addEventListener('click', () => { $('dispComecar').remove(); comecarDisputa(d); });
  }
  function comecarDisputa(d) {
    const j = jogo, inicio = performance.now();
    const ROSTOS = ['🧑', '👩', '👨', '👵', '🧔', '👧', '🧑‍🦱', '👩‍🦰'];
    const A = d.apressado;
    const nasce = (apressado, top) => {
      if (!jogo || jogo !== j || j.fim) return;
      if (apressado === undefined) {
        apressado = Math.random() < A.chance;
        top = 18 + Math.random() * 58;
        if (apressado && Math.random() < A.dupla) {   // dupla de apressados, um pouco atrás e em outra faixa
          const t2 = top > 47 ? top - 22 : top + 22;
          j.timers.push(setTimeout(() => nasce(true, t2), 220));
        }
      }
      const c = document.createElement('button');
      c.className = 'passante' + (apressado ? ' apressado' : '');
      c.innerHTML = apressado ? '<span>🏃</span>' : ROSTOS[Math.floor(Math.random() * ROSTOS.length)];
      c.style.top = top + '%';
      c.style.animationDuration = (apressado ? d.travessiaSeg / A.velocidade : d.travessiaSeg) + 's';
      c.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        if (c.dataset.fim || j.fim) return;
        c.dataset.fim = '1'; c.classList.add('puxado'); j.meus++; $('dispMeus').textContent = j.meus; Som.tocar('pop');
        setTimeout(() => c.remove(), 300);
      });
      c.addEventListener('animationend', () => {
        if (c.dataset.fim) return;
        c.dataset.fim = '1'; j.dele++; $('dispDele').textContent = j.dele; c.remove();
      });
      $('calcada').appendChild(c);
    };
    nasce();
    j.nascer = setInterval(() => nasce(), 1000 / d.porSegundo); j.timers.push(j.nascer);
    j.timers.push(setInterval(() => {
      const rest = Math.max(0, d.segundos - (performance.now() - inicio) / 1000);
      $('dispTempo').textContent = rest.toFixed(1).replace('.', ',') + 's';
      if (rest <= 0 && !j.acabando) { j.acabando = true; clearInterval(j.nascer); j.timers.push(setTimeout(() => fimDisputa(), d.travessiaSeg * 1000 + 400)); }
    }, 100));
  }
  function fimDisputa() {
    const j = jogo;
    if (!j || j.tipo !== 'disputa') return;
    j.fim = true;
    j.timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    jogo = null;
    const nome = s.rival ? s.rival.nome : '';
    const r = s.rival ? E.rivalDisputa(s, j.meus, j.dele, Date.now()) : null;
    if (!r) { fechar(); return; }
    if (r.venceu) { Som.tocar('vip'); cena.festa('🥊'); cena.evento('rival-fechou'); pulsarCaixa(1); }
    else Som.tocar('falha');
    $('jogoArea').innerHTML = `<p class="resultado ${r.venceu ? 'pos' : 'neg'}">${r.venceu
      ? `🎉 Você ${j.meus} × ${j.dele}! A ${esc(nome)} fechou as portas. +${R$int(r.premio)}`
      : `Você ${j.meus} × ${j.dele}. Ele levou essa… tente de novo em ${C.concorrente.tentarDeNovoMin} min.`}</p>
      <button class="btn grande" data-acao="fechar">Continuar</button>`;
    salvar();
    depoisDeAcao();
  }

  // O tempo só corre depois do "Começar!": antes, dá para ler as regras (ou deixar para depois sem gastar a tentativa)
  function esperarComecar(comecar) {
    const area = $('jogoArea');
    area.hidden = true;
    area.insertAdjacentHTML('afterend', `<div id="mgEspera"><button class="btn grande laranja" id="mgComecar">Começar!</button>
      <button class="btn grande claro" data-acao="fechar">Depois</button></div>`);
    $('mgComecar').addEventListener('click', () => {
      if (performance.now() - janelaDesde < TOQUE_DUPLO_MS) return;
      $('mgEspera').remove(); area.hidden = false;
      Som.tocar('clique');
      comecar();
    });
  }

  // ----- Fiscalização: achar o papel certo -----
  const PAPEIS = [['🧾', 'Nota fiscal'], ['📜', 'Alvará'], ['🪪', 'CNPJ'], ['📋', 'Contrato'], ['📒', 'Livro-caixa'], ['🧯', 'Laudo dos bombeiros']];
  function abrirPapelada(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p) return;
    const g = C.minigames.papelada;
    abrir('minigame', `
      <h3>🕵️ Mostrar os papéis</h3>
      <p>A multa é de <b>${R$int(E.problemCost(s, p).total)}</b>. O fiscal vai pedir ${g.rodadas} documentos: ache cada um em ${g.segundosPorRodada} segundos. Cada acerto diminui a multa.</p>
      <div id="jogoArea">
        <div class="pedido" id="papelPedido">Prepare-se…</div>
        <div class="meta-trilho"><i id="papelTempo" style="width:100%"></i></div>
        <div class="grade-papeis" id="papelGrade"></div>
        <div class="legenda"><span id="papelRodada"></span><span id="papelAcertos">0 acertos</span></div>
      </div>`);
    esperarComecar(() => {
      if (!s.problems.some((x) => x.id === id)) return fechar(); // foi cobrado enquanto a tela esperava
      jogo = { tipo: 'papelada', id, rodada: 0, acertos: 0, alvo: -1, timers: [] };
      jogo.timers.push(setTimeout(proximaRodada, 600));
    });
  }
  function proximaRodada() {
    const g = C.minigames.papelada;
    if (!jogo || jogo.tipo !== 'papelada') return;
    if (jogo.rodada >= g.rodadas) return fimPapelada();
    jogo.rodada++;
    jogo.alvo = Math.floor(Math.random() * PAPEIS.length);
    jogo.aberta = true;
    const ordem = PAPEIS.map((_, i) => i).sort(() => Math.random() - 0.5);
    $('papelPedido').innerHTML = `O fiscal quer: <b>${PAPEIS[jogo.alvo][1]}</b>`;
    $('papelGrade').innerHTML = ordem.map((i) => `<button class="papel" data-acao="papel" data-i="${i}">${PAPEIS[i][0]}<small>${PAPEIS[i][1]}</small></button>`).join('');
    $('papelRodada').textContent = `Rodada ${jogo.rodada} de ${g.rodadas}`;
    const barra = $('papelTempo');
    barra.style.transition = 'none'; barra.style.width = '100%'; void barra.offsetWidth;
    barra.style.transition = `width ${g.segundosPorRodada}s linear`; barra.style.width = '0%';
    clearTimeout(jogo.prazo);
    jogo.prazo = setTimeout(() => escolherPapel(-1), g.segundosPorRodada * 1000);
    jogo.timers.push(jogo.prazo);
  }
  function escolherPapel(i) {
    if (!jogo || jogo.tipo !== 'papelada' || !jogo.aberta) return;
    jogo.aberta = false;
    clearTimeout(jogo.prazo);
    const certo = i === jogo.alvo;
    if (certo) jogo.acertos++;
    Som.tocar(certo ? 'sucesso' : 'falha');
    $('papelAcertos').textContent = `${jogo.acertos} ${plural(jogo.acertos, 'acerto')}`;
    $('papelPedido').innerHTML = certo ? '<span class="pos">✓ Isso mesmo!</span>' : i < 0 ? '<span class="neg">⏰ Demorou…</span>' : '<span class="neg">✗ Papel errado</span>';
    jogo.timers.push(setTimeout(proximaRodada, 700));
  }
  function fimPapelada() {
    const j = jogo;
    const r = E.papeladaResult(s, j.acertos);
    jogo = null;
    concluirProblema(j.id, r, `${j.acertos} de ${C.minigames.papelada.rodadas} papéis certos! Multa {d} menor.`, 'Nenhum papel certo. Multa cheia.');
  }

  // ----- Conta pendurada (Bar): achar o nome do freguês no caderninho -----
  // [nome, gênero]: 'o' homem, 'a' mulher (o garçom fala "Chegou o Galego" / "Chegou a Dona Cida")
  const FREGUESES = [['Zé da Esquina', 'o'], ['Tio Paulo', 'o'], ['Galego', 'o'], ['Bigode', 'o'], ['Juninho', 'o'], ['Baiano', 'o'],
    ['Tião', 'o'], ['Magrão', 'o'], ['Professor', 'o'], ['Dona Cida', 'a'], ['Dona Lurdes', 'a'], ['Tia Neide', 'a'],
    ['Rosinha', 'a'], ['Dona Fátima', 'a'], ['Professora', 'a'], ['Sandrinha', 'a']];
  function abrirCaderninho(id) {
    const p = s.problems.find((x) => x.id === id);
    if (!p) return;
    const g = C.minigames.caderninho;
    abrir('minigame', `
      <h3>📒 Conta pendurada</h3>
      <p>Tem <b>${R$int(E.problemCost(s, p).total)}</b> de fiado no caderninho. Vão chegar ${g.rodadas} fregueses: ache o nome de cada um antes do tempo acabar. Cada nome achado traz uma parte de volta.</p>
      <div id="jogoArea">
        <div class="pedido" id="fiadoPedido">Abrindo o caderninho…</div>
        <div class="meta-trilho"><i id="fiadoTempo" style="width:100%"></i></div>
        <div class="caderninho" id="fiadoLista"></div>
        <div class="legenda"><span id="fiadoRodada"></span><span id="fiadoAcertos">0 achados</span></div>
      </div>`);
    esperarComecar(() => {
      if (!s.problems.some((x) => x.id === id)) return fechar();
      jogo = { tipo: 'fiado', id, rodada: 0, acertos: 0, alvo: -1, timers: [] };
      jogo.timers.push(setTimeout(proximoFregues, 600));
    });
  }
  function proximoFregues() {
    const g = C.minigames.caderninho;
    if (!jogo || jogo.tipo !== 'fiado') return;
    if (jogo.rodada >= g.rodadas) return fimCaderninho();
    jogo.rodada++;
    const nomes = FREGUESES.slice().sort(() => Math.random() - 0.5).slice(0, g.nomes);
    jogo.alvo = Math.floor(Math.random() * nomes.length);
    jogo.aberta = true;
    const [nome, g2] = nomes[jogo.alvo];
    jogo.ela = g2 === 'a';
    $('fiadoPedido').innerHTML = `${g2 === 'a' ? '🙋‍♀️' : '🙋‍♂️'} Chegou ${g2} <b>${nome}</b> pra acertar a conta!`;
    $('fiadoLista').innerHTML = nomes.map(([n], i) => `<button class="linha-fiado" data-acao="fiado-nome" data-i="${i}"><span>${n}</span><i></i><b>R$ ${10 + Math.floor(Math.random() * 60)}</b></button>`).join('');
    $('fiadoRodada').textContent = `Freguês ${jogo.rodada} de ${g.rodadas}`;
    const seg = g.segundosPorRodada[Math.min(jogo.rodada - 1, g.segundosPorRodada.length - 1)];
    const barra = $('fiadoTempo');
    barra.style.transition = 'none'; barra.style.width = '100%'; void barra.offsetWidth;
    barra.style.transition = `width ${seg}s linear`; barra.style.width = '0%';
    clearTimeout(jogo.prazo);
    jogo.prazo = setTimeout(() => escolherNome(-1), seg * 1000);
    jogo.timers.push(jogo.prazo);
  }
  function escolherNome(i) {
    if (!jogo || jogo.tipo !== 'fiado' || !jogo.aberta) return;
    jogo.aberta = false;
    clearTimeout(jogo.prazo);
    const certo = i === jogo.alvo;
    if (certo) jogo.acertos++;
    Som.tocar(certo ? 'sucesso' : 'falha');
    const b = document.querySelector(`#fiadoLista [data-i="${i}"]`);
    if (b) b.classList.add(certo ? 'certo' : 'errado');
    $('fiadoAcertos').textContent = `${jogo.acertos} ${plural(jogo.acertos, 'achado')}`;
    $('fiadoPedido').innerHTML = certo ? '<span class="pos">✓ Pagou o que devia!</span>' : i < 0 ? `<span class="neg">⏰ ${jogo.ela ? 'Ela' : 'Ele'} saiu de fininho…</span>` : `<span class="neg">✗ Nome errado, ${jogo.ela ? 'ela se fez de boba' : 'ele se fez de bobo'}</span>`;
    jogo.timers.push(setTimeout(proximoFregues, 800));
  }
  function fimCaderninho() {
    const j = jogo;
    const r = E.caderninhoResult(s, j.acertos);
    jogo = null;
    concluirProblema(j.id, r, `${j.acertos} de ${C.minigames.caderninho.rodadas} fregueses pagaram! Fiado {d} menor.`, 'Ninguém pagou. Fiado perdido.');
  }

  // ----- Evento "Entrega chegou": arrumar o estoque -----
  function abrirEstoque() {
    const e = E.eventActive(s);
    if (!e || e.type !== 'entrega' || s.crisis || s.bankrupt) return;
    E.segurarEntrega(s, 60);
    const g = C.minigames.estoque;
    const porCaixa = E.baseSalesPerMin(s) * g.minutosDeVendaPorCaixa;
    abrir('minigame', `
      <h3>📦 Arrumar o estoque</h3>
      <p>Toque nas caixas que aparecerem antes que sumam. Cada caixa vale <b>${R$(porCaixa)}</b>. Você tem ${g.segundos} segundos!</p>
      <div id="jogoArea">
        <div class="grade-estoque" id="gradeEstoque">${Array.from({ length: 9 }, (_, i) => `<button class="vaga" data-acao="caixa-estoque" data-i="${i}"></button>`).join('')}</div>
        <div class="legenda"><span id="estTempo">${g.segundos}s</span><span id="estCaixas">0 caixas</span></div>
      </div>`);
    esperarComecar(() => {
    if (!E.segurarEntrega(s)) { aviso('📦 A entrega já foi embora.'); return fechar(); }
    jogo = { tipo: 'estoque', caixas: 0, inicio: performance.now(), timers: [] };
    const aparece = () => {
      if (!jogo || jogo.tipo !== 'estoque') return;
      const vagas = [...document.querySelectorAll('.vaga:not(.cheia)')];
      if (vagas.length) {
        const v = vagas[Math.floor(Math.random() * vagas.length)];
        v.classList.add('cheia'); v.textContent = '📦';
        clearTimeout(v.some); // o tempo da caixa anterior não vale para esta
        jogo.timers.push(v.some = setTimeout(() => { v.classList.remove('cheia'); v.textContent = ''; }, 950));
      }
    };
    jogo.timers.push(setInterval(aparece, 420));
    jogo.timers.push(setInterval(() => {
      const rest = Math.max(0, g.segundos - (performance.now() - jogo.inicio) / 1000);
      $('estTempo').textContent = Math.ceil(rest) + 's';
      if (rest <= 0) fimEstoque();
    }, 200));
    });
  }
  function pegarCaixa(b) {
    if (!jogo || jogo.tipo !== 'estoque' || !b.classList.contains('cheia')) return;
    b.classList.remove('cheia'); b.textContent = '✓'; clearTimeout(b.some);
    setTimeout(() => { if (b.textContent === '✓') b.textContent = ''; }, 250);
    jogo.caixas++;
    $('estCaixas').textContent = `${jogo.caixas} caixas`;
    Som.tocar('moeda');
  }
  function fimEstoque() {
    const j = jogo;
    j.timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    jogo = null;
    const v = E.estoqueResult(s, j.caixas);
    if (v > 0) { Som.tocar('caixa'); cena.moeda(false, 6); cena.evento('melhoria', { chave: 'estoque', custo: 0 }); }
    $('jogoArea').innerHTML = `<p class="resultado pos">${j.caixas} caixas arrumadas: +${R$int(v)}</p>
      <button class="btn grande" data-acao="fechar">Continuar</button>`;
    depoisDeAcao();
  }

  function tocarMinigame() {
    if (!mg || mg.parado) return;
    mg.parado = true;
    cancelAnimationFrame(mg.raf);
    const p = s.problems.find((x) => x.id === mg.id);
    if (!p) return fechar();
    const r = E.minigameResult(s, mg.pos);
    const c = E.resolveProblem(s, p.id, r.discount);
    cena.evento('negociou', { perfeito: r.perfect, desconto: r.discount });
    Som.tocar(r.perfect ? 'vip' : r.discount > 0 ? 'sucesso' : 'falha');
    if (c) cena.evento('pagar', { tipo: 'boleto', valor: c.total });
    const txt = r.perfect ? '🎯 Perfeito! Sem juros.' :
      r.discount > 0 ? `Desconto de ${pct(r.discount)} nos juros` : 'Não rolou. Juros cheios.';
    $('mgResultado').textContent = txt;
    $('mgResultado').className = 'resultado ' + (r.discount > 0 ? 'pos' : 'neg');
    const b = $('mgBotao');
    b.textContent = `Pago: ${R$int(c ? c.total : 0)} · continuar`;
    b.dataset.acao = 'fechar';
    b.className = 'btn grande';
    b.nextElementSibling.remove();
    depoisDeAcao();
  }

  // ---------- Dúvidas (FAQ) ----------
  const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function abrirFaq() {
    const temas = window.FAQ.faq(C);
    abrir('faq', `
      <h3>❓ Dúvidas</h3>
      <input type="search" id="faqBusca" class="faq-busca" placeholder="Procurar: dívida, encomenda, filial…" autocomplete="off">
      <div id="faqLista">${temas.map((t) => `<section class="faq-tema"><h4>${t.icone} ${t.titulo}</h4>
        ${t.perguntas.map((q) => `<details class="faq-q"><summary>${q.p}</summary><div class="faq-r">${q.r}</div></details>`).join('')}</section>`).join('')}</div>
      <p class="vazio" id="faqNada" hidden>Nada encontrado. Tente outra palavra ou pergunte no grupo.</p>
      <div class="linha-btn"><button class="btn claro" data-acao="menu">⬅︎ Ajustes</button><button class="btn" data-acao="fechar">Fechar</button></div>`, { classe: 'faq' });
    $('faqBusca').addEventListener('input', (ev) => {
      const q = semAcento(ev.target.value.trim());
      let achou = 0;
      document.querySelectorAll('#faqLista .faq-tema').forEach((sec) => {
        let n = 0;
        sec.querySelectorAll('.faq-q').forEach((d) => {
          const ok = !q || semAcento(d.textContent).includes(q);
          d.hidden = !ok; d.open = !!q && ok; if (ok) n++;
        });
        sec.hidden = n === 0; achou += n;
      });
      $('faqNada').hidden = achou > 0;
    });
  }

  // ---------- Menu: backup ----------
  function abrirMenu() {
    const codigo = E.exportBackup(s);
    if (!$('modal').hidden) { janelaAtual = null; $('modal').hidden = true; $('janela').innerHTML = ''; }
    irAba('ajustes', true);
    const digitado = $('bkpIn') ? $('bkpIn').value : '';
    $('ajustes').innerHTML = `
      <h2>Ajustes</h2>
      <div class="linha-btn">
        <button class="btn ${s.settings.som ? '' : 'claro'}" data-acao="som">${s.settings.som ? '🔊 Som ligado' : '🔇 Som desligado'}</button>
        <button class="btn ${s.settings.musica ? '' : 'claro'}" data-acao="musica">${s.settings.musica ? '🎵 Música ligada' : '🎵 Música desligada'}</button>
        <button class="btn claro" data-acao="tutorial">🎓 Ver tutorial</button>
      </div>
      <button class="btn grande" data-acao="faq">❓ Dúvidas (perguntas frequentes)</button>
      ${linkNotas('claro')}
      <div class="linha-btn">
        <button class="btn claro" data-acao="personalizar">🎨 Personalizar${E.visualNovos(s).length ? ' <i class="ponto"></i>' : ''}</button>
        <button class="btn claro" data-acao="pet"><i class="${s.settings.pet === 'faisca' ? 'dragao' : ''}">${(C.pets.tipos[s.settings.pet] || { icone: '🚫' }).icone}</i> Pet da loja</button>
        <button class="btn claro" data-acao="novidades-todas">📰 Novidades${(s.settings.novidades || 0) < NOVIDADES ? ' <i class="ponto"></i>' : ''}</button>
      </div>
      <div class="linha-btn aparencia">
        <button class="btn ${s.settings.escuro ? '' : 'claro'}" data-acao="aparencia" data-k="escuro">🌙 Modo escuro</button>
        <button class="btn ${s.settings.letraMaior ? '' : 'claro'}" data-acao="aparencia" data-k="letraMaior">🔠 Letra maior</button>
        <button class="btn ${s.settings.menosAnimacao ? '' : 'claro'}" data-acao="aparencia" data-k="menosAnimacao">🐢 Menos animação</button>
      </div>
      <button class="btn claro grande" data-acao="nome" data-volta="menu">✏️ Nome da loja</button>
      <p class="dica" style="margin:6px 0 0">O som segue a chave de silencioso do iPhone.</p>
      <button class="btn grande ${s.settings.contagem !== false ? '' : 'claro'}" data-acao="contagem">📊 Contagem anônima: ${s.settings.contagem !== false ? 'ligada' : 'desligada'}</button>
      <p class="dica" style="margin:6px 0 0">Ajuda a saber quantas pessoas voltam ao jogo, sem identificar você. <a href="privacidade.html">Saiba mais</a></p>
      <hr>
      ${cartaoNuvem()}
      <h3 style="font-size:18px">💾 Backup</h3>
      <p class="dica" style="margin:0">O jogo salva sozinho neste aparelho. Guarde um backup se for limpar o Safari, trocar de celular ou <b>remover o jogo da tela inicial</b> (no iPhone, isso apaga o progresso).</p>
      <p><b>Exportar</b>: copie o código abaixo e guarde (Notas, WhatsApp para você mesmo…).</p>
      <textarea readonly id="bkpOut">${codigo}</textarea>
      <div class="linha-btn">
        <button class="btn" data-acao="copiar">Copiar</button>
        <button class="btn claro" data-acao="baixar">Salvar arquivo</button>
      </div>
      ${nuvem && nuvem.reserva() ? '<button class="btn claro grande" data-acao="nuvem-reserva">↩️ Recuperar o save que ficou de fora</button>' : ''}
      ${localStorage.getItem(ESTRAGADO_KEY) ? '<button class="btn claro grande" data-acao="copiar-estragado">📋 Copiar o save que não abriu</button>' : ''}
      <hr>
      <p><b>Importar</b>: cole um código de backup ou escolha o arquivo.</p>
      <textarea id="bkpIn" placeholder="EMPREENDEDOR1:..."></textarea>
      <div class="linha-btn">
        <button class="btn" data-acao="importar">Importar código</button>
        <label class="btn claro" style="display:flex;align-items:center;justify-content:center">Abrir arquivo
          <input type="file" id="bkpArquivo" accept=".txt,.json,text/plain,application/json" hidden></label>
      </div>
      <hr>
      <div class="linha-btn">
        <button class="btn vermelho" data-acao="apagar">Apagar tudo</button>
      </div>`;
    if (digitado) $('bkpIn').value = digitado;
    ligarCartaoNuvem();
    $('bkpArquivo').addEventListener('change', async (ev) => {
      const f = ev.target.files[0];
      if (f) importar(await f.text());
    });
  }

  function importar(texto) {
    try {
      const novo = E.importBackup(texto, Date.now());
      s = novo; resumoGuardado = null; aplicarPet(); aplicarVisual(); aplicarAparencia();
      Som.ligar(s.settings.som);
      salvar();
      limparJanela(); pararMinigame();
      $('bkpIn') && ($('bkpIn').value = '');
      if (abaAtual === 'ajustes') abrirMenu(); // antes de abrir janelas do save novo (meta batida, crise): abrirMenu fecha a que estiver aberta
      aviso('Backup importado!');
      iniciarSessao();
    } catch (e) {
      aviso('Não deu: ' + e.message);
    }
  }

  async function baixar() {
    const codigo = E.exportBackup(s);
    const nome = `portas-abertas-backup-${new Date().toISOString().slice(0, 10)}.txt`;
    const arquivo = new File([codigo], nome, { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      try { await navigator.share({ files: [arquivo], title: 'Backup Portas Abertas' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- Ações (cliques) ----------
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled) return;
    if (janelaAtual && performance.now() - janelaDesde < TOQUE_DUPLO_MS && b.closest('#janela')) return; // toque duplo: o botão nasceu sob o dedo
    const acao = b.dataset.acao;
    const id = Number(b.dataset.id);
    E.registrarToque(s, acao === 'aba' ? 'aba:' + b.dataset.aba : acao); // contador de uso (só no save)
    const caixaAntes = s.cash;
    if (b.classList.contains('btn')) { b.classList.remove('estalo'); void b.offsetWidth; b.classList.add('estalo'); }
    Som.tocar('clique');
    if (acao && acao.startsWith('amigos-')) { acaoAmigos(acao, b); return; }
    switch (acao) {
      case 'fechar': fechar(); break;
      case 'pagar-ok': limparJanela(); pagarProblema(id); break;
      case 'estragado-ir': limparJanela(); irAba('ajustes'); break;
      case 'estragado-novo': limparJanela(); if (!s.tutorialDone) iniciarTutorial(); else fechar(); break;
      case 'copiar-estragado': {
        const t = localStorage.getItem(ESTRAGADO_KEY) || '';
        try { await navigator.clipboard.writeText(t); aviso('Save guardado copiado!'); } catch (e) { aviso('Não deu para copiar.'); }
        break;
      }
      case 'pagar': {
        if (performance.now() - pagoEm < TOQUE_DUPLO_MS) break;
        const p = s.problems.find((x) => x.id === id), total = p ? E.problemCost(s, p).total : 0;
        if (p && !p.cobrador && !s.crisis && s.cash > 0 && s.cash - total <= 0) mostrarPagarCrise(p, total);
        else pagarProblema(id);
        break;
      }
      case 'negociar': {
        const p = s.problems.find((x) => x.id === id);
        if (p && p.type === 'calote') abrirCalote(id);
        else if (p && p.type === 'fiado') abrirCaderninho(id);
        else if (p && p.type === 'fiscal') abrirPapelada(id);
        else abrirMinigame(id);
        break;
      }
      case 'calote-mini': abrirCobranca(id); break;
      case 'disputar': abrirDisputa(); break;
      case 'calote-cobrador': {
        if (E.chamarCobrador(s, id)) { aviso(`🕴️ O cobrador saiu atrás do cliente. Volta em ${C.calote.cobrador.minutos} min.`); Som.tocar('sucesso'); salvar(); }
        fechar(); depoisDeAcao();
        break;
      }
      case 'calote-satisfacao': {
        const r = E.tirarSatisfacao(s, id);
        if (!r) break;
        if (!r.ok) cena.evento('pagar', { tipo: 'calote', valor: r.valor });
        Som.tocar(r.ok ? 'vip' : 'falha');
        if (r.ok) cena.festa('😤');
        abrir('minigame', `<h3>😤 Tirar satisfação</h3>
          <div class="cliente-devedor">${r.ok ? '😅💸' : '💨😠'}</div>
          <p class="resultado ${r.ok ? 'pos' : 'neg'}">${r.ok ? `Ele pagou tudo e ainda deu um extra pelo susto: <b>+${R$int(r.valor)}</b>!`
            : `Deu ruim! Ele saiu sem pagar, você levou multa e os clientes ficaram com medo por ${C.calote.satisfacao.penalidade.minutos} min: <b>−${R$int(r.valor)}</b>.`}</p>
          <button class="btn grande" data-acao="fechar">Continuar</button>`);
        salvar(); depoisDeAcao();
        break;
      }
      case 'banco': abrirBanco(); break;
      case 'agiota': abrirAgiota(); break;
      case 'agiota-pegar': {
        if (Date.now() - agiotaUltimo < 800) break; // toque duplo não pega duas vezes
        agiotaUltimo = Date.now();
        const v = Number(($('agiotaValor') || {}).value), naCrise = !!s.crisis;
        if (E.takeAgiota(s, v)) {
          aviso(`🕶️ +${R$int(v)} do agiota · pague em ${C.agiota.visitaHoras} h`);
          Som.tocar('venda'); salvar();
          if (naCrise && !s.crisis) { ultimoResultadoCrise = ''; fechar(); depoisDeAcao(); break; }
        }
        abrirAgiota(); depoisDeAcao();
        break;
      }
      case 'agiota-pagar': {
        if (Date.now() - agiotaUltimo < 800) break;
        agiotaUltimo = Date.now();
        if (E.pagarAgiota(s)) { aviso('🕶️ Agiota pago. Ele sumiu!', 'ouro'); Som.tocar('sucesso'); salvar(); }
        abrirAgiota(); depoisDeAcao();
        break;
      }
      case 'banco-pegar': {
        if (Date.now() - bancoUltimo < 800) break; // toque duplo não pega duas vezes
        bancoUltimo = Date.now();
        const v = Number(($('bancoValor') || {}).value), forma = b.dataset.forma;
        if (E.takeLoan(s, v, forma)) {
          aviso(forma === 'avista' ? `🏦 +${R$int(v)} · pague até ${C.banco.prazoHoras} h` : `🏦 +${R$int(v)} · parcelado nas vendas`);
          Som.tocar('venda'); salvar();
        }
        abrirBanco(); depoisDeAcao();
        break;
      }
      case 'banco-pagar-avista': {
        if (Date.now() - bancoUltimo < 800) break;
        bancoUltimo = Date.now();
        if (E.payAVista(s)) { aviso('🏦 Empréstimo à vista pago. Score subiu!', 'ouro'); Som.tocar('sucesso'); salvar(); }
        abrirBanco(); depoisDeAcao();
        break;
      }
      case 'banco-quitar': {
        if (Date.now() - bancoUltimo < 800) break;
        bancoUltimo = Date.now();
        if (E.quitarDivida(s)) { aviso('🏦 Dívida quitada. Score subiu!', 'ouro'); Som.tocar('sucesso'); salvar(); }
        abrirBanco(); depoisDeAcao();
        break;
      }
      case 'papel': escolherPapel(Number(b.dataset.i)); break;
      case 'fiado-nome': escolherNome(Number(b.dataset.i)); break;
      case 'caixa-estoque': pegarCaixa(b); break;
      case 'entrega': abrirEstoque(); break;
      case 'mg-tocar': tocarMinigame(); break;
      case 'melhorar': {
        const aperto = b.id === 'btnRapido' ? rapidoAperto : null; // sem aperto (teclado): vale o que está no botão
        rapidoAperto = null;
        if (aperto && aperto.cedo) break;
        const k = (aperto && aperto.k) || b.dataset.k;
        const custo = E.upgradeCost(s, k);
        if (E.buyUpgrade(s, k)) {
          aviso(E.estrelas(s, k) > 0 ? `⭐ ${C.melhorias[k].nome} ⭐${E.estrelas(s, k)}!` : `${C.melhorias[k].nome} nível ${s.upgrades[k]}!`, E.estrelas(s, k) > 0 ? 'ouro' : undefined);
          cena.evento('melhoria', { chave: k, custo, nome: C.melhorias[k].nome });
          Som.tocar('melhoria');
        }
        depoisDeAcao();
        break;
      }
      case 'boost': {
        const k = b.dataset.k;
        if (E.buyBoost(s, k, Date.now())) {
          const bo = C.boosts[k];
          aviso(`${bo.icone} ${bo.nome} ligado!`, 'ouro');
          Som.tocar('melhoria');
        }
        depoisDeAcao();
        break;
      }
      case 'crise': {
        const k = b.dataset.k;
        const r = E.crisisAction(s, k, hoje());
        if (!r) break;
        cena.evento('crise-acao', { sucesso: r.success, valor: r.amount });
        Som.tocar(r.recovered ? 'conquista' : r.bankrupt ? 'erro' : r.success ? 'sucesso' : 'falha');
        ultimoResultadoCrise = r.success ? `<span class="pos">+${R$int(r.amount)}</span>` : '<span class="neg">Não deu certo desta vez.</span>';
        if (r.recovered) { ultimoResultadoCrise = ''; janelaAtual = null; fechar(); aviso('Ufa! A loja saiu da crise. 💪', 'ouro'); }
        else if (r.bankrupt) { ultimoResultadoCrise = ''; janelaAtual = null; mostrarFalencia(); }
        else mostrarCrise();
        depoisDeAcao();
        break;
      }
      case 'contratar': {
        const k = b.dataset.k;
        if (E.hire(s, k)) {
          aviso(`${C.funcionarios[k].icone} ${C.funcionarios[k].nome} ${k === 'vendedor' ? 'contratada' : 'contratado'}!`, 'ouro');
          Som.tocar('melhoria');
          salvar();
        }
        break;
      }
      case 'treinar': {
        if (E.trainGerente(s)) {
          aviso(`🎓 Gerente treinado: ${Math.round(E.gerenteChance(s) * 100)}% de chance de negociar!`, 'ouro');
          Som.tocar('melhoria');
          salvar();
        }
        break;
      }
      case 'cafe': servirCafe(b.dataset.k); break;
      case 'dispensar': {
        const k = b.dataset.k, inf = E.staffInfo(s, k);
        if (confirm(`Dispensar ${C.funcionarios[k].nome}? O valor da contratação não volta${inf && inf.nivel > 1 ? ` e o nível ${inf.nivel} se perde` : ''}.`) && E.dismiss(s, k)) {
          aviso(`${C.funcionarios[k].nome} foi ${k === 'vendedor' ? 'dispensada' : 'dispensado'}.`);
          salvar();
        }
        break;
      }
      case 'recomecar':
        s = E.restart(s, Date.now(), b.dataset.ramo);
        Som.tocar('sucesso');
        salvar();
        fechar();
        aviso(`Loja nº ${s.run} aberta. Boa sorte!`);
        subirNuvem();
        break;
      case 'menu': abrirMenu(); break;
      case 'convite-nuvem-ir': fechar(); abrirMenu(); setTimeout(() => { const c = $('nvEmail'); if (c) c.scrollIntoView({ block: 'center' }); }, 60); break;
      case 'nuvem-enviar': case 'nuvem-reenviar': if (nuvem) nuvemEnviar(); break;
      case 'nuvem-confirmar': if (nuvem) nuvemConfirmar(); break;
      case 'nuvem-trocar-email': nuvemTela = { ...nuvemTela, passo: 'email', codigo: '', msg: '' }; redesenharNuvem(); break;
      case 'nuvem-salvar': if (nuvem) {
        const r = await subirNuvem();
        aviso(r && r.ok ? '☁️ Salvo na nuvem!' : r && r.motivo === 'grande' ? 'O save ficou grande demais para a nuvem.' : r && r.motivo === 'conflito' ? '☁️ A nuvem tinha outro save.' : 'Sem internet: salva quando a conexão voltar.');
      } break;
      case 'nuvem-sair': if (nuvem && confirm('Sair da conta? O progresso continua neste aparelho e na nuvem.')) { await nuvem.sair(); redesenharNuvem(); } break;
      case 'nuvem-apagar': if (nuvem && prompt('Isso apaga seu e-mail e o save da nuvem (o jogo continua neste aparelho). Digite APAGAR para confirmar.') === 'APAGAR') {
        const r = await nuvem.apagarConta();
        aviso(r.ok ? 'Conta apagada. O jogo continua neste aparelho.' : 'Não deu para apagar agora. Tente de novo com internet.');
        redesenharNuvem();
      } break;
      case 'nuvem-escolher': nuvemEscolher(b.dataset.lado); break;
      case 'nuvem-reserva': usarReservaNuvem(); break;
      case 'aba': irAba(b.dataset.aba); break;
      case 'titulos': mostrarTitulos(); break;
      case 'titulo-escolher':
        if (E.setTitulo(s, b.dataset.id)) { salvar(); Som.tocar('pop'); mostrarTitulos(); }
        break;
      case 'rapido-modo': {
        const novo = s.settings.rapidoModo === 'barato' ? 'melhor' : 'barato';
        if (E.setRapidoModo(s, novo)) {
          salvar(); Som.tocar('pop');
          aviso(novo === 'barato' ? '💲 Botão rápido: mais barato primeiro' : '⭐ Botão rápido: melhor compra');
        }
        break;
      }
      case 'pet': mostrarPet(); break;
      case 'personalizar': mostrarPersonalizar(); break;
      case 'vis-aba': abaVisual = b.dataset.aba === 'loja' ? 'loja' : 'dono'; mostrarPersonalizar(); break;
      case 'vis':
        if (E.setVisual(s, b.dataset.lado, b.dataset.esp, b.dataset.v)) { aplicarVisual(); salvar(); Som.tocar('pop'); mostrarPersonalizar(); }
        break;
      case 'novidades-todas': mostrarTodasNovidades(); break;
      case 'pet-escolher':
        if (E.setPet(s, b.dataset.pet)) {
          s.settings.petNome = ''; aplicarPet(); salvar(); Som.tocar('pop');
          if (s.settings.pet === 'faisca') aviso('🐉 O Faísca chegou na loja!', 'ouro');
          mostrarPet();
        }
        break;
      case 'pet-dado': {
        const i = $('petIn'), d = document.querySelector('.dado');
        if (i) i.value = E.petNameIdea(s.settings.pet, i.value.trim());
        if (d) { d.classList.remove('rola'); void d.offsetWidth; d.classList.add('rola'); }
        Som.tocar('pop');
        break;
      }
      case 'pet-salvar-nome':
        if (!E.setPetName(s, $('petIn').value)) { aviso('Escreva um nome para o pet.'); break; }
        aplicarPet(); salvar(); Som.tocar('sucesso'); aviso(`Agora o pet se chama ${nomePet()}!`, 'ouro');
        break;
      case 'aparencia':
        s.settings[b.dataset.k] = !s.settings[b.dataset.k];
        aplicarAparencia(); salvar(); abrirMenu();
        break;
      case 'contagem': s.settings.contagem = s.settings.contagem === false; salvar(); abrirMenu(); break;
      case 'aba-missoes': abaMissoes = b.dataset.aba; desenharMissoes(); break;
      case 'ir-sec': {
        if (b.dataset.missoes) { abaMissoes = b.dataset.missoes; desenharMissoes(); }
        const alvo = $(b.dataset.sec);
        if (alvo) { alvo.scrollIntoView({ behavior: s.settings.menosAnimacao ? 'auto' : 'smooth', block: 'center' }); alvo.classList.remove('piscar'); void alvo.offsetWidth; alvo.classList.add('piscar'); }
        break;
      }
      case 'semanal': {
        const v = E.claimWeekly(s, Number(b.dataset.i));
        if (v) { Som.tocar('caixa'); cena.moeda(false, 5); aviso(`📅 Missão da semana: +${R$int(v)}`, 'ouro'); salvar(); desenharMissoes(); }
        break;
      }
      case 'semanal-estrela':
        if (E.claimWeeklyStar(s)) { Som.tocar('conquista'); cena.festa('⭐'); aviso(`⭐ Semana fechada! +${C.missoesSemana.estrelas} ⭐ para os talentos`, 'ouro'); salvar(); desenharMissoes(); }
        break;
      case 'nome': janelaAtual = null; mostrarNome(b.dataset.volta); break;
      case 'nome-dado': sortearNome(); break;
      case 'salvar-nome': salvarNome(); break;
      case 'nome-cancelar': voltarDoNome(); break;
      case 'talentos': talentoAberto = null; janelaAtual = null; mostrarTalentos(); break;
      case 'talento': comprarTalento(b.dataset.k); break;
      case 'talentos-refazer':
        if (confirm('Refazer a árvore? As estrelas voltam para você escolher de novo. Talentos de começo de loja (Capital de giro e Começo forte) ficam, porque o bônus já foi pago.')) {
          const v = E.resetSkills(s);
          if (v) { aviso(`↺ ${v} ${v === 1 ? 'estrela devolvida' : 'estrelas devolvidas'}.`); salvar(); }
          mostrarTalentos();
        }
        break;
      case 'enc-aceitar':
        if (E.acceptOrder(s)) { Som.tocar('sino'); aviso(`📋 Combinado com ${s.order.cliente}! Corre que o prazo começou.`); salvar(); }
        break;
      case 'enc-recusar':
        if (E.declineOrder(s)) { aviso('Tudo bem, outras encomendas virão.'); salvar(); }
        break;
      case 'som':
        s.settings.som = !s.settings.som;
        Som.ligar(s.settings.som);
        salvar();
        abrirMenu();
        if (s.settings.som) Som.tocar('sucesso');
        break;
      case 'musica':
        s.settings.musica = !s.settings.musica;
        salvar();
        abrirMenu();
        tocarAmbiente();
        break;
      case 'tutorial': fechar(); iniciarTutorial(); break;
      case 'faq': abrirFaq(); break;
      case 'tut-proximo': passoTutorial(+1); break;
      case 'tut-pular': terminarTutorial(); break;
      case 'abrir-venda': mostrarMeta(); break;
      case 'bonus-diario': {
        const v = E.claimDailyBonus(s);
        if (v) { Som.tocar('caixa'); cena.moeda(false, 6); aviso(`🎁 Presente do dia: +${R$int(v)}`, 'ouro'); salvar(); }
        fechar();
        break;
      }
      case 'missao': {
        const v = E.claimMission(s, Number(b.dataset.i));
        if (v) { Som.tocar('caixa'); cena.moeda(false, 5); aviso(`✅ Missão cumprida: +${R$int(v)}`, 'ouro'); salvar(); }
        break;
      }
      case 'vender': { // pede confirmação antes
        const r = C.ramos[b.dataset.ramo] || C.ramos.loja;
        abrir('vender', `<h3>🏪 Vender a loja?</h3>
          <p>Vender a <b>${esc(nomeCompleto())}</b> e abrir uma loja nova de <b>${r.icone} ${r.nome}</b>?</p>
          <p class="dica" style="margin:0">A loja de agora vira filial e você ganha +${C.metas.estrelasPorVenda} ⭐.</p>
          <button class="btn grande ouro" data-acao="vender-ok" data-ramo="${b.dataset.ramo}">Vender</button>
          <button class="btn grande claro" data-acao="vender-cancelar">Cancelar</button>`);
        break;
      }
      case 'vender-cancelar': if (E.canSell(s)) { janelaAtual = null; mostrarMeta(); } else fechar(); break;
      case 'vender-ok': {
        if (b.disabled) break;
        b.disabled = true; // toque duplo não vende duas lojas
        const novo = E.sellStore(s, Date.now(), b.dataset.ramo);
        if (!novo) { fechar(); break; } // virou crise com a janela aberta
        const loja = s.run;
        s = novo;
        salvar();
        subirNuvem();
        Som.tocar('vitoria');
        cena.festa('🏆');
        aviso(`Negócio nº ${loja} vendido e virou filial! Agora você tem: ${nomeNegocio()} (ponto ${tamanhoTxt(E.storeSize(s))})!`, 'ouro');
        // loja nova: pede o nome (e depois mostra os talentos, se ganhou estrelas)
        notaTalentos = E.starsAvailable(s) > 0 ? `+${C.metas.estrelasPorVenda} ⭐ pela venda! Escolha seus talentos.` : null;
        mostrarNome(notaTalentos ? 'talentos' : null, true);
        break;
      }
      case 'peca':
        if (E.activatePiecePower(s)) {
          const p = E.pieceOf(s);
          aviso(`${p.poder.icone} ${p.poder.nome}!`, 'ouro');
          Som.tocar('frenesi');
          salvar();
        }
        break;
      case 'frenesi':
        if (E.activateFrenzy(s)) {
          aviso('⚡ Frenesi! Corre que a loja vai lotar!', 'ouro');
          cena.evento('frenesi');
          Som.tocar('frenesi');
          salvar();
        }
        break;
      case 'copiar': {
        const t = $('bkpOut');
        try { await navigator.clipboard.writeText(t.value); aviso('Código copiado!'); }
        catch (e) { t.select(); document.execCommand('copy'); aviso('Código copiado!'); }
        break;
      }
      case 'baixar': baixar(); break;
      case 'importar': importar($('bkpIn').value); break;
      case 'apagar':
        if (confirm('Apagar todo o progresso, inclusive resistências e conquistas? Não dá para desfazer.')) {
          s = E.newGame(Date.now()); aplicarPet(); aplicarVisual(); aplicarAparencia(); Som.ligar(s.settings.som);
          resumoGuardado = null;
          fechar();
          irAba('loja');
          aviso('Progresso apagado.');
          iniciarSessao(); // salva e abre o tutorial, como num jogo novo
        }
        break;
    }
    pulsarCaixa(s.cash - caixaAntes);
    desenhar();
  });

  // ---------- Abas ----------
  let abaAtual = 'loja';
  function irAba(nome, semDesenharAjustes) {
    const mesma = abaAtual === nome;
    abaAtual = nome;
    document.querySelectorAll('main > .aba').forEach((el) => { el.hidden = el.id !== 'aba-' + nome; });
    document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === nome));
    if (!mesma) window.scrollTo(0, 0);
    if (nome === 'loja' && !mesma) { cena.medir(); cena.reposicionar(); }
    if (nome === 'progresso') { conqNovas = Object.keys(s.achievements || {}).slice(s.settings.conquistasVistas || 0); E.marcarConquistasVistas(s); salvar(); desenharProgressoExtra(); desenharAmigos(); atualizarAmigos(); }
    if (nome === 'ajustes' && !semDesenharAjustes) abrirMenu();
    desenharAvisosAbas();
  }
  function desenharProgressoExtra() {
    const rede = s.rede || [];
    $('secRede').hidden = !rede.length;
    const htmlRede = rede.length ? `<div class="resumo">${rede.slice().reverse().map((f) => `<div><span>${(C.ramos[f.ramo] || C.ramos.loja).icone} ${esc(f.nome)}</span><span class="pos">+${R$(f.porMin)}/min</span></div>`).join('')}</div>
      <p class="dica" style="margin:4px 0 0">As filiais rendem com o jogo aberto ou fechado, e param junto com a loja na crise.</p>` : '';
    trocar('rede', htmlRede);
    trocar('estatisticas', tabelaEstatisticas());
    desenharScore();
  }
  // Por que a bolinha da aba Progresso acendeu: uma linha no topo da aba, com atalho para cada coisa
  let conqNovas = [];
  function desenharAvisoProgresso() {
    const itens = [], disp = E.starsAvailable(s);
    if (E.podeGastarEstrelas(s)) itens.push(`<button data-acao="ir-sec" data-sec="secTalentos">⭐ ${disp} ${disp === 1 ? 'estrela' : 'estrelas'} para gastar nos talentos</button>`);
    const diaria = (s.daily.missions || []).some((m) => !m.claimed && C.missoes.tipos[m.tipo] && E.missionProgress(s, m).pronto);
    const sem = s.daily.semana, semanal = !!sem && Array.isArray(sem.missions) && (sem.missions.some((m) => !m.claimed && E.weeklyProgress(s, m).pronto) || (!sem.estrela && sem.missions.length > 0 && sem.missions.every((m) => m.claimed)));
    if (diaria) itens.push('<button data-acao="ir-sec" data-sec="missoes" data-missoes="hoje">✅ Missão do dia pronta para resgatar</button>');
    if (semanal) itens.push('<button data-acao="ir-sec" data-sec="missoes" data-missoes="semana">✅ Missão da semana pronta para resgatar</button>');
    const novas = conqNovas.filter((k) => C.conquistas[k]);
    if (novas.length) itens.push(`<button data-acao="ir-sec" data-sec="conq-nova">🏆 Conquista nova: ${novas.map((k) => esc(C.conquistas[k].nome)).join(', ')}</button>`);
    const ped = amPendentes();
    if (ped) itens.unshift(`<button data-acao="ir-sec" data-sec="secAmigos">🤝 ${ped === 1 ? '1 pedido' : ped + ' pedidos'} de amizade esperando resposta</button>`);
    const el = $('avisoProgresso');
    el.hidden = !itens.length;
    trocar('avisoProgresso', itens.length ? `<b>🔴 Novidade aqui</b>${itens.join('')}` : '');
  }
  function desenharAvisosAbas() {
    const a = E.avisosAbas(s);
    a.ajustes = (s.settings.novidades || 0) < NOVIDADES || E.visualNovos(s).length > 0;
    if (abaAtual === 'progresso') E.marcarConquistasVistas(s), Object.assign(a, { progresso: E.avisosAbas(s).progresso });
    if (abaAtual === 'crescer') E.marcarCrescerVisto(s), a.crescer = false;
    if (amPendentes()) a.progresso = true;
    if (abaAtual === 'progresso') desenharAvisoProgresso();
    for (const k of ['crescer', 'equipe', 'progresso', 'ajustes']) {
      const p = document.querySelector(`#abas [data-aba="${k}"] .ponto`);
      if (p) p.hidden = !a[k] || abaAtual === k && k !== 'progresso' && k !== 'equipe';
    }
  }
  function desenharMissaoPronta() {
    const el = $('missaoPronta');
    const i = (s.daily.missions || []).findIndex((m) => !m.claimed && C.missoes.tipos[m.tipo] && E.missionProgress(s, m).pronto);
    const html = i < 0 || s.crisis || s.bankrupt ? '' : (() => {
      const m = s.daily.missions[i];
      return `<span>✅ Missão pronta! <b>+${R$int(m.recompensa)}</b></span><button class="btn ouro" data-acao="missao" data-i="${i}">Resgatar</button>`;
    })();
    el.hidden = !html;
    trocar('missaoPronta', html);
  }

  function pulsarCaixa(delta) {
    if (Math.abs(delta) < 0.5) return;
    const el = $('caixa');
    el.classList.remove('pulsa-mais', 'pulsa-menos'); void el.offsetWidth;
    el.classList.add(delta > 0 ? 'pulsa-mais' : 'pulsa-menos');
  }

  // Séries e secretas (4a): um aviso só por checagem, mesmo quando várias caem de uma vez
  function checarConquistasNovas() {
    const novas = E.checkSeries(s), ganhas = E.checkSecretas(s);
    const secretas = ganhas.filter((k) => !C.secretas[k].exclusiva), exclusivas = ganhas.filter((k) => C.secretas[k].exclusiva);
    const total = novas.length + secretas.length;
    if (!total && !exclusivas.length) return;
    for (const k of exclusivas) aviso(`${C.secretas[k].icone} Conquista exclusiva: ${C.secretas[k].nome}! · título "${C.secretas[k].titulo}"`, 'ouro');
    const MED = ['', '🥉', '🥈', '🥇'];
    if (total === 1 && novas.length) {
      const n = novas[0], se = C.series[n.serie];
      const premio = n.premio.dinheiro ? `+${R$int(n.premio.dinheiro)}` : n.premio.estrelas ? `+${n.premio.estrelas} ⭐` : `título "${n.premio.titulo}"${n.premio.pet ? ` + pet ${C.pets.tipos[n.premio.pet].nome}!` : ''}`;
      aviso(`${MED[n.nivel]} ${se.nome} · ${premio}`, 'ouro');
    } else if (total === 1) aviso(`❓ Conquista secreta: ${C.secretas[secretas[0]].nome}! · título "${C.secretas[secretas[0]].titulo}"`, 'ouro');
    else if (total) {
      const din = novas.reduce((a, n) => a + (n.premio.dinheiro || 0), 0), est = novas.reduce((a, n) => a + (n.premio.estrelas || 0), 0);
      aviso(`🏆 ${total} conquistas novas!${din ? ` +${R$int(din)}` : ''}${est ? ` +${est} ⭐` : ''} Veja em ⭐ Progresso.`, 'ouro');
    }
    if (total > 1 && novas.some((n) => n.premio.pet)) aviso('🐾 Pet especial liberado! Escolha em ⚙︎ Ajustes → Pet da loja.', 'ouro');
    cena.evento('conquista'); Som.tocar('conquista'); salvar();
    checarVisualNovo();
  }
  function depoisDeAcao() {
    checarConquistasNovas();
    for (const k of E.checkAchievements(s)) {
      const a = C.conquistas[k];
      aviso(`🏆 ${a.nome} · ${a.bonus}`, 'ouro');
      cena.evento('conquista');
      Som.tocar('conquista');
    }
    salvar();
    desenhar();
    if (!janelaAtual) verificarEstado();
  }

  // ---------- Desenho ----------
  const ultimo = {};
  // Caixa com valor enorme: a letra diminui até caber na largura (só recalcula quando muda o número de letras)
  let caixaLetras = 0;
  function ajustarCaixa() {
    const el = $('caixa'), n = el.textContent.length;
    if (n === caixaLetras) return;
    caixaLetras = n;
    el.style.fontSize = '';
    const cabe = el.clientWidth, precisa = el.scrollWidth;
    if (precisa > cabe && cabe > 0) el.style.fontSize = Math.max(16, Math.floor(38 * cabe / precisa)) + 'px';
  }
  addEventListener('resize', () => { caixaLetras = 0; });
  // Troca o conteúdo mexendo só no que mudou: botões e cartões continuam os mesmos elementos.
  // No iPhone, se o botão sob o dedo é recriado entre encostar e soltar, o Safari cancela o toque
  // (era o "às vezes precisa tocar duas vezes": missões, encomenda e banco se redesenham sozinhos).
  function remendar(el, html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    igualar(el, t.content);
  }
  function igualar(destino, modelo) {
    const novos = [...modelo.childNodes];
    let atual = destino.firstChild;
    for (const n of novos) {
      if (!atual) { destino.appendChild(n); continue; }
      const prox = atual.nextSibling;
      if (atual.nodeType === n.nodeType && atual.nodeName === n.nodeName) {
        if (n.nodeType === 1) {
          for (const a of [...atual.attributes]) if (!n.hasAttribute(a.name)) atual.removeAttribute(a.name);
          for (const a of n.attributes) if (atual.getAttribute(a.name) !== a.value) atual.setAttribute(a.name, a.value);
          if ('disabled' in atual) atual.disabled = n.hasAttribute('disabled');
          igualar(atual, n);
        } else if (atual.nodeValue !== n.nodeValue) atual.nodeValue = n.nodeValue;
      } else destino.replaceChild(n, atual);
      atual = prox;
    }
    while (atual) { const prox = atual.nextSibling; destino.removeChild(atual); atual = prox; }
  }
  function trocar(id, html) { if (ultimo[id] !== html) { ultimo[id] = html; remendar($(id), html); } }

  function desenhar() {
    const fr = E.frenzyState(s);
    const bf = $('btnFrenesi');
    bf.className = 'frenesi-btn ' + fr.status;
    bf.disabled = fr.status !== 'pronto' || !!s.crisis || s.bankrupt;
    const durSeg = Math.round((C.frenesi.duracaoSeg + (s.upgrades.megafone || 0) * C.melhorias.megafone.frenesiSegExtra + E.bonus(s, 'frenesiSegExtra')));
    $('frenesiTxt').textContent = fr.status === 'ativo' ? `⚡ FRENESI! ${mmss(fr.restanteMs)}`
      : fr.status === 'recarregando' ? `Frenesi recarregando · ${mmss(fr.restanteMs)}`
      : s.crisis || s.bankrupt ? 'Frenesi indisponível na crise'
      : `⚡ Frenesi de vendas · ${String(Math.round(E.frenzyClientsMultiplier(s) * 100) / 100).replace('.', ',')}× clientes por ${durSeg}s`;
    $('frenesiBarra').style.width = fr.status === 'pronto' ? '100%'
      : fr.status === 'ativo' ? (100 * fr.restanteMs / fr.totalMs) + '%'
      : (100 * (1 - fr.restanteMs / fr.totalMs)) + '%';
    desenharBotaoPeca(fr);
    desenharBotaoRapido();
    desenharAvisosAbas();
    desenharMissaoPronta();
    if (abaAtual === 'progresso') desenharProgressoExtra();
    tocarAmbiente();
    const evAtivo = E.eventActive(s);
    cena.atualizar({
      evento: evAtivo ? evAtivo.type : null,
      ramo: s.ramo,
      equipe: Object.keys(C.funcionarios).filter((k) => s.staff[k] && !C.funcionarios[k].foraDaCena).map((k) => ({ papel: k, roupa: C.funcionarios[k].roupa, cansado: !!(E.staffInfo(s, k) || {}).cansado })),
      prateleira: { itens: s.prateleira, capacidade: E.shelfCapacity(s), repondo: E.shelfRefiller(s) },
      frenesi: fr.status === 'ativo', upgradesTodos: s.upgrades,
      vendas: E.salesPerMin(s), clientesPorMin: E.clientsPerMin(s), crise: !!s.crisis, falida: s.bankrupt,
      upgrades: s.upgrades, pendentes: s.problems.length,
      nome: s.nomeLoja || (C.ramos[s.ramo] || C.ramos.loja).nome,
      encomenda: s.order ? { status: s.order.status, feitos: s.order.feitos, meta: E.orderMeta(s, s.order) } : null,
      peca: infoPeca(), rival: E.rivalAberto(s),
    });
    const fs = E.faiscaState(s);
    cena.faisca(!!fs && fs.pedindo && !s.crisis && !s.bankrupt);
    const tit = E.tituloAtual(s);
    $('nomeLoja').textContent = nomeCompleto() + (s.stars ? ` · ⭐${s.stars}` : '') + (tit ? ` · 🏷️ ${tit}` : '')
      + (s.crisis ? ' · EM CRISE' : s.bankrupt ? ' · FALIDA' : '');
    desenharMeta();
    desenharMissoes();
    desenharEquipe();
    avisarNiveis();
    desenharEvento();
    desenharEncomenda();
    desenharTalentos();
    desenharBanco();
    avisarScore();
    $('caixa').textContent = R$(s.cash);
    ajustarCaixa();
    $('caixa').classList.toggle('neg', s.cash < 0);
    $('vendas').textContent = s.crisis || s.bankrupt ? R$(0) : R$(E.salesPerMin(s));
    $('despesas').textContent = R$(E.expensesPerMin(s));
    const extras = [];
    if ((s.rede || []).length) extras.push(`🏪 Rede: ${s.rede.length} loja${s.rede.length > 1 ? 's' : ''} · ${s.crisis || s.bankrupt ? 'parada na crise' : `+${R$(E.networkPerMin(s))}/min`}`);
    if (s.divida > 0) extras.push(`🏦 Dívida: ${R$int(s.divida)} (${Math.round(100 * (C.crise.acoes.emprestimo.divida.parteDasVendas + E.bonus(s, 'dividaMaisRapida')))}% das vendas pagam)`);
    const txtExtras = extras.join(' · ');
    $('infoRede').hidden = !txtExtras;
    if ($('infoRede').textContent !== txtExtras) $('infoRede').textContent = txtExtras;
    const fx = E.spendRange(s);
    $('infoClientes').textContent = s.crisis || s.bankrupt ? 'Sem clientes enquanto a loja está parada'
      : `🧍 ${E.clientsPerMin(s).toFixed(1).replace('.', ',')} clientes/min · gastam ${R$(fx.min)}–${R$(fx.max)} · VIP ${pct(E.vipChance(s))}`;

    // Pendências
    const max = E.maxPending(s);
    $('contPend').textContent = `${s.problems.length}/${max}`;
    $('dicaPend').innerHTML = s.problems.length
      ? `Cada pendência corta ${pct(C.problemas.quedaVendasPorPendente)} das vendas. Com ${max} pendentes, a próxima cobra a mais antiga sozinha.${s.primeiros != null && !s.stats.problemsResolved ? ' <b>Negocie para pagar menos.</b>' : ''}`
      : '';
    const travado = s.crisis || s.bankrupt;
    // O cartão só é redesenhado quando muda de verdade (problema novo, protesto, cobrador, botões travados).
    // O texto que muda sozinho (juros, contagem do protesto e do cobrador) entra em .sub sem recriar o cartão,
    // senão a animação de entrada do cartão repete a cada segundo e ele fica piscando.
    // Concorrente: o cartão só muda com o status/botão; o tempo troca só o texto
    const rv = s.rival, aberto = E.rivalAberto(s);
    const podeDisp = aberto && E.rivalPodeDisputar(s, s.lastTick);
    const atraso = E.relogioAtrasadoMs(s, Date.now());
    trocar('relogioAtrasado', atraso > 10000 ? `<div class="cartao relogio-atrasado"><div class="emoji">🕒</div>
        <div class="info"><div class="titulo">A hora do aparelho está atrasada</div>
          <div class="sub">A loja volta a vender em <b>${duracao(atraso + 59999)}</b>. Confira se a data e a hora estão no automático.</div></div></div>` : '');
    trocar('rival', aberto ? `<div class="cartao rival">
        <div class="emoji">🥊</div>
        <div class="info"><div class="titulo">${esc(rv.nome)}</div>
          <div class="sub">Abriu do outro lado da rua · <b>−${pct(C.concorrente.roubaClientes)}</b> de vendas</div>
          <div class="sub" id="rivalSub"></div></div>
        <div class="acoes"><button class="btn laranja" data-acao="disputar" ${podeDisp ? '' : 'disabled'}>🥊 Disputar</button></div></div>` : '');
    if (aberto) {
      const h = (podeDisp ? '' : s.crisis || s.bankrupt ? 'Na crise não dá para disputar · ' : `Tente de novo em <b>${mmss(rv.tentarEm - s.lastTick)}</b> · `)
        + `desiste em ${horasTxt(rv.ate - s.lastTick)}`;
      if ($('rivalSub') && $('rivalSub').innerHTML !== h) $('rivalSub').innerHTML = h;
    }
    const subs = {}, precos = {};
    trocar('problemas', s.problems.length ? s.problems.map((p) => {
      const def = C.problemas.tipos[p.type];
      const c = E.problemCost(s, p);
      const res = E.resistance(s, p.type);
      const subindo = p.type === 'boleto' && !p.protestado && p.jurosDesde < s.lastTick - 60000;
      const detalhe = p.type === 'boleto'
        ? `${R$int(p.amount)} + ${R$int(c.punishment)} de juros${subindo ? ' 📈' : ''}${p.protestado ? '' : ` · protesto em ${horasTxt(p.jurosDesde + C.boleto.protestoHoras * 3600e3 - s.lastTick)}`}`
        : `${def.punicao}: ${R$int(c.total)}`;
      precos[p.id] = R$int(c.total);
      subs[p.id] = p.cobrador ? `Cobrador a caminho · volta em <b>${mmss(Math.max(0, p.cobrador.volta - s.lastTick))}</b>`
        : `${detalhe}${res ? ` · resistência −${pct(res)}` : ''}`;
      if (p.cobrador) {
        return `<div class="cartao problema cobrador">
        <div class="emoji">🕴️</div>
        <div class="info"><div class="titulo">${def.nome}</div>
          <div class="sub" data-sub="${p.id}"></div></div></div>`;
      }
      return `<div class="cartao problema ${p.protestado ? 'protestado' : ''}">
        <div class="emoji">${ICONES[p.type]}</div>
        <div class="info"><div class="titulo">${def.nome}${p.protestado ? ' <span class="selo-protesto">PROTESTO</span>' : ''}</div>
          <div class="sub" data-sub="${p.id}"></div></div>
        <div class="acoes">
          <button class="btn laranja" data-acao="negociar" data-id="${p.id}" ${travado ? 'disabled' : ''}>${ACAO_PROBLEMA[p.type]}</button>
          <button class="btn claro" data-acao="pagar" data-id="${p.id}" ${travado ? 'disabled' : ''}>${p.type === 'calote' || p.type === 'fiado' ? 'Desistir' : 'Pagar'}<small data-preco="${p.id}"></small></button>
        </div></div>`;
    }).join('') : '<div class="vazio">Tudo em dia. A loja está vendendo sozinha. ☕</div>');
    for (const el of $('problemas').querySelectorAll('[data-preco]')) { // os juros sobem: troca só o texto
      const h = precos[el.dataset.preco];
      if (h != null && el.textContent !== h) el.textContent = h;
    }
    for (const el of $('problemas').querySelectorAll('[data-sub]')) {
      const h = subs[el.dataset.sub];
      if (h != null && el.innerHTML !== h) el.innerHTML = h;
    }

    // Boosts (6.8): o cartão só muda quando liga/desliga ou o preço muda; a contagem troca só o texto
    trocar('boosts', E.BOOSTS.map((k) => {
      const b = C.boosts[k], on = E.boostAtivo(s, k);
      return `<div class="cartao boost ${on ? 'ligado' : ''}">
        <div class="emoji">${b.icone}</div>
        <div class="info"><div class="titulo">${b.nome}</div>
          <div class="sub">${TEXTO_BOOST[k]}</div><div class="sub boost-tempo" data-boost="${k}"></div></div>
        <div class="acoes"><button class="btn ${on ? 'claro' : 'laranja'}" data-acao="boost" data-k="${k}" ${E.canBuyBoost(s, k) ? '' : 'disabled'}>${on ? 'Ligado' : R$int(E.boostCost(s, k))}</button></div>
      </div>`;
    }).join(''));
    for (const el of $('boosts').querySelectorAll('[data-boost]')) {
      const k = el.dataset.boost;
      const h = k === 'turno' ? (E.boostAtivo(s, k) ? '🌙 Pronto: vale quando você ficar fora além do limite' : '')
        : E.boostAtivo(s, k) ? `⏳ ${mmss(E.boostRestaMs(s, k))} restantes` : '';
      if (el.innerHTML !== h) el.innerHTML = h;
    }

    // Melhorias
    trocar('melhorias', E.upgradesForRamo(s).map((k) => {
      const m = C.melhorias[k], n = s.upgrades[k], est = E.estrelas(s, k);
      const noMax = n >= m.nivelMaximo;
      const barras = Array.from({ length: m.nivelMaximo }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      return `<div class="cartao ${noMax ? 'estrela' : ''}">
        <div class="emoji">${ICONES_MELHORIA[k]}</div>
        <div class="info"><div class="titulo">${m.nome} <small style="color:var(--suave);font-weight:500">${nivelTxt(k, n)}</small></div>
          <div class="sub">${m.descricao}</div><div class="niveis">${barras}</div>
          ${noMax ? `<div class="sub nivel-estrela">⭐ Cada nível: ${textoEstrela(k)}</div>` : ''}</div>
        <div class="acoes"><button class="btn ${noMax ? 'ouro' : ''}" data-acao="melhorar" data-k="${k}" ${E.canBuy(s, k) ? '' : 'disabled'}>${R$int(E.upgradeCost(s, k))}</button></div>
      </div>`;
    }).join(''));

    // Resistências
    trocar('resistencias', tiposVisiveis().map((t) => `<div class="resist"><div class="pct">${menosPct(E.resistance(s, t))}</div><div class="nome">${C.problemas.tipos[t].resistencia}</div>${barra(E.resistance(s, t), C.resistenciaMaxima)}</div>`).join(''));

    // Conquistas: séries (4a), secretas e as antigas, com barra de progresso (só redesenha com a aba aberta)
    if (abaAtual === 'progresso' || !ultimo.conquistas) {
      trocar('conquistas', htmlConquistas());
      const tit = E.titulos(s);
      trocar('tituloBtn', `<button class="btn claro grande titulo-btn" data-acao="titulos">🏷️ Título: <b>${esc(E.tituloAtual(s) || 'nenhum')}</b>${tit.length ? ` · ${tit.length} ganho${tit.length > 1 ? 's' : ''}` : ''}</button>`);
    }
  }

  // "nv 7" ou, depois do máximo, "⭐3"
  function nivelTxt(k, n) { const e = E.estrelas(s, k); return e > 0 ? `⭐${e}` : `nv ${n}`; }
  const TEXTO_ESTRELA = { estoque: '+7,5% de vendas', divulgacao: '+10% de vendas e +7,5% de clientes', atendimento: 'clientes gastam +10%',
    contador: '-4% de despesas', lojaOnline: '+2,5% de vendas', megafone: 'frenesi +3 s' };
  const TEXTO_BOOST = {
    panfletagem: '+50% de clientes e de vendas por 10 min (com o jogo aberto)',
    vip: 'Chance de VIP em dobro por 5 min (com o jogo aberto)',
    turno: '+3 h de loja vendendo quando você passar do limite com o jogo fechado',
    seguro: 'Nenhum problema novo por 30 min',
  };
  function textoEstrela(k) { return TEXTO_ESTRELA[k] || 'metade do efeito'; }
  function barra(atual, meta) {
    const pct = Math.max(0, Math.min(100, meta > 0 ? 100 * atual / meta : 0));
    return `<div class="trilho-mini"><i style="width:${Math.floor(pct)}%"></i></div>`;
  }
  const numero = (v) => Math.floor(v).toLocaleString('pt-BR');
  function valorFmt(se, v) { return se.dinheiro ? R$int(v) : numero(v); }
  // Progresso das conquistas antigas que têm número
  const PROG_CONQ = {
    faturamento: (s) => s.earnedThisRun, bombeiro: (s) => s.stats.problemsResolved || 0, tapeteVermelho: (s) => s.stats.vips || 0,
    freguesia: (s) => s.stats.customers || 0, blackFriday: (s) => s.stats.frenzies || 0, voltaPorCima: (s) => s.run,
    cofreCheio: (s) => s.cash, sempreNoPrazo: (s) => s.stats.orders || 0,
  };
  function htmlConquistas() {
    const MED = ['🥉', '🥈', '🥇'];
    const ks = Object.keys(C.conquistas), seriesK = Object.keys(C.series), secK = Object.keys(C.secretas).filter((k) => !C.secretas[k].exclusiva);
    const exclK = Object.keys(C.secretas).filter((k) => C.secretas[k].exclusiva && (s.secretas || {})[k]); // só quem ganhou vê
    const total = ks.length + seriesK.length * 3 + secK.length + exclK.length;
    const ganhas = ks.filter((k) => s.achievements[k]).length + seriesK.reduce((a, k) => a + ((s.series || {})[k] || 0), 0) + secK.filter((k) => (s.secretas || {})[k]).length + exclK.length;
    $('contConq').textContent = `${ganhas}/${total}`;
    let h = exclK.length ? '<h3 class="cat-conq">Exclusivas</h3>' : '';
    for (const k of exclK) {
      const c = C.secretas[k];
      h += `<div class="cartao conq on"><div class="emoji">${c.icone}</div><div class="info"><div class="titulo">${c.nome}</div><div class="sub">${c.descricao} · título "${c.titulo}"</div></div></div>`;
    }
    const cats = [...new Set(seriesK.map((k) => C.series[k].categoria))];
    for (const cat of cats) {
      h += `<h3 class="cat-conq">${cat}</h3>`;
      for (const k of seriesK.filter((x) => C.series[x].categoria === cat)) {
        const se = C.series[k], p = E.seriesProgress(s, k);
        const meds = MED.map((m, i) => `<span class="med ${p.nivel > i ? 'on' : ''}">${m}</span>`).join('');
        const prox = p.max ? `✓ Completa · título "${se.titulo}"`
          : `${valorFmt(se, Math.min(p.atual, p.meta))} / ${valorFmt(se, p.meta)} ${se.unidade} · prêmio: ${p.nivel === 0 ? 'dinheiro' : p.nivel === 1 ? '1 ⭐' : `título "${se.titulo}"${Object.values(C.pets.tipos).some((t) => t.serie === k) ? ' + pet especial' : ''}`}`;
        h += `<div class="cartao conq serie ${p.nivel ? 'on' : ''}"><div class="emoji">${se.icone}</div>
          <div class="info"><div class="titulo">${se.nome} <span class="meds">${meds}</span></div>
          ${p.max ? '' : barra(p.atual, p.meta)}<div class="sub">${prox}</div></div></div>`;
      }
    }
    h += '<h3 class="cat-conq">Secretas</h3>';
    for (const k of secK) {
      const c = C.secretas[k], on = !!(s.secretas || {})[k];
      h += `<div class="cartao conq ${on ? 'on' : ''}"><div class="emoji">${on ? c.icone : '❓'}</div>
        <div class="info"><div class="titulo">${on ? c.nome : 'Conquista secreta'}</div><div class="sub">${on ? `${c.descricao} · título "${c.titulo}"` : 'Continue jogando para descobrir.'}</div></div></div>`;
    }
    h += '<h3 class="cat-conq">Clássicas</h3>';
    for (const k of ks) {
      const a = C.conquistas[k], on = !!s.achievements[k], pr = PROG_CONQ[k], nova = conqNovas.includes(k);
      h += `<div class="cartao conq ${on ? 'on' : ''} ${nova ? 'nova' : ''}" ${nova && k === conqNovas.find((x) => C.conquistas[x]) ? 'id="conq-nova"' : ''}>
        <div class="emoji">${ICONES_CONQ[k] || '🏆'}</div>
        <div class="info"><div class="titulo">${a.nome}</div><div class="sub">${a.descricao}</div>
        ${!on && pr && a.meta ? barra(pr(s), a.meta) : ''}
        <div class="bonus">${on ? '✓ ' : ''}${a.bonus}</div></div></div>`;
    }
    return h;
  }
  function mostrarTitulos() {
    const t = E.titulos(s);
    abrir('titulos', `<h3>🏷️ Título</h3>
      <p class="dica" style="margin-top:0">Os títulos vêm do 🥇 ouro das séries e das conquistas secretas ou exclusivas. O escolhido aparece no topo, ao lado do nome da loja.</p>
      <div class="pet-grade">${[{ id: '', nome: 'Sem título' }, ...t].map((x) => `<button class="pet-op ${s.settings.titulo === x.id ? 'ativo' : ''}" data-acao="titulo-escolher" data-id="${x.id}"><span>${esc(x.nome)}</span></button>`).join('')}</div>
      ${t.length ? '' : '<p class="dica">Você ainda não tem títulos. Complete uma série até o 🥇 ouro!</p>'}
      <button class="btn grande" data-acao="fechar">Fechar</button>`);
  }

  // ---------- Relógio ----------
  let sessaoContada = false;
  function hoje() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Contagem anônima (7.7): ligada de início, desliga em Ajustes. Quem já jogava só conta depois de ver o aviso nas novidades;
  // quem é novo, depois de alguns segundos com o aviso do tutorial na tela.
  let contagem = null, tutorialDesde = 0;
  try {
    if (window.Contagem && Contagem.ativa(C.nuvem, window)) contagem = Contagem.criarContagem({
      armazenamento: localStorage, agora: Date.now, tinhaSave,
      origem: Contagem.origemDe(location.search, !!navigator.standalone || matchMedia('(display-mode: standalone)').matches),
      enviar: window.__contagemTeste || Contagem.enviarPara(C.nuvem, fetch.bind(window)),
    });
  } catch (e) { /* sem localStorage: não conta */ }
  function contar() {
    if (!contagem || document.hidden) return;
    contagem.passar({ ligada: s.settings.contagem !== false, tutorial: !!s.tutorialDone, vendas: s.wins || 0,
      avisado: s.tutorialDone ? (s.settings.novidades || 0) >= 34 : tutorialDesde > 0 && Date.now() - tutorialDesde > 3000 });
  }

  let abaDesde = Date.now(); // tempo em cada aba, só com o jogo na tela (contador de uso)
  function tique() {
    const agora = Date.now();
    if (!document.hidden && !janelaAtual) E.registrarAba(s, abaAtual, agora - abaDesde);
    else if (!document.hidden && janelaAtual) E.registrarAba(s, 'janela', agora - abaDesde);
    abaDesde = agora;
    E.setShelfWorking(cena.repositorNaPrateleira()); // só enche a prateleira com alguém de fato repondo
    const r = E.advance(s, Date.now());
    if (r.offline || !sessaoContada) { E.registerSession(s, new Date().getHours()); sessaoContada = true; }
    const eraAlfa = !!s.alfa;
    if (E.startDay(s, hoje()) | E.refreshMissions(s, Date.now()) | E.refreshWeekly(s, hoje()) | (E.markAlfa(s, hoje()) !== eraAlfa)) salvar();
    if (r.guardiao && !r.offline) {
      aviso(`🐉 ${nomePet()} espantou o ${C.problemas.tipos[r.guardiao].nome.toLowerCase()}! (1 vez por dia)`, 'ouro');
      cena.evento('guardiao', { tipo: r.guardiao }); Som.tocar('sucesso'); salvar();
    }
    avisoDataReal();
    explicarPeca();
    primeirosPassos();
    contar();
    if (r.event) {
      const ev = C.eventos.tipos[r.event], e = s.event || {};
      const chuvaBoa = r.event === 'chuva' && E.eventEffect(s, 'clientes') > 1;
      aviso(`${ev.icone} ${e.nome || ev.nome}! ${e.real ? `${e.real}: movimento em dobro!` : descricaoEvento(e.type)}`, chuvaBoa || r.event !== 'chuva' ? 'ouro' : '');
      Som.tocar(r.event === 'chuva' && !chuvaBoa ? 'falha' : 'sino');
      salvar();
    }
    if (r.offline && r.elapsedMs > 0 && !s.bankrupt && (r.simulatedMs > 0 || s.crisis)) {
      if (r.simulatedMs > 0) { if (janelaAtual) resumoGuardado = r; else mostrarResumo(r); }
    }
    if (r.forced.length) { cena.evento('cobrado'); pulsarCaixa(-1); Som.tocar('erro'); }
    if (r.newProblems && !r.offline) { cena.evento('problema'); if (!r.forced.length) Som.tocar('alerta'); }
    if (r.crisis && !r.offline) Som.tocar('crise');
    for (const f of r.forced) aviso(`⚠️ ${C.problemas.tipos[f.type].nome} cobrado sozinho: −${R$int(f.total)}`);
    if (r.newProblems && !r.offline) aviso(`Novo problema: ${C.problemas.tipos[s.problems[s.problems.length - 1].type].nome}`);
    if (r.order === 'oferta') { aviso(`📋 ${s.order.cliente} quer fazer uma encomenda!`, 'ouro'); Som.tocar('sino'); }
    if (!r.offline && r.protestos) { aviso(`📛 Boleto protestado! Pague para o banco voltar a emprestar.`); Som.tocar('erro'); }
    if (!r.offline && r.aVistaVenceu) { aviso('🏦 O prazo do à vista acabou: virou dívida com multa.'); Som.tocar('erro'); }
    if (r.agiotaVisita) {
      cena.evento('agiota');
      if (!r.offline) { aviso(`🕶️ O agiota passou e levou ${r.agiotaVisita.evolucao ? `${niveisTxt(r.agiotaVisita.niveis)} de ${C.melhorias[r.agiotaVisita.evolucao].nome}` : 'o que achou'}!`); Som.tocar('erro'); }
    }
    if (r.rivalAbriu) { cena.evento('rival-abriu'); if (!r.offline) { aviso(`🥊 Abriu a ${r.rivalAbriu} do outro lado da rua!`); Som.tocar('alerta'); } }
    if (r.rivalDesistiu && !r.offline) aviso(`🥊 A ${r.rivalDesistiu} não aguentou e fechou.`);
    if (!r.offline && r.cobrador) { aviso(`🕴️ O cobrador voltou: −${R$int(r.cobrador.reduce((a, c) => a + c.total, 0))}`); Som.tocar('sucesso'); }
    if (r.newProblems || r.forced.length || r.crisis || r.protestos || r.aVistaVenceu || r.cobrador || r.agiotaVisita || r.rivalAbriu || r.rivalDesistiu) salvar();
    if (resumoGuardado && !janelaAtual) mostrarResumoGuardado();
    depoisDeAcaoLeve();
    fecharEncomenda();
  }
  function depoisDeAcaoLeve() {
    checarConquistasNovas();
    for (const k of E.checkAchievements(s)) { aviso(`🏆 ${C.conquistas[k].nome} · ${C.conquistas[k].bonus}`, 'ouro'); cena.evento('conquista'); Som.tocar('conquista'); }
    desenhar();
    if (!janelaAtual) verificarEstado();
  }

  function iniciarSessao() {
    tique();
    salvar();
    if (saveEstragado) { saveEstragado = false; mostrarEstragado(); return; }
    if (!s.tutorialDone && !janelaAtual) setTimeout(iniciarTutorial, 600);
  }

  iniciarSessao();
  setInterval(tique, 250);
  setInterval(salvar, 5000);
  document.addEventListener('visibilitychange', () => {
    Som.pausar(document.hidden);
    if (document.hidden) salvar();
    else tique(); // voltou: calcula o tempo fora
  });
  window.addEventListener('pagehide', salvar);

  // Funciona offline e permite instalar na tela inicial
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
