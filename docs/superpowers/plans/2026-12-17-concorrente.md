# Concorrente na rua — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Uma loja rival abre uma vez por loja (a partir da 2ª), rouba 20% dos clientes e sai com uma disputa
(minigame de 10 s) ou desiste sozinha em 6 h.

**Architecture:** Estado `s.rival` só da loja atual (não vai em `PERSISTENTE`, então vender/falir zera). O motor
abre o rival em `advance`, aplica o fator de clientes em `baseClientsPerMin` (vale com o jogo fechado) e resolve
a disputa por uma função pura que recebe o placar do minigame. A UI mostra o cartão, o minigame e os avisos; a
cena mostra o panfleteiro.

**Tech Stack:** JS puro (PWA), `node:test`, Playwright para conferir no navegador.

**Spec:** `docs/superpowers/specs/2026-12-17-concorrente-design.md`

## Global Constraints
- Textos em português do Brasil; números só em `config.js`.
- Uma entrega: `NOVIDADES = 22` (`ui.js`), cache `portas-abertas-v46` (`sw.js`).
- Ritmo no simulador (14 dias, 20 jogadores, `PECA=ativo`): cair no máximo 3% (hoje 13,7 lojas).
- Saves antigos (sem `rival`) carregam sem erro.

## Review Focus
- Rival aberto e o jogo fechado por mais de 6 h: na volta ele já desistiu e o aviso aparece no resumo da volta.
- Disputa chamada antes da espera de 15 min, com o rival já fechado ou na crise: não faz nada (retorna `null`).
- Vender a loja / falir com o rival aberto: a loja nova começa sem rival.
- Placar inválido vindo da UI (negativo, NaN, enorme): tratado como 0 / limitado ao total de clientes da disputa.
- Loja nº 1 nunca tem rival, mesmo passando de 30% da meta.

---

### Task 1: Rival no motor (abrir, efeito, desistir)

**Files:**
- Modify: `config.js` (bloco novo `concorrente`, perto de `agiota`)
- Modify: `engine.js`
- Test: `tests/concorrente.test.js` (novo)

**Interfaces:**
- Produces:
  - `C.concorrente = { aPartirDaLoja: 2, metaPct: 0.30, roubaClientes: 0.20, desisteHoras: 6, tentarDeNovoMin: 15, premioMinutos: 30, disputa: { segundos: 10, porSegundo: [1.2, 0.08, 2.2], travessiaSeg: [2.4, -0.08, 1.4] } }`
    (`[base, por loja depois da 2ª, limite]`).
  - `s.rival`: `null` ou `{ nome: string, desde: ms, ate: ms, tentarEm: ms, status: 'aberto'|'vencido'|'desistiu' }`.
  - `rivalAberto(s) -> boolean` (status `'aberto'` e `s.lastTick < ate`).
  - `rivalTick(s, now, report)`: abre (`report.rivalAbriu = nome`) ou faz desistir (`report.rivalDesistiu = nome`).
  - Exportar `rivalAberto`, `rivalTick`.

- [ ] **Step 1: Testes que falham** em `tests/concorrente.test.js` (padrão de `tests/agiota5b.test.js`):
  - `rival: não abre na loja nº 1` — `s.run = 1; s.earnedThisRun = goal*0.5; E.advance(s, T0+MIN)` → `s.rival === null`.
  - `rival: abre na 2ª loja ao chegar a 30% da meta` — `s.run = 2`; abaixo de 30% não abre; com 30% abre,
    `report.rivalAbriu` é o nome, `s.rival.ate === now + 6*H`, nome ≠ `s.nomeLoja`.
  - `rival: rouba 20% dos clientes, também com o jogo fechado` — `E.clientsPerMin` com rival = 0,8 × sem rival;
    vendas de `advance` fechado por 1 h com rival < sem rival.
  - `rival: desiste sozinho em 6 h` — avança 6 h + 1 min (jogo fechado) → `status 'desistiu'`, `report.rivalDesistiu`,
    clientes voltam ao normal; não reabre depois (`advance` de novo com 90% da meta → continua `'desistiu'`).
  - `rival: vender e falir zeram o rival` — `sellStore` / `restart` → `n.rival === null`.
  - `rival: save antigo sem o campo carrega` — `delete s.rival; E.deserialize(E.serialize(s), T0)` → `rival === null`.
  - `rival: desistência conta também na crise` — com `s.crisis` ativo, `advance` 7 h → `'desistiu'`.
