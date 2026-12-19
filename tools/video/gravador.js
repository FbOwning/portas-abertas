// Gravador dos vídeos do TikTok: abre o jogo no navegador, grava cada segmento em
// alta resolução e mostra as legendas no ritmo da narração (a voz manda no tempo).
// Uso (normalmente pelo fazer_video.sh):  node gravador.js <video> <pasta>
//   <video> = nome em videos/<video>.js e roteiros/<video>.json
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const URL_JOGO = process.env.URL_JOGO || 'http://localhost:8766/';
const FOLGA = 0.3; // segundos entre uma fala e a próxima
const CSS = `
#avisos{display:none!important}
#leg{position:fixed;left:0;right:0;top:350px;z-index:99999;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
#leg .l{font:900 34px/1.05 system-ui,sans-serif;color:#fff;padding:8px 14px;border-radius:14px;text-align:center;max-width:360px;
  text-shadow:0 3px 0 rgba(0,0,0,.35);box-shadow:0 6px 0 rgba(0,0,0,.25);animation:pop .45s cubic-bezier(.2,1.6,.4,1) both}
#leg .l.b{font-size:26px;animation-delay:.18s}
@keyframes pop{0%{transform:scale(.2) rotate(-6deg);opacity:0}70%{transform:scale(1.12) rotate(2deg);opacity:1}100%{transform:scale(1) rotate(-2deg)}}
#flash{position:fixed;inset:0;background:#fff;z-index:99998;pointer-events:none;animation:fl .35s ease-out forwards}
@keyframes fl{from{opacity:.9}to{opacity:0}}
body.treme main{animation:tr .5s linear 2}
@keyframes tr{0%,100%{transform:none}20%{transform:translate(-5px,3px) rotate(-.6deg)}40%{transform:translate(5px,-3px) rotate(.6deg)}60%{transform:translate(-4px,-2px)}80%{transform:translate(4px,2px)}}
body.zoom main{transform-origin:50% 22%;animation:zm 3s ease-out forwards}
@keyframes zm{from{transform:scale(1.25)}to{transform:scale(1)}}
#fim{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
  background:radial-gradient(circle at 50% 40%,#3f7d5d,#1f3b2d);color:#fff;text-align:center;font-family:system-ui,sans-serif}
#fim .ico{font-size:96px;animation:pula .9s ease-in-out infinite alternate}
#fim .t{font:900 40px/1 system-ui;animation:pop .5s cubic-bezier(.2,1.6,.4,1) both}
#fim .s{font:900 30px/1.1 system-ui;color:#1f3b2d;background:#ffd54a;padding:10px 18px;border-radius:16px;animation:pop .5s .25s cubic-bezier(.2,1.6,.4,1) both}
#fim .c{font:800 26px/1.2 system-ui;animation:pop .5s .5s cubic-bezier(.2,1.6,.4,1) both}
@keyframes pula{from{transform:translateY(0) rotate(-4deg)}to{transform:translateY(-14px) rotate(4deg)}}
`;
const POSICAO = { baixo: 350, rodape: 470, topo: 90, alto: 40 };

