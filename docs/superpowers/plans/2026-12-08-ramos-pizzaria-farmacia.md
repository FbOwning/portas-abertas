# Ramos Pizzaria e Farmácia — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dois ramos novos (Pizzaria e Farmácia), cada um com uma regra especial, na versão em teste.

**Architecture:** Os ramos já são dados em `config.js` (`C.ramos`) lidos pelo motor (`ramoMod`). Acrescentamos campos opcionais de regra (`picoPorHora`, `problemasMaisRaros`, `frenesiRende`) que o motor lê; a UI e a cena só ganham tema, produtos, aviso de pico e novidades nº 3.

**Tech Stack:** JS puro (UMD), testes `node --test` (`npm test`), simulador `node tools/simular.js`, Playwright para checar tela.

**Spec:** `docs/superpowers/specs/2026-12-08-ramos-pizzaria-farmacia-design.md`

## Global Constraints
- Pizzaria libera com 4 lojas vendidas; Farmácia com 5.
- Pizzaria, só com o jogo aberto (clientes só existem com o jogo aberto): 0–6h ×0,4; 6–11h ×0,6; 11–18h ×1; 18–24h ×1,8, pela hora local.
- Farmácia: problemas 40% mais raros; frenesi rende ×0,7 no ganho extra (multiplicador m vira 1 + (m − 1) × 0,7).
- Encomendas: "pizzas" e "receitas". Produtos: 🍕🧀🍅 / 💊🧴🩹 (completar até 6 cada).
- Novidades nº 3; service worker `portas-abertas-v13`.
- Commits com `git -c user.name="Claude" -c user.email="noreply@anthropic.com"` e a atribuição da sessão.

## Review Focus
1. Encomenda da Pizzaria de madrugada: a meta precisa acompanhar o movimento da hora (senão fica impossível) — teste na Task 1.
2. Hora muda durante a partida (17:59 → 18:00): o multiplicador muda sem recarregar — teste na Task 1.
3. Save com ramo novo aberto numa versão antiga não acontece (só sobe), mas save com ramo desconhecido continua caindo para 'loja' — já coberto por teste existente; conferir que continua passando.
4. Farmácia com frenesi ativo: clientes e gasto rendem menos, mas nunca menos que sem frenesi — teste na Task 1.
5. Tela de escolha de ramo com 6 opções no iPhone: nada cortado — conferir na Task 3 (screenshot).

---

### Task 1: Regras dos ramos no motor + config

**Files:**
- Modify: `config.js` (`ramos`, `encomendas.itens`)
- Modify: `engine.js` (perto de `ramoMod`, `baseClientsPerMin`, `clientsPerMin`, gasto por cliente, `problemInterval`)
- Test: `tests/engine.test.js`

**Interfaces:**
- Produces: `E.ramoHourFactor(s) -> number` (1 para ramos sem `picoPorHora`); `E.isPeakHour(s) -> boolean` (true quando o fator da hora > 1).
- Config: `C.ramos.pizzaria = { nome:'Pizzaria', icone:'🍕', lojasVendidasParaLiberar:4, descricao, clientes, gasto, vip, vendas, picoPorHora:[{de:0,ate:6,x:0.4},{de:6,ate:11,x:0.6},{de:11,ate:18,x:1},{de:18,ate:24,x:1.8}] }`; `C.ramos.farmacia = { …, lojasVendidasParaLiberar:5, problemasMaisRaros:0.4, frenesiRende:0.7 }`.