- [ ] **Step 2:** `npm test` → os testes novos falham.
- [ ] **Step 3: Implementar.** `newGame`: `rival: null`. `deserialize`: `rival` inválido vira `null`.
  `baseClientsPerMin` × `(rivalAberto(s) ? 1 - C.concorrente.roubaClientes : 1)`. `rivalTick`: chamado no fim de
  `advance` (ramo normal e ramo de crise/falência); só abre fora da crise/falência, com `s.run >= aPartirDaLoja` e
  `goalProgress(s) >= metaPct`; nome por `storeNameIdea(s.ramo, s.nomeLoja)`.
- [ ] **Step 4:** `npm test` → tudo passa.
- [ ] **Step 5: Commit** `git add config.js engine.js tests/concorrente.test.js && git commit -m "Concorrente: rival abre, rouba clientes e desiste"`

### Task 2: Disputa e série de conquistas

**Files:**
- Modify: `config.js` (série `rivais`), `engine.js`
- Test: `tests/concorrente.test.js`

**Interfaces:**
- Consumes: `s.rival`, `rivalAberto` (Task 1).
- Produces:
  - `rivalDificuldade(s) -> { segundos, porSegundo, travessiaSeg }` (fórmula `[base, passo, limite]` pelo `s.run - 2`).
  - `rivalPodeDisputar(s, now) -> boolean` (aberto, sem crise/falência, `now >= tentarEm`).
  - `rivalDisputa(s, meus, dele, now) -> null | { venceu: true, premio } | { venceu: false, tentarEm }`.
  - `C.series.rivais = { nome: 'Briga de rua', icone: '🥊', categoria: 'Lojas', unidade: 'rivais vencidos', metas: [1, 5, 15], titulo: 'Terror da concorrência' }`; `valorSerie` caso `'rivais'` → `stats.rivaisVencidos`.

- [ ] **Step 1: Testes que falham:**
  - `disputa: vencer fecha o rival e paga 30 min de vendas` — `rivalDisputa(s, 8, 5, now)` → `venceu`, `premio ≈ baseSalesPerMin*30`,
    caixa sobe `premio`, `status 'vencido'`, `stats.rivaisVencidos === 1`, clientes voltam ao normal.
  - `disputa: empate ou derrota espera 15 min` — `(5,5)` → `venceu:false`, `tentarEm = now+15*MIN`; nova chamada
    antes disso → `null`; depois → aceita.
  - `disputa: sem rival, na crise ou já vencido → null`.
  - `disputa: placar inválido` — `(-3, NaN)` vira `(0, 0)` → derrota; `(1e9, 0)` vence (limitado, sem quebrar).
  - `disputa: dificuldade cresce com a loja até o limite` — run 2 → `porSegundo 1.2, travessiaSeg 2.4`; run 30 →
    `2.2` e `1.4`.
  - `série rivais: bronze ao vencer o 1º` — `E.checkSeries(s)` inclui `rivais:1`.
- [ ] **Step 2:** `npm test` → falham.
- [ ] **Step 3: Implementar** as funções acima; exportar `rivalDificuldade`, `rivalPodeDisputar`, `rivalDisputa`.
  O prêmio usa `baseSalesPerMin(s) * C.concorrente.premioMinutos` e entra em `earnedThisRun` como as vendas.
- [ ] **Step 4:** `npm test` → passa (inclusive `tests/series.test.js`, que conta as séries).
- [ ] **Step 5: Commit** `"Concorrente: disputa e série Briga de rua"`

### Task 3: Tela — cartão, minigame, avisos, perguntas e novidades

**Files:**
- Modify: `index.html` (`<div id="rival"></div>` logo antes de `#problemas`), `ui.js`, `style.css`, `faq.js`, `sw.js`
- Test: `tests/faq.test.js` (já roda o FAQ; conferir que a pergunta nova aparece)