async function main() {
  const [nome, pasta] = process.argv.slice(2);
  const roteiro = JSON.parse(fs.readFileSync(path.join(__dirname, 'roteiros', nome + '.json'), 'utf8'));
  const dur = JSON.parse(fs.readFileSync(path.join(pasta, 'duracoes.json'), 'utf8')).duracoes;
  const falas = Object.fromEntries(roteiro.falas.map((f) => [f.id, f]));
  const video = require(path.join(__dirname, 'videos', nome + '.js'));
  const tempos = {}; const partes = []; let acumulado = 0;
  const b = await chromium.launch();

  async function segmento(i, def) {
    const prep = await b.newContext({ viewport: { width: 390, height: 844 } });
    let p = await prep.newPage(); await p.goto(URL_JOGO); await p.waitForTimeout(500);
    await p.evaluate(([base, mut]) => {
      const k = 'portas-abertas-save-v1'; const s = JSON.parse(localStorage.getItem(k));
      const agora = Date.now();
      Object.assign(s, { tutorialDone: true, cash: 52000, nextEventAt: agora + 1e8, nextOrderAt: agora + 1e8, nextProblemAt: agora + 1e8, problems: [], nextId: 9000 });
      s.staff = { caixa: true, vendedor: true, estoquista: true }; s.earnedThisRun = 0;
      s.peca = { pedeAte: agora + 120000, proximoPedido: agora, bonus: null, poderAte: 0, poderProntoEm: 0 };
      s.settings.novidades = 99;
      s.settings.pecasVistas = { loja: 1, padaria: 1, mercadinho: 1, oficina: 1, sorveteria: 1, salao: 1, petshop: 1, pizzaria: 1, farmacia: 1, roupas: 1 };
      s.daily.bonusPendente = 0; s.alfa = false; s.settings.pet = 'cachorro';
      (new Function('s', base + ';' + mut))(s);
      localStorage.setItem(k, JSON.stringify(s));
    }, [video.saveBase || '', def.save || '']);
    const estado = await prep.storageState(); await prep.close();
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, storageState: estado });
    if (def.script || video.script) await ctx.addInitScript(def.script || video.script); // ex.: nuvem falsa para gravar o login
    p = await ctx.newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(URL_JOGO); await p.waitForTimeout(1500);
    await p.evaluate((css) => {
      const f = document.querySelector('#janela [data-acao="fechar"]'); if (f) f.click();
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      window.leg = (a, cor, b2, cor2, top) => { let d = document.getElementById('leg'); if (d) d.remove(); if (!a) return;
        d = document.createElement('div'); d.id = 'leg'; d.style.top = top + 'px';
        d.innerHTML = `<div class="l" style="background:${cor}">${a}</div>` + (b2 ? `<div class="l b" style="background:${cor2 || '#1f3b2d'}">${b2}</div>` : '');
        document.body.appendChild(d); };
      window.flash = () => { const f = document.createElement('div'); f.id = 'flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 400); };
      window.treme = () => { document.body.classList.remove('treme'); void document.body.offsetWidth; document.body.classList.add('treme'); };
      window.zoom = () => document.body.classList.add('zoom');
      window.fim = (html) => { const d = document.createElement('div'); d.id = 'fim'; d.innerHTML = html; document.body.appendChild(d); };
    }, CSS);
    await p.waitForTimeout(700);
    const quadros = []; const cdp = await ctx.newCDPSession(p);
    cdp.on('Page.screencastFrame', (f) => { quadros.push({ t: Date.now() / 1000, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 780, maxHeight: 1688 });
    while (!quadros.length) await p.waitForTimeout(20);
    const t0 = quadros[0].t;
    // Mostra a legenda da fala e marca o momento em que a voz entra.
    // Devolve um objeto com fim(): espera a fala terminar (+ folga) antes de seguir.
    const fala = async (id, efeitos) => {
      const f = falas[id]; if (!f) throw new Error('fala sem roteiro: ' + id);
      const top = POSICAO[f.posicao || 'baixo'];
      await p.evaluate(([f, top, efeitos]) => {
        if (efeitos) for (const e of efeitos) window[e]();
        if (f.final) { leg(''); fim(f.final); } else leg(f.tela, f.cor || '#3c9d77', f.sub, f.corSub, top);
      }, [f, top, efeitos || f.efeitos || []]);
      const inicio = Date.now() / 1000; tempos[id] = +(acumulado + inicio - t0).toFixed(3);
      const termina = inicio + (dur[id] || 1.5) + FOLGA;
      return { fim: async () => { const falta = termina - Date.now() / 1000; if (falta > 0) await p.waitForTimeout(falta * 1000); } };
    };
    const w = (ms) => p.waitForTimeout(ms);
    await def.roteiro({ p, fala, w, clique: (sel) => p.evaluate((sel) => document.querySelector(sel).click(), sel),
      digitar: (sel, txt, ms = 85) => p.locator(sel).pressSequentially(txt, { delay: ms }) });
    const tFim = Date.now() / 1000;
    await cdp.send('Page.stopScreencast'); await ctx.close();
    const dir = path.join(pasta, 'quadros', 's' + i); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    let lista = '';
    quadros.forEach((q, k) => { const n = path.join(dir, String(k).padStart(5, '0') + '.jpg'); fs.writeFileSync(n, Buffer.from(q.d, 'base64'));
      const prox = k < quadros.length - 1 ? quadros[k + 1].t : tFim;
      lista += `file '${n}'\nduration ${Math.max(0.001, prox - q.t).toFixed(4)}\n`; });
    lista += `file '${path.join(dir, String(quadros.length - 1).padStart(5, '0') + '.jpg')}'\n`;
    fs.writeFileSync(dir + '.txt', lista);
    const mp4 = dir + '.mp4';
    execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${dir}.txt" -vf "scale=-2:1920:flags=lanczos,pad=1080:1920:(ow-iw)/2:0:color=0x1f3b2d,fps=30" -c:v libx264 -crf 18 -pix_fmt yuv420p -an "${mp4}"`);
    const d = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${mp4}"`).toString());
    acumulado += d; partes.push(mp4);
    console.log(`segmento ${i}: ${quadros.length} quadros, ${d.toFixed(1)} s`, erros.length ? erros : 'sem erros');
  }

  for (let i = 0; i < video.segmentos.length; i++) await segmento(i + 1, video.segmentos[i]);
  await b.close();
  fs.writeFileSync(path.join(pasta, 'partes.txt'), partes.map((m) => `file '${m}'`).join('\n') + '\n');
  execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${path.join(pasta, 'partes.txt')}" -c copy "${path.join(pasta, 'video-mudo.mp4')}"`);
  fs.writeFileSync(path.join(pasta, 'tempos.json'), JSON.stringify(tempos, null, 2));
  fs.rmSync(path.join(pasta, 'quadros'), { recursive: true, force: true });
  console.log('vídeo mudo:', acumulado.toFixed(1), 's');
}
main().catch((e) => { console.error(e); process.exit(1); });
