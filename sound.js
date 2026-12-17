// Sons do jogo, gerados na hora (sem arquivos de áudio).
// No iPhone o som só começa depois do primeiro toque na tela,
// e respeita a chave de silencioso do aparelho.
(function (root) {
  let ctx = null;
  let ligado = true;
  let ultimo = {}; // evita repetir o mesmo som muitas vezes seguidas
  let oculto = false; // jogo em segundo plano: nada toca nem reacende o áudio

  function contexto() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (parado() && !oculto) retomar();
    return ctx;
  }
  // No iPhone, uma ligação (ou o Siri, ou outro app tocando) deixa o áudio "interrupted", não "suspended"
  const parado = () => ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted');
  function retomar() { try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* Safari antigo */ } }
  let falhouAntes = false;

  // Desbloqueia o áudio no toque (exigência do iPhone). Se o toque anterior tentou religar e o som
  // continuou parado (acontece depois de uma ligação), troca o áudio por um novo, dentro deste toque.
  function desbloquear() {
    if (oculto) return;
    if (ctx && falhouAntes && ctx.state !== 'running') {
      try { ctx.close(); } catch (e) { /* já fechado */ }
      ctx = null; amb = null; falhouAntes = false;
    }
    if (ctx && ctx.state === 'closed') { ctx = null; amb = null; }
    const c = contexto();
    if (c && c.state !== 'running') setTimeout(() => { falhouAntes = !!ctx && ctx.state !== 'running' && !oculto; }, 500);
    if (c) {
      const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
    }
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) =>
    root.addEventListener(ev, desbloquear, { once: false, passive: true }));

  // Uma nota: frequência, início (s), duração (s), tipo de onda, volume
  function nota(freq, inicio, dur, tipo, vol, freqFinal) {
    const c = ctx;
    const t0 = c.currentTime + inicio;
    const o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (freqFinal) o.frequency.exponentialRampToValueAtTime(freqFinal, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  // Ruído (chiado, secador, cortina): um pedaço curto filtrado
  let bufRuido = null;
  function ruidoBuffer() {
    if (!bufRuido) {
      bufRuido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = bufRuido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return bufRuido;
  }
  function ruido(inicio, dur, vol, freq, freqFinal) {
    const t0 = ctx.currentTime + inicio;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = ruidoBuffer();
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0);
    if (freqFinal) f.frequency.exponentialRampToValueAtTime(freqFinal, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  const SONS = {
    clique: () => nota(660, 0, 0.05, 'triangle', 0.06),
    moeda: () => { const v = 0.94 + Math.random() * 0.14; nota(1320 * v, 0, 0.07, 'square', 0.05); nota(1760 * v, 0.06, 0.12, 'square', 0.05); },
    porta: () => { nota(2349, 0, 0.6, 'sine', 0.035); nota(3136, 0.01, 0.35, 'sine', 0.015); },
    prateleira: () => { nota(160, 0, 0.09, 'triangle', 0.09, 110); nota(240, 0.05, 0.06, 'triangle', 0.05); },
    // Peças dos ramos
    'peca-vitrine': () => [880, 1175, 1568].forEach((f, i) => nota(f, i * 0.06, 0.25, 'sine', 0.05)),
    'peca-forno': () => { nota(1760, 0, 0.18, 'sine', 0.07); nota(1760, 0.25, 0.3, 'sine', 0.06); },
    'peca-ilha': () => { nota(700, 0, 0.06, 'square', 0.04); nota(1050, 0.07, 0.1, 'square', 0.04); },
    'peca-provador': () => { ruido(0, 0.25, 0.05, 3000); nota(988, 0.15, 0.3, 'triangle', 0.05); },
    'peca-elevador': () => { nota(90, 0, 0.5, 'sawtooth', 0.04, 140); nota(1200, 0.45, 0.08, 'square', 0.03); },
    'peca-cadeira': () => { ruido(0, 0.6, 0.04, 1800, 4000); },
    'peca-moto': () => { nota(440, 0, 0.12, 'square', 0.05); nota(440, 0.18, 0.18, 'square', 0.05); },
    'peca-balcao': () => { ruido(0, 0.12, 0.05, 5000); nota(1319, 0.1, 0.2, 'triangle', 0.05); },
    'peca-sabores': () => nota(300, 0, 0.12, 'sine', 0.1, 900),
    'peca-banheira': () => [0, 0.08, 0.15, 0.24].forEach((t, i) => nota(400 + i * 180, t, 0.08, 'sine', 0.06, 900 + i * 200)),
    // Pets
    'pet-gato': () => nota(700, 0, 0.45, 'triangle', 0.05, 520),
    'pet-cachorro': () => { nota(330, 0, 0.09, 'sawtooth', 0.06, 220); nota(350, 0.16, 0.1, 'sawtooth', 0.06, 230); },
    'pet-papagaio': () => { nota(1600, 0, 0.08, 'square', 0.04, 2200); nota(2000, 0.1, 0.12, 'square', 0.04, 1500); },
    'pet-coelho': () => nota(1200, 0, 0.06, 'sine', 0.05, 1800),
    'pet-aquario': () => [0, 0.1, 0.22].forEach((t, i) => nota(500 + i * 150, t, 0.07, 'sine', 0.05, 1100)),
    'pet-faisca': () => { nota(140, 0, 0.45, 'sawtooth', 0.06, 90); ruido(0.05, 0.35, 0.04, 900); },
    caixa: () => { nota(988, 0, 0.08, 'square', 0.05); nota(1319, 0.07, 0.08, 'square', 0.05); nota(1976, 0.14, 0.22, 'triangle', 0.07); },
    vip: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.07, 0.25, 'triangle', 0.09)),
    perda: () => { nota(440, 0, 0.12, 'sawtooth', 0.05, 330); nota(330, 0.1, 0.2, 'sawtooth', 0.05, 220); },
    erro: () => { nota(180, 0, 0.25, 'sawtooth', 0.08, 110); nota(150, 0.05, 0.3, 'square', 0.04, 90); },
    alerta: () => { nota(880, 0, 0.09, 'square', 0.05); nota(880, 0.14, 0.09, 'square', 0.05); },
    sino: () => { nota(1568, 0, 0.5, 'sine', 0.06); nota(2093, 0.02, 0.4, 'sine', 0.03); },
    melhoria: () => [392, 523, 659, 784].forEach((f, i) => nota(f, i * 0.05, 0.14, 'triangle', 0.08)),
    frenesi: () => { nota(220, 0, 0.35, 'sawtooth', 0.05, 880); [659, 784, 988, 1319].forEach((f, i) => nota(f, 0.25 + i * 0.06, 0.18, 'square', 0.04)); },
    conquista: () => [523, 659, 784, 1047].forEach((f, i) => { nota(f, i * 0.1, 0.35, 'triangle', 0.09); nota(f * 2, i * 0.1, 0.2, 'sine', 0.03); }),
    vitoria: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.11, i === 6 ? 0.7 : 0.18, 'triangle', 0.1)),
    crise: () => { nota(300, 0, 0.6, 'sawtooth', 0.06, 120); nota(200, 0.3, 0.7, 'sine', 0.06, 80); },
    sucesso: () => { nota(523, 0, 0.12, 'triangle', 0.08); nota(784, 0.1, 0.25, 'triangle', 0.08); },
    falha: () => { nota(392, 0, 0.15, 'triangle', 0.07); nota(311, 0.13, 0.3, 'triangle', 0.07); },
    pop: () => nota(500, 0, 0.08, 'sine', 0.08, 900),
  };

  // ---------- Ambiente: burburinho e chuva (criados uma vez; só o volume muda) ----------
  const INTERVALO = { porta: 2000 }; // sons que não podem repetir rápido
  let amb = null;
  function ambienteNos() {
    if (amb) return amb;
    const mk = (tipo, freq, q) => {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = ruidoBuffer(); src.loop = true;
      f.type = tipo; f.frequency.value = freq; if (q) f.Q.value = q;
      g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      return g;
    };
    amb = { burburinho: mk('bandpass', 420, 0.8), chuva: mk('highpass', 1800) };
    return amb;
  }
  function ajustar(g, alvo) { g.gain.setTargetAtTime(alvo, ctx.currentTime, 0.6); }

  // ---------- Música: caixinha de música curta, em repetição ----------
  const MELODIA = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587];
  const BAIXO = [131, 131, 175, 175, 147, 147, 196, 196];
  let musica = { ligada: false, passo: 0, proxima: 0, timer: null, bpm: 84 };
  function agendarMusica() {
    if (!ctx || ctx.state !== 'running') return;
    const dur = 60 / musica.bpm / 2; // colcheias
    if (musica.proxima < ctx.currentTime) musica.proxima = ctx.currentTime + 0.05;
    while (musica.proxima < ctx.currentTime + 0.4) {
      const i = musica.passo % MELODIA.length, ini = musica.proxima - ctx.currentTime;
      if (i % 4 !== 3) nota(MELODIA[i], ini, dur * 1.6, 'triangle', 0.018);
      if (i % 2 === 0) nota(BAIXO[(i / 2) % BAIXO.length], ini, dur * 1.9, 'sine', 0.02);
      musica.passo++; musica.proxima += dur;
    }
  }

  root.Som = {
    // Estado do ambiente a cada tique: clientes na cena, chuva e se a loja está aberta
    ambiente({ clientes = 0, chuva = false, ativo = true } = {}) {
      if (!ctx || ctx.state !== 'running' || oculto) return;
      const on = ligado && ativo;
      if (!amb && !on) return;
      const a = ambienteNos();
      ajustar(a.burburinho, on ? Math.min(clientes, 6) * 0.004 : 0);
      ajustar(a.chuva, on && chuva ? 0.022 : 0);
    },
    musica(liga, { noite = false, frenesi = false } = {}) {
      const quer = !!liga && ligado;
      musica.bpm = frenesi ? 120 : noite ? 66 : 84;
      if (quer && !musica.timer) { musica.proxima = 0; musica.timer = setInterval(agendarMusica, 150); }
      if (!quer && musica.timer) { clearInterval(musica.timer); musica.timer = null; }
    },
    // Jogo em segundo plano: tudo em silêncio até voltar
    pausar(esconder) {
      oculto = !!esconder;
      if (!ctx) return;
      if (oculto) { if (ctx.state === 'running') ctx.suspend(); }
      else if (parado()) retomar();
    },
    _estado() { return ctx ? ctx.state : 'sem-audio'; },
    _forcarEstado(e) { if (ctx) ctx.state = e; }, // só para os testes
    get nosAmbiente() { return amb ? 2 : 0; },
    tocar(nome) {
      if (!ligado || oculto || !SONS[nome]) return;
      const agora = Date.now();
      if (ultimo[nome] && agora - ultimo[nome] < (INTERVALO[nome] || 70)) return;
      ultimo[nome] = agora;
      try { if (contexto()) SONS[nome](); } catch (e) { /* sem som, sem problema */ }
    },
    ligar(v) { ligado = !!v; if (!ligado) { this.ambiente({ ativo: false }); this.musica(false); } },
    get ligado() { return ligado; },
  };
})(typeof self !== 'undefined' ? self : this);