**Interfaces:**
- Consumes: `rivalAberto`, `rivalPodeDisputar`, `rivalDificuldade`, `rivalDisputa`, `report.rivalAbriu/rivalDesistiu` (Tasks 1–2).
- Produces: `cena.evento('rival-abriu')`, `cena.evento('rival-fechou')` (Task 4 desenha).

- [ ] **Step 1: Teste que falha** em `tests/faq.test.js`: a FAQ tem a pergunta `'O que é o concorrente?'` com
  "20%" e "6 h" no texto (valores do `config`).
- [ ] **Step 2:** `npm test` → falha.
- [ ] **Step 3: Implementar:**
  - Cartão `#rival` (só redesenha quando muda o status; o tempo troca só o texto, como os cartões de pendência):
    "🥊 *Nome* abriu do outro lado da rua · −20% de clientes · desiste em 5 h 12 min" e botão
    `[data-acao="disputar"]` "🥊 Disputar" (ou "Tente de novo em 12 min").
  - Minigame `abrirDisputa()` no padrão de `abrirPapelada`: calçada com clientes que atravessam em
    `travessiaSeg`, nascendo `porSegundo`, por `segundos`; toque (pointerdown) puxa para "Sua loja"; placar
    "Você X × Y Rival"; ao fim chama `E.rivalDisputa` e mostra vitória ("🎉 *Nome* fechou as portas! +R$ …") ou
    derrota ("Ele levou essa… tente de novo em 15 min").
  - Avisos: rival abriu (`aviso` + `Som.tocar('alerta')`), desistiu (também no resumo da volta, como o agiota).
  - Estatística "🥊 Rivais vencidos" na lista de estatísticas de Progresso (junto de "🎯 Negociações perfeitas").
  - FAQ "O que é o concorrente?"; novidade `CONCORRENTE` (antes < 22); `NOVIDADES = 22`; cache `v46`.
- [ ] **Step 4:** `npm test` passa; Playwright (scratchpad): save com `run=3`, 35% da meta → cartão aparece,
  disputa abre, tocar nos clientes, placar final e cartão some ao vencer; derrota mostra a espera; 320 px sem
  rolagem lateral; sem erros no console.
- [ ] **Step 5: Commit** `"Concorrente: cartão, disputa, avisos e novidades"`

### Task 4: Panfleteiro na cena

**Files:**
- Modify: `scene.js`, `style.css`

**Interfaces:**
- Consumes: `cena.evento('rival-abriu')`, `cena.evento('rival-fechou')`; a UI liga `cena.rival = true/false` a cada desenho.

- [ ] **Step 1: Implementar** (visual, sem teste de motor): com `cena.rival`, a cada 25–40 s um `Boneco` classe
  `panfleteiro` (colete laranja `#f08a24`, panfletos na mão) entra, para no meio, fala "Promoção lá do lado!" e sai;
  às vezes um cliente saindo fala "Lá do lado tá mais barato!". `rival-fechou`: flutuar "🎉 Fechou!".
- [ ] **Step 2:** Playwright: screenshot com o panfleteiro em 2 ramos (Lojinha e Shopping), sem erros.
- [ ] **Step 3: Commit** `"Concorrente: panfleteiro na cena"`

### Task 5: Simulador e conferência do ritmo

**Files:**
- Modify: `tools/simular.js`

- [ ] **Step 1:** opção `RIVAL=disputa|ignora` (padrão `disputa`): na sessão, se `E.rivalPodeDisputar`, joga com
  placar sorteado (vence ~60%); `ignora` nunca disputa. Mostrar "Rivais: vencidos X · desistiram Y por jogador".
- [ ] **Step 2:** rodar `PECA=ativo node tools/simular.js 14 20` com `RIVAL=disputa` e `RIVAL=ignora`; alvo ≥ 13,3 lojas
  (−3%). Se passar do limite, ajustar `roubaClientes` ou `desisteHoras` no `config.js` e anotar.
- [ ] **Step 3:** `npm test` passa; commit `"Simulador: concorrente"`.
