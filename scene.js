// Cena animada da loja: só visual, não mexe nas regras do jogo.
// A tela (ui.js) chama cena.atualizar(...) a cada instante e
// cena.evento(...) quando o jogador faz algo.
(function (root) {
  const PELES = ['#f2c9a0', '#e0a979', '#c68a5e', '#8d5a3b', '#f5d6b8'];
  const CABELOS = ['#3a2a20', '#1f1b18', '#a0522d', '#d9a441', '#6b4a3a', '#9a9a9a'];
  const ROUPAS = ['#4f7cac', '#c8452f', '#8a6bbf', '#3c9d77', '#e0a03a', '#d86a9a', '#5a5f6e'];
  const ITENS = ['#e8833a', '#4f7cac', '#7fd1a3', '#d8a937', '#c8452f', '#8a6bbf'];
  const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
  // Produtos na prateleira de cada ramo (a lojinha usa caixinhas coloridas)
  const PRODUTOS = {
    loja: null,
    padaria: ['🥖', '🥐', '🍞', '🧁', '🍩', '🥨'],
    oficina: ['🔧', '🔩', '🛞', '⚙️', '🪛', '🛢️'],
    salao: ['💅', '🧴', '💄', '✂️', '🪮', '🧼'],
  };

  function svgBoneco(c) {
    return `<svg viewBox="0 0 40 72" width="40" height="72" aria-hidden="true">
      <g class="perna p1"><rect x="14" y="47" width="5.5" height="19" rx="2.7" fill="${c.calca}"/><rect x="13" y="63" width="8" height="4" rx="2" fill="#2a2522"/></g>
      <g class="perna p2"><rect x="20.5" y="47" width="5.5" height="19" rx="2.7" fill="${c.calca}"/><rect x="20" y="63" width="8" height="4" rx="2" fill="#2a2522"/></g>
      <rect x="10" y="26" width="20" height="25" rx="8" fill="${c.roupa}"/>
      ${c.avental ? `<path d="M13 33 h14 v13 a4 4 0 0 1 -4 4 h-6 a4 4 0 0 1 -4 -4z" fill="#fffdf8"/><circle cx="20" cy="38" r="1.6" fill="${c.roupa}"/>` : ''}
      <g class="sacola"><rect x="27" y="40" width="10" height="11" rx="2" fill="#d8a937"/><path d="M29.5 40 v-3 a2.5 2.5 0 0 1 5 0 v3" stroke="#a37b1f" stroke-width="1.4" fill="none"/></g>
      <g class="braco"><rect x="26" y="28" width="5.5" height="16" rx="2.7" fill="${c.roupa}"/><circle cx="28.7" cy="44" r="3" fill="${c.pele}"/></g>
      <circle cx="20" cy="15" r="10.5" fill="${c.pele}"/>
      <path d="${c.franja ? 'M9.5 15 a10.5 10.5 0 0 1 21 -2 q-6 -5 -13 -1 q-4 1 -8 3z' : 'M9.5 14 a10.5 10.5 0 0 1 21 0 q-3 -4 -10.5 -4 t-10.5 4z'}" fill="${c.cabelo}"/>
      ${c.bone ? `<path d="M9 11 a11 9 0 0 1 22 0z" fill="${c.bone}"/><rect x="24" y="9.5" width="10" height="3" rx="1.5" fill="${c.bone}"/>` : ''}
      <circle cx="21.5" cy="15.5" r="1.4" fill="#2a2522"/><circle cx="27" cy="15.5" r="1.4" fill="#2a2522"/>
      <path class="boca feliz" d="M21.5 20 q3 2.6 5.5 0" stroke="#2a2522" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path class="boca triste" d="M21.5 21.5 q3 -2.4 5.5 0" stroke="#2a2522" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="28.5" cy="19" r="1.8" fill="#f08a8a" opacity=".45"/>
    </svg>`;
  }

  class Boneco {
    constructor(cena, opts) {
      this.cena = cena;
      this.x = opts.x;
      this.vel = opts.vel || 55; // px por segundo
      this.alvo = null;
      this.el = document.createElement('div');
      this.el.className = 'boneco ' + (opts.classe || '');
      this.el.innerHTML = `<div class="balao"></div><div class="corpo">${svgBoneco(opts.cores)}</div>`;
      cena.camadas[opts.camada].appendChild(this.el);
      this.desenhar();
    }
    irPara(x, aoChegar) {
      this.alvo = x; this.aoChegar = aoChegar;
      this.el.classList.add('anda');
      this.olharPara(x > this.x ? 'dir' : 'esq');
    }
    olharPara(lado) { this.el.classList.toggle('esq', lado === 'esq'); }
    passo(dt) {
      if (this.alvo == null) return;
      const dx = this.alvo - this.x, d = this.vel * dt;
      if (Math.abs(dx) <= d) {
        this.x = this.alvo; this.alvo = null;
        this.el.classList.remove('anda');
        const cb = this.aoChegar; this.aoChegar = null;
        if (cb) cb();
      } else this.x += Math.sign(dx) * d;
      this.desenhar();
    }
    desenhar() { this.el.style.transform = `translateX(${this.x - 20}px)`; }
    trabalhar(ms, aoTerminar) {
      this.el.classList.add('trabalha');
      clearTimeout(this.tTrab);
      this.tTrab = setTimeout(() => { this.el.classList.remove('trabalha'); if (aoTerminar) aoTerminar(); }, ms);
    }
    emote(txt, ms) {
      const b = this.el.querySelector('.balao');
      b.textContent = txt;
      b.classList.remove('mostra'); void b.offsetWidth; b.classList.add('mostra');
      clearTimeout(this.tEmote);
      this.tEmote = setTimeout(() => b.classList.remove('mostra'), ms || 1500);
    }
    pular() { this.el.classList.remove('pula'); void this.el.offsetWidth; this.el.classList.add('pula'); }
    remover() { this.el.remove(); }
  }

  class Cena {
    constructor(el, opts) {
      this.el = el;
      opts = opts || {};
      this.formatar = opts.formatar || ((v) => 'R$ ' + Math.round(v));
      this.gerarCliente = opts.gerarCliente || (() => ({ valor: 1, vip: false }));
      this.aoComprar = opts.aoComprar || ((c) => c.valor);
      this.info = { vendas: 0, crise: false, falida: false, upgrades: {}, pendentes: 0 };
      el.innerHTML = `
        <div class="parede"></div><div class="chao"></div>
        <div class="luz"></div>
        <div class="prateleira"><div class="tabua t1"></div><div class="tabua t2"></div><div class="itens"></div></div>
        <div class="cartazes"></div>
        <div class="parede-itens"></div>
        <div class="faixa">⚡ FRENESI DE OFERTAS ⚡</div>
        <div class="ev-camada"><div class="chuva"></div><div class="bandeirinhas"></div><div class="flash"></div><div class="caminhao">🚚</div></div>
        <div class="porta"><div class="vidro"></div><div class="placa">ABERTO</div></div>
        <div class="camada fundo-bonecos"></div>
        <div class="balcao"><div class="caixa-reg"></div><div class="papeis"></div><div class="sino">🛎️</div><div class="planta">🪴</div></div>
        <div class="camada frente-bonecos"></div>
        <div class="camada efeitos"></div>
        <div class="escuro"><div class="nuvem">🌧️</div></div>
        <div class="portao"><span>FECHADO</span></div>`;
      this.camadas = {
        fundo: el.querySelector('.fundo-bonecos'),
        frente: el.querySelector('.frente-bonecos'),
        efeitos: el.querySelector('.efeitos'),
      };
      this.medir();
      window.addEventListener('resize', () => { this.medir(); this.reposicionar(); });

      this.funcionarios = [];
      this.clientes = [];
      this.proximoCliente = 2;
      this.ocioso = 5;
      this.definirFuncionarios(1);
      this.ultimo = performance.now();
      const loop = (t) => {
        const dt = Math.min(0.1, (t - this.ultimo) / 1000);
        this.ultimo = t;
        if (!document.hidden) this.tique(dt);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    medir() {
      this.W = this.el.clientWidth || 360;
      this.balcaoX = this.W * 0.42;            // centro do balcão
      this.pratX = this.W * 0.16;              // frente da prateleira
      this.portaX = this.W - 36;               // entrada
      this.filaX = this.balcaoX + 54;          // onde o cliente para
    }

    // Equipe: o dono (sempre) + um boneco por funcionário contratado.
    definirEquipe(roupas) {
      const chave = roupas.join(',');
      if (chave === this.chaveEquipe) return;
      this.chaveEquipe = chave;
      this.roupas = roupas;
      while (this.funcionarios.length > 1) this.funcionarios.pop().remover();
      const antes = this.funcionarios.length;
      this.definirFuncionarios(1 + roupas.length);
      for (let i = Math.max(1, antes); i < this.funcionarios.length; i++) {
        const f = this.funcionarios[i];
        f.el.classList.add('chega'); f.pular(); f.emote('👋', 1500);
      }
    }

    definirFuncionarios(n) {
      while (this.funcionarios.length < n) {
        const i = this.funcionarios.length;
        const f = new Boneco(this, {
          camada: 'fundo', classe: 'funcionario', x: this.casa(i), vel: 60,
          cores: { pele: i === 0 ? PELES[0] : sorteia(PELES), cabelo: i === 0 ? CABELOS[0] : sorteia(CABELOS),
            roupa: i === 0 ? '#2d5a43' : (this.roupas && this.roupas[i - 1]) || sorteia(ROUPAS), calca: '#3b3b4a',
            avental: true, bone: i === 0 ? '#e8833a' : null, franja: i % 2 === 1 },
        });
        f.indice = i; f.ocupado = false;
        this.funcionarios.push(f);
      }
      while (this.funcionarios.length > n) this.funcionarios.pop().remover();
    }
    // Onde cada um fica parado: dono e 1º funcionário atrás do balcão, os outros perto da prateleira
    casa(i) {
      const lugares = [this.balcaoX - 2, this.balcaoX - 34, this.pratX + 30, this.pratX - 20];
      return lugares[i] != null ? lugares[i] : this.balcaoX - 8 - i * 12;
    }
    reposicionar() { this.funcionarios.forEach((f, i) => { if (!f.ocupado) { f.x = this.casa(i); f.desenhar(); } }); }

    // ---------- Estado vindo do jogo ----------
    atualizar(info) {
      const antes = this.info;
      this.info = info;
      const u = info.upgrades;
      this.el.classList.toggle('em-crise', info.crise);
      this.el.classList.toggle('falida', info.falida);
      this.el.classList.toggle('frenesi', !!info.frenesi);
      if (info.evento !== antes.evento) {
        ['chuva', 'feriado', 'influenciador', 'fornecedor'].forEach((e) => this.el.classList.toggle('ev-' + e, info.evento === e));
        if (info.evento === 'chuva') this.funcionarios.forEach((f) => f.emote('☔', 1800));
        if (info.evento === 'feriado') this.festa('🎉');
        if (info.evento === 'influenciador') this.funcionarios.forEach((f) => f.emote('🤩', 1800));
        if (info.evento === 'fornecedor') { this.caixaEntrega(); this.funcionarios.forEach((f) => f.emote('🚚', 1800)); }
      }
      if (info.frenesi && !antes.frenesi) this.proximoCliente = 0.1;
      // Evoluções novas aparecem na parede
      const enfeites = [['contador', '🧮'], ['lojaOnline', '💻'], ['megafone', '📢']]
        .filter(([k]) => (u[k] || 0) >= 1).map(([, e]) => e).join('');
      const pe = this.el.querySelector('.parede-itens');
      if (pe.dataset.v !== enfeites) {
        if (pe.dataset.v !== undefined) pe.classList.add('novo');
        pe.dataset.v = enfeites; pe.textContent = enfeites;
        setTimeout(() => pe.classList.remove('novo'), 700);
      }
      this.el.querySelector('.placa').textContent = info.crise ? 'CRISE' : info.falida ? 'FECHADO' : 'ABERTO';

      // Prateleira: mais estoque, mais produtos
      const nItens = Math.min(14, 5 + (u.estoque || 0));
      const itens = this.el.querySelector('.itens');
      const ramo = info.ramo || 'loja';
      if (ramo !== this.ramoAtual) {
        Object.keys(PRODUTOS).forEach((r) => this.el.classList.toggle('ramo-' + r, r === ramo));
        this.ramoAtual = ramo;
        itens.innerHTML = '';
      }
      if (itens.children.length !== nItens) {
        const tinha = itens.children.length;
        const emojis = PRODUTOS[ramo];
        itens.innerHTML = Array.from({ length: nItens }, (_, i) => emojis
          ? `<i class="emo ${i >= tinha && tinha > 0 ? 'novo' : ''}">${emojis[i % emojis.length]}</i>`
          : `<i class="${i >= tinha && tinha > 0 ? 'novo' : ''}" style="background:${ITENS[i % ITENS.length]};height:${12 + ((i * 7) % 3) * 4}px"></i>`).join('');
      }
      if (info.equipe) this.definirEquipe(info.equipe);
      // Divulgação: cartazes na parede
      const nCart = Math.min(5, u.divulgacao || 0);
      const cart = this.el.querySelector('.cartazes');
      if (cart.children.length !== nCart) {
        const tinha = cart.children.length;
        const textos = ['%', 'OFERTA', '★', 'NOVO', '2x1'];
        cart.innerHTML = Array.from({ length: nCart }, (_, i) =>
          `<b class="${i >= tinha && tinha > 0 ? 'novo' : ''}" style="background:${['#e8833a', '#c8452f', '#4f7cac', '#3c9d77', '#d8a937'][i]}">${textos[i]}</b>`).join('');
      }
      // Atendimento: sininho e plantinha
      this.el.querySelector('.sino').classList.toggle('on', (u.atendimento || 0) >= 1);
      this.el.querySelector('.planta').classList.toggle('on', (u.atendimento || 0) >= 3);
      // Papéis de problemas em cima do balcão
      const pap = this.el.querySelector('.papeis');
      if (pap.children.length !== info.pendentes) {
        pap.innerHTML = Array.from({ length: info.pendentes }, (_, i) => `<i style="transform:rotate(${(i - 1) * 9}deg)"></i>`).join('');
      }
      // Humor do funcionário
      const triste = info.crise || info.falida || info.pendentes >= 3;
      this.funcionarios.forEach((f) => f.el.classList.toggle('triste', triste));
      if (info.crise && !antes.crise) {
        this.funcionarios.forEach((f) => f.emote('😰', 2500));
        this.clientes.forEach((c) => this.mandarEmbora(c));
      }
      if (!info.crise && antes.crise && !info.falida) this.festa('💪');
      if (antes.falida && !info.falida) this.funcionarios.forEach((f) => { f.pular(); f.emote('🎉', 2000); });
    }

    // ---------- Movimento ----------
    tique(dt) {
      const info = this.info;
      const aberta = !info.crise && !info.falida;

      // Clientes chegam no ritmo das vendas
      if (aberta) {
        this.proximoCliente -= dt;
        if (this.proximoCliente <= 0) {
          const intervalo = 60 / Math.max(0.5, info.clientesPorMin || 6);
          if (this.clientes.length < (info.frenesi ? 6 : 4)) {
            this.proximoCliente = intervalo * (0.7 + Math.random() * 0.6);
            this.novoCliente();
          } else this.proximoCliente = 1; // loja cheia: o próximo espera um pouco
        }
      }

      // Fila
      const naFila = this.clientes.filter((c) => c.estado !== 'saindo');
      naFila.forEach((c, i) => {
        const lugar = Math.min(this.portaX - 6, this.filaX + i * (this.info.frenesi ? 22 : 30));
        if (c.estado === 'entrando' || c.estado === 'esperando') {
          if (Math.abs(c.x - lugar) > 1 && c.alvo !== lugar) {
            c.estado = 'entrando';
            c.irPara(lugar, () => { c.estado = 'esperando'; c.olharPara('esq'); });
          }
        }
      });

      // Funcionários: atendem quem está na frente; se ninguém, vão repor estoque
      for (const f of this.funcionarios) {
        if (f.ocupado) continue;
        const primeiro = naFila.find((c) => c.estado === 'esperando' && !c.atendido);
        if (aberta && primeiro) {
          primeiro.atendido = true;
          f.ocupado = true;
          f.olharPara('dir');
          f.trabalhar(primeiro.vip ? 1100 : info.frenesi ? 350 : 650, () => {
            const ganho = this.aoComprar(primeiro);
            if (ganho > 0) {
              if (primeiro.vip) {
                this.flutuar('+' + this.formatar(ganho), 'ganho vip', this.balcaoX + 10, 62);
                this.moeda(false, 7);
                this.festa('🤑');
              } else {
                this.flutuar('+' + this.formatar(ganho), 'ganho', this.balcaoX + 10, 70);
                this.moeda();
              }
            }
            primeiro.el.classList.add('com-sacola');
            primeiro.emote(primeiro.vip ? '😍' : Math.random() < 0.5 ? '😊' : '🛍️', 900);
            this.mandarEmbora(primeiro);
            f.ocupado = false;
          });
          continue;
        }
      }
      this.ocioso -= dt;
      if (this.ocioso <= 0) {
        this.ocioso = 6 + Math.random() * 7;
        const f = this.funcionarios.find((x) => !x.ocupado);
        if (f && aberta && !naFila.some((c) => c.estado === 'esperando')) this.reporEstoque(f);
      }

      this.funcionarios.forEach((f) => f.passo(dt));
      this.clientes.forEach((c) => c.passo(dt));
    }

    novoCliente() {
      const compra = this.gerarCliente();
      const vip = !!compra.vip;
      const c = new Boneco(this, {
        camada: 'frente', classe: 'cliente' + (vip ? ' vip' : ''), x: this.portaX, vel: (vip ? 45 : 50 + Math.random() * 20) * (this.info.frenesi ? 1.6 : 1),
        cores: vip
          ? { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: '#2a2a33', calca: '#2a2a33', franja: false, bone: null }
          : { pele: sorteia(PELES), cabelo: sorteia(CABELOS), roupa: sorteia(ROUPAS), calca: sorteia(['#3b3b4a', '#2f4f6f', '#5b4636']),
            franja: Math.random() < 0.5, bone: Math.random() < 0.2 ? sorteia(ROUPAS) : null },
      });
      c.estado = 'entrando';
      c.valor = compra.valor;
      c.vip = vip;
      c.el.classList.add('chega');
      if (vip) {
        c.el.insertAdjacentHTML('afterbegin', '<div class="coroa">👑</div>');
        setTimeout(() => c.emote('💎', 1600), 300);
        this.el.classList.remove('brilho-vip'); void this.el.offsetWidth; this.el.classList.add('brilho-vip');
        if (this.aoVip) this.aoVip(c);
      }
      this.clientes.push(c);
    }

    mandarEmbora(c) {
      c.estado = 'saindo';
      c.irPara(this.portaX, () => {
        c.el.classList.add('vai');
        setTimeout(() => { c.remover(); this.clientes = this.clientes.filter((x) => x !== c); }, 350);
      });
    }

    reporEstoque(f, emoji) {
      if (f.ocupado) return;
      f.ocupado = true;
      if (emoji) f.emote(emoji, 1200);
      f.irPara(this.pratX + ((f.indice || 0) % 2 ? 22 : -8), () => {
        f.olharPara('esq');
        f.trabalhar(1200, () => {
          f.irPara(this.casa(f.indice), () => { f.olharPara('dir'); f.ocupado = false; });
        });
      });
    }

    // ---------- Efeitos ----------
    flutuar(txt, classe, x, y) {
      const d = document.createElement('div');
      d.className = 'flutua ' + (classe || '');
      d.textContent = txt;
      d.style.left = x + 'px'; d.style.top = y + 'px';
      this.camadas.efeitos.appendChild(d);
      setTimeout(() => d.remove(), 1600);
    }
    moeda(saindo, quantas) {
      for (let i = 0; i < (quantas || (saindo ? 4 : 1)); i++) {
        const m = document.createElement('div');
        m.className = 'moeda' + (saindo ? ' sai' : '');
        m.style.left = (this.balcaoX + 18 + (Math.random() * 20 - 10)) + 'px';
        m.style.animationDelay = (i * 0.08) + 's';
        this.camadas.efeitos.appendChild(m);
        setTimeout(() => m.remove(), 1200);
      }
    }
    festa(emoji) {
      const cores = ['#e8833a', '#7fd1a3', '#d8a937', '#4f7cac', '#c8452f'];
      for (let i = 0; i < 26; i++) {
        const p = document.createElement('i');
        p.className = 'confete';
        p.style.left = (Math.random() * this.W) + 'px';
        p.style.background = cores[i % cores.length];
        p.style.animationDelay = (Math.random() * 0.4) + 's';
        p.style.setProperty('--gira', (Math.random() * 720 - 360) + 'deg');
        this.camadas.efeitos.appendChild(p);
        setTimeout(() => p.remove(), 2200);
      }
      this.funcionarios.forEach((f) => { f.pular(); if (emoji) f.emote(emoji, 1800); });
    }
    tremer() { this.el.classList.remove('treme'); void this.el.offsetWidth; this.el.classList.add('treme'); }

    // ---------- O jogador fez algo ----------
    evento(tipo, dados) {
      dados = dados || {};
      const f = this.funcionarios[0];
      switch (tipo) {
        case 'melhoria':
          if (dados.chave === 'estoque') {
            this.caixaEntrega();
            if (f) this.reporEstoque(f, '📦');
          } else if (dados.chave === 'divulgacao') {
            if (f) { f.pular(); f.emote('📣', 1500); }
            this.proximoCliente = 0.2; // chega gente logo
            setTimeout(() => { if (this.clientes.length < 4 && !this.info.crise && !this.info.falida) this.novoCliente(); }, 900);
          } else {
            if (f) { f.pular(); f.emote('⭐', 1500); }
            this.flutuar('Atendimento melhor!', 'info', this.balcaoX - 40, 40);
          }
          if (dados.custo) this.flutuar('−' + this.formatar(dados.custo), 'gasto', this.balcaoX + 10, 70);
          break;
        case 'pagar': {
          const emo = { boleto: '🧾', calote: '😤', fiscal: '😓' }[dados.tipo] || '💸';
          if (f) f.emote(emo, 1500);
          this.moeda(true);
          this.flutuar('−' + this.formatar(dados.valor), 'gasto', this.balcaoX + 10, 70);
          if (dados.tipo === 'fiscal') this.tremer();
          break;
        }
        case 'negociou':
          if (dados.perfeito) { this.festa('🤝'); this.flutuar('Sem juros!', 'ganho', this.balcaoX - 30, 40); }
          else if (f) f.emote(dados.desconto > 0 ? '🙂' : '😬', 1500);
          break;
        case 'problema':
          if (f) { f.emote('❗', 1800); f.pular(); }
          break;
        case 'cobrado':
          this.tremer();
          if (f) f.emote('😱', 1800);
          this.moeda(true);
          break;
        case 'crise-acao':
          if (dados.sucesso) { this.moeda(); this.flutuar('+' + this.formatar(dados.valor), 'ganho', this.balcaoX + 10, 70); }
          else if (f) f.emote('🙅', 1500);
          break;
        case 'frenesi':
          this.festa('⚡');
          this.flutuar('FRENESI!', 'vip', this.W / 2, 50);
          break;
        case 'conquista':
          this.festa('🏆');
          break;
        case 'toque':
          if (f) f.emote(sorteia(['👋', '😄', '🙌', '💼', '👍']), 1000);
          if (f) f.pular();
          break;
      }
    }

    caixaEntrega() {
      const b = document.createElement('div');
      b.className = 'entrega';
      b.textContent = '📦';
      b.style.left = (this.pratX - 12) + 'px';
      this.camadas.efeitos.appendChild(b);
      setTimeout(() => b.remove(), 1400);
    }
  }

  root.Cena = Cena;
})(typeof self !== 'undefined' ? self : this);
