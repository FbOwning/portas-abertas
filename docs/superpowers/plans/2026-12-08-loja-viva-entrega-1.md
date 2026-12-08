# Loja viva — Entrega 1 (funcionários em ação + prateleira) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada funcionário faz sua função na cena e a prateleira esvazia/é reposta com efeito leve nas vendas (só com o jogo aberto).

**Architecture:** A prateleira vive no motor (`s.prateleira`, reposição automática no `advance`, retirada quando o cliente chega à prateleira, toque do jogador). A cena só desenha o estado e move as pessoas: o cliente passa na prateleira antes da fila do caixa, e cada boneco tem um papel (`dono`, `caixa`, `vendedor`, `estoquista`).

**Tech Stack:** JS puro (UMD), `npm test` (node --test), `node tools/simular.js`, Playwright (iPhone 13).

**Spec:** `docs/superpowers/specs/2026-12-08-loja-viva-design.md` (seção Entrega 1)

## Global Constraints
- Capacidade: 10 + 2 por nível de Estoque.
- Cheia até 4 itens: nada muda; 3 a 1: ~1 em 4 desiste ("Não tem o que eu queria…"); 0: ninguém compra ("Ih, acabou!").
- Offline (ou volta depois de fora): prateleira cheia. Nada de perda com o jogo fechado.
- Reposição: Estoquista a partir da metade, ~1 item/1,2 s; sem Estoquista, dono a partir de 3 itens, ~1 item/3 s; toque do jogador +1 por toque, sempre.
- Alvo do simulador: sem Estoquista e sem toque, perder 5–10% das vendas de clientes com o jogo aberto; com Estoquista ~0%.
- Balões: cada pessoa no máximo 1 vez a cada ~5 s; no máximo 2 balões na tela.
- A cena deve atender o mesmo tanto por minuto que hoje com a loja bem servida.
- Novidades nº 4; service worker v15; publicar só com ok do dono.

## Review Focus
1. Vazão da cena: caminho maior não pode derrubar clientes atendidos/min (limite de 4 clientes na loja) — medir na Task 3 com o script de vazão (antes × depois, ±10%).
2. Crise/falência com cliente parado na prateleira: ninguém fica preso; clientes saem — teste de tela na Task 3.
3. Subir nível de Estoque com a prateleira cheia: capacidade nova aparece (itens não somem) — teste na Task 1.
4. Frenesi com prateleira quase vazia: desistências não travam a fila — conferir na Task 3.
5. Save antigo sem `prateleira`: começa cheia — teste na Task 1.

---

### Task 1: Prateleira no motor

**Files:** `config.js` (novo bloco `prateleira`), `engine.js`, `tests/engine.test.js`

**Interfaces (Produces):**
- `C.prateleira = { capacidade: 10, porNivelEstoque: 2, baixa: 3, chanceDesistirBaixa: 0.25, estoquistaApartirDe: 0.5, estoquistaSegPorItem: 1.2, donoApartirDe: 3, donoSegPorItem: 3 }`
- `E.shelfCapacity(s) -> number`
- `E.shelfTake(s) -> 'pegou' | 'desistiu' | 'vazia'` (só tira 1 quando 'pegou'; em crise/falência retorna 'pegou' sem mexer)
- `E.shelfRestock(s, n = 1) -> number` (itens postos, limitado à capacidade; toque do jogador)
- `E.shelfRefiller(s) -> 'estoquista' | 'dono' | null` (quem está repondo agora; para a cena)
- Estado: `s.prateleira` (número), `s.prateleiraRepondo` (bool), `s.prateleiraAcc` (ms acumulados)

- [ ] **Step 1: Testes que falham**
  - `prateleira: começa cheia e cresce com o Estoque` — newGame: `s.prateleira === 10`; com estoque 3 após `buyUpgrade`: capacidade 16 e itens não diminuem.
  - `prateleira: pegar tira 1; baixa às vezes desiste; vazia nunca vende` — rng fixo 0.5 com 5 itens → 'pegou' e 4; com 3 itens e rng 0.1 → 'desistiu' e continua 3; rng 0.9 → 'pegou'; com 0 → 'vazia'.
  - `prateleira: estoquista repõe da metade, 1 a cada 1,2 s` — com `staff.estoquista`, 5 itens, `advance` 1 s em 1 s por 6 s (presente) → 10 itens; com 6 itens não começa.
  - `prateleira: dono repõe a partir de 3, mais devagar` — sem estoquista, 4 itens + 10 s → 4; 3 itens + 9 s → 6; continua até encher.
  - `prateleira: toque põe 1, nunca passa da capacidade` — 9 → 10 → 10 (retorna 1 e 0).
  - `prateleira: fora do jogo volta cheia` — 2 itens, `advance` 2 h → cheia.
  - `prateleira: save antigo começa cheia` — deserialize sem `prateleira` → capacidade.