- [ ] **Step 1: Testes que falham** (hora local via `new Date(2026,0,5,H,0).getTime()`):
  - `pizzaria: clientes seguem a hora` — mesmo save com `ramo='pizzaria'`, `lastTick` às 3h, 8h, 14h, 20h: `clientsPerMin` na razão 0,4 : 0,6 : 1 : 1,8 do valor das 14h; `isPeakHour` true só às 20h.
  - `pizzaria: virada das 18h` — 17:59 fator 1, 18:00 fator 1,8.
  - `pizzaria: encomenda acompanha a hora` — `makeOrder` às 3h tem meta ≤ meta às 14h × 0,4 + 1 (ou `metaMinima`).
  - `ramos sem pico: fator 1` — loja às 3h: `ramoHourFactor === 1`.
  - `farmácia: problemas mais raros` — com `rng` fixo, `problemInterval` (via `nextProblemAt` após `newGame`/resolução) da farmácia = loja × (1 + 0,4).
  - `farmácia: frenesi rende menos, nunca menos que sem frenesi` — com frenesi ativo, clientes = base × (1 + 1,5 × 0,7) e gasto = base × (1 + 0,3 × 0,7); ambos > valores sem frenesi.
  - `libera com 4 e 5 lojas` — `ramoLiberado(s,'pizzaria')` false com wins 3, true com 4; farmácia com 5.
- [ ] **Step 2:** `npm test` → os novos falham.
- [ ] **Step 3:** Implementar: fator da hora dentro de `baseClientsPerMin` (assim encomendas acompanham); `frenesiRende` aplicado aos dois multiplicadores de frenesi; `problemasMaisRaros` do ramo somado em `problemInterval`; config dos dois ramos com números iniciais (pizzaria clientes 1, gasto 1.25, vip 1, vendas 1.05; farmácia clientes 1.05, gasto 1.15, vip 0.6, vendas 1.1); itens de encomenda.
- [ ] **Step 4:** `npm test` → tudo passa.
- [ ] **Step 5:** Commit.

### Task 2: Calibrar no simulador

**Files:** Modify `tools/simular.js` (opção `RAMO=pizzaria|farmacia` forçando o ramo em toda loja nova), `config.js` (números).

- [ ] **Step 1:** Rodar `RAMO=salao`, `RAMO=pizzaria`, `RAMO=farmacia` (`node tools/simular.js 30 10`), comparar lojas em 30 dias.
- [ ] **Step 2:** Ajustar números até cada ramo novo render um pouco mais que o Salão (≈ +5% a +15% de lojas/faturamento), sem passar disso. Conferir `PERFIL=gastador` sem falências novas.
- [ ] **Step 3:** `npm test` → passa. Commit.

### Task 3: Tela, cena e publicação

**Files:** `scene.js` (`PRODUTOS`), `style.css` (`.cena.ramo-pizzaria`, `.cena.ramo-farmacia`), `ui.js` (aviso "🌙 Horário de pico!" na Pizzaria com `E.isPeakHour`, novidades nº 3), `sw.js` (v13), `README.md`.

- [ ] **Step 1:** Produtos: pizzaria `['🍕','🧀','🍅','🌿','🥤','🍷']`, farmácia `['💊','🧴','🩹','🌡️','🧼','💉']` — trocar 💉 se destoar.
- [ ] **Step 2:** Temas: pizzaria toldo vermelho/branco, parede creme, piso xadrez vermelho; farmácia toldo verde/branco, parede branca, piso claro, cruz verde no letreiro.
- [ ] **Step 3:** Aviso de pico: mesmo lugar/estilo do evento ativo, só quando `s.ramo==='pizzaria' && E.isPeakHour(s)`.
- [ ] **Step 4:** `NOVIDADES = 3`: quem tem `novidades < 2` continua vendo a tela da nº 2 com os ramos acrescentados; quem tem 2 vê uma tela curta "🍕 Pizzaria (4 lojas) e 💊 Farmácia (5 lojas)" com a regra de cada um.
- [ ] **Step 5:** Playwright (iPhone 13): cena de cada ramo (dia e noite na pizzaria), tela de escolha de ramo com 6 opções, novidades nº 3; zero erros de console.
- [ ] **Step 6:** `npm test`, commit, code-review do branch contra `origin/main`, corrigir achados, pedir ok do dono antes de publicar.
