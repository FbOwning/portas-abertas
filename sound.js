// Sons do jogo, gerados na hora (sem arquivos de áudio).
// No iPhone o som só começa depois do primeiro toque na tela,
// e respeita a chave de silencioso do aparelho.
(function (root) {
  let ctx = null;
  let ligado = true;
  let ultimo = {}; // evita repetir o mesmo som muitas vezes seguidas

  function contexto() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Desbloqueia o áudio no primeiro toque (exigência do iPhone)
  function desbloquear() {
    const c = contexto();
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

  const SONS = {
    clique: () => nota(660, 0, 0.05, 'triangle', 0.06),
    moeda: () => { nota(1320, 0, 0.07, 'square', 0.035); nota(1760, 0.06, 0.12, 'square', 0.035); },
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

  root.Som = {
    tocar(nome) {
      if (!ligado || !SONS[nome]) return;
      const agora = Date.now();
      if (ultimo[nome] && agora - ultimo[nome] < 70) return;
      ultimo[nome] = agora;
      try { if (contexto()) SONS[nome](); } catch (e) { /* sem som, sem problema */ }
    },
    ligar(v) { ligado = !!v; },
    get ligado() { return ligado; },
  };
})(typeof self !== 'undefined' ? self : this);