- [ ] **Step 2:** `npm test` → falham.
- [ ] **Step 3:** Implementar no motor (reposição dentro do `advance` só quando não offline e sem crise/falência; serialize/deserialize; `newGame`; exportar as funções).
- [ ] **Step 4:** `npm test` → tudo passa. Commit.

### Task 2: Simulador e calibração

**Files:** `tools/simular.js`, `config.js` (números).

- [ ] **Step 1:** No laço do simulador, cliente sorteado chama `E.shelfTake(s)` antes de `receivePurchase`; só compra se 'pegou'. Contar `clientesPerdidos` e mostrar "% de clientes perdidos na prateleira".
- [ ] **Step 2:** Rodar com contratação normal e com `SEM_ESTOQUISTA=1` (nunca contrata estoquista): ajustar `chanceDesistirBaixa`, `donoSegPorItem` e `donoApartirDe` até: sem estoquista 5–10% de clientes perdidos; com estoquista ≤1%. Conferir lojas em 30 dias quase iguais às de antes (10) e `PERFIL=gastador` sem falências.
- [ ] **Step 3:** `npm test` → passa. Commit.

### Task 3: Cena com papéis, prateleira viva e balões

**Files:** `scene.js`, `ui.js`, `style.css`, `sw.js`, `README.md`

**Interfaces (Consumes):** Task 1 (`shelfTake`, `shelfRestock`, `shelfCapacity`, `shelfRefiller`, `s.prateleira`).

- [ ] **Step 1: Ligações na ui.js** — `info.prateleira = { itens, capacidade, repondo: E.shelfRefiller(s) }`; `info.equipe` vira lista de `{ papel, roupa }` na ordem de `C.funcionarios`; callback `aoPegar: () => E.shelfTake(s)`; toque em `.prateleira` chama `E.shelfRestock(s, 1)` (pop + som; não propaga o clique da cena; se cheia, balão "Tá cheia!").
- [ ] **Step 2: Papéis na cena** — dono = índice 0; cada funcionário guarda `papel`. Caixa fica no balcão e atende a fila; Vendedor fica perto da porta e recebe quem entra; Estoquista fica perto da prateleira e vai repor enquanto `info.prateleira.repondo === 'estoquista'`. Sem caixa, o dono atende; sem estoquista, o dono vai repor quando `repondo === 'dono'` (sai do balcão). Com equipe completa e nada a fazer, o dono passeia (supervisiona).
- [ ] **Step 3: Caminho do cliente** — entra → vai à prateleira → `aoPegar()`: 'pegou' → item sai da prateleira (some com animação) e o cliente leva; 'desistiu'/'vazia' → balão e vai embora sem passar no caixa → fila do caixa → pagamento como hoje. Limite de clientes na loja 4→6 (frenesi 6→8) e caminhada mais rápida se a vazão cair.
- [ ] **Step 4: Prateleira desenhada pelo estado** — 15 vagas visuais preenchidas na proporção `itens/capacidade` (cheia = 15); reposição põe item com pop.
- [ ] **Step 5: Balões** — método `falar(txt)` no Boneco com limite de 1 a cada 5 s por pessoa e no máximo 2 balões visíveis na cena; listas de frases por papel (recepção, VIP, promoção, cobrança, reposição, desistência, frenesi).
- [ ] **Step 6: Novidades nº 4** ("Funcionários em ação": cada um faz sua função; a prateleira esvazia e dá para tocar nela para repor), sw v15, README.
- [ ] **Step 7: Conferência no Playwright** — loja sem equipe, com equipe completa, prateleira vazia (balão de desistência), toque na prateleira, crise com cliente na prateleira, frenesi; vazão antes × depois com `vazao.js` (±10%); zero erros de console.
- [ ] **Step 8:** `npm test`, commit, code-review do branch, corrigir achados, pedir ok para publicar.
