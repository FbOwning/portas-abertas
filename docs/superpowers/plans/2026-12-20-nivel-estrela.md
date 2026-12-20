# Nível ⭐ sem fim — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** as evoluções continuam depois do nível máximo (⭐1, ⭐2...), com metade do efeito nas partes que podem crescer e preço ×2,2 por nível.
**Architecture:** `s.upgrades[k]` passa do `nivelMaximo`; um ajudante `nivelEfeito(s, k, prop)` substitui `nivel(s, k) * efeito(k, prop)` em todo o motor. O `config.js` diz, por evolução, quais propriedades crescem no ⭐ (`estrela: [...]`) e o fator (`melhoriasEstrela`).
**Tech Stack:** JS puro, node:test, Playwright para conferir a tela.
**Spec:** `docs/superpowers/specs/2026-12-20-nivel-estrela-design.md`

## Global Constraints
- Preço: 1º ⭐ = 2,2 × o preço do último nível normal; cada ⭐ seguinte = 2,2 × o anterior.
- Efeito do ⭐ = 0,5 × efeito por nível, só nas propriedades listadas em `estrela`.
- Crescem: estoque `bonusVendas`; divulgacao `bonusVendas`, `maisClientes`; atendimento `gastoClientes`; contador `menosDespesas`;
  lojaOnline `bonusVendas`; megafone `frenesiSegExtra`; peças todas as suas (`bonusMaior`, `intervaloMenor`, `restamMais`).
- Param no máximo: prateleira (estoque), `vipMaisComum`, `problemasMaisRaros`, `multasMenores`, `horasForaExtra`, `frenesiRecargaMenor`.
- Pisos que já existem continuam (despesas ≥ 10%, recarga ≥ 20%, intervalo da peça ≥ 20%).
- Ritmo: simulador 14 dias com no máximo +0,3 loja em relação a antes.
- Versão 6.8, cache v63, `NOVIDADES` 29 (sistema novo). Textos em pt-BR.

## Review Focus
- Save com nível acima do máximo volta igual depois de salvar/carregar (e um número absurdo é limitado).
- Agiota que leva 1 nível de uma evolução em ⭐ (deve tirar 1 ⭐, sem quebrar).
- `bestUpgrade` / botão rápido com tudo no máximo escolhe um ⭐ em vez de "nada".
- "Começo forte" (estoque inicial) e qualquer `Math.min(nivelMaximo, ...)` não cortam níveis ⭐ já comprados.
- Contador com muitos ⭐ não deixa a despesa abaixo do piso; multas não ficam negativas.

---

### Task 1: Motor

**Files:** Modify `config.js`, `engine.js`. Test: `tests/nivel-estrela.test.js`.

**Interfaces — Produces:** `E.nivelEfeito(s, k, prop) -> number`; `E.estrelas(s, k) -> number` (níveis ⭐ comprados);
`E.upgradeCost` e `E.canBuy` aceitam níveis acima do máximo; `E.bestUpgrade` considera ⭐.

- [ ] Step 1: testes que falham:
  - `upgradeCost` no nível máximo (1º ⭐) = round(2,2 × custo do nível máximo−1); no ⭐2 = 2,2 × ⭐1 (tolerância de arredondamento 1).
  - `canBuy` true acima do máximo com dinheiro; `buyUpgrade` sobe para max+1 e `estrelas` = 1.
  - `nivelEfeito(s,'estoque','bonusVendas')` com nível 12 (máx 10) = 10×0,15 + 2×0,075; `shelfCapacity` igual no nível 10 e 12.
  - `vipChance` igual no atendimento 10 e 13; `expensesPerMin` com contador 5+40⭐ = piso (10%).
  - `multasMenores` não cresce acima do máximo; `frenzyDurationMs` cresce 3 s por ⭐ do megafone; recarga não muda.
  - serialize/deserialize mantém nível 14; `bestUpgrade` com todas no máximo devolve uma chave com `nivel` > máximo.
- [ ] Step 2: `node --test tests/nivel-estrela.test.js` → falha (`nivelEfeito` não existe).
- [ ] Step 3: `config.js`: `melhoriasEstrela: { fator: 0.5, multiplicadorCusto: 2.2 }` e `estrela: [...]` em cada evolução (Global Constraints).
  `engine.js`: `nivelEfeito`, `estrelas`; trocar todos os `nivel(s, k) * efeito(k, prop)` (incluindo `pecaEfeito`, `fatorOnline`, `salesPerMin`)
  e `shelfCapacity` usa `Math.min(nivel, nivelMaximo)`; `upgradeCost` continua a fórmula até o máximo e depois ×2,2 por ⭐;
  `canBuy` e o filtro de `bestUpgrade` sem o teto; deserialize limita o nível a `nivelMaximo + 200`.
- [ ] Step 4: `npm test` → tudo passa.
- [ ] Step 5: commit.

### Task 2: Tela + notas

**Files:** Modify `ui.js`, `style.css`, `notas.js`, `sw.js`; FAQ se citar "nível máximo".

- [ ] Step 1: cartão da evolução: no máximo, barras todas acesas + selo `⭐N` no título ("Megafone ⭐2"), linha
  "⭐ Nível estrela: metade do efeito, sem limite" e o botão com o preço do próximo ⭐ (nunca mais "Máx.").
  Botão rápido mostra "Megafone ⭐3". `NOVIDADES = 29` com um item da novidade; nota 6.8 "⭐ Evoluções sem fim"; cache v63.
- [ ] Step 2: Playwright: loja com tudo no máximo mostra os cartões com ⭐ e compra um; modo claro e escuro, 390 px.
- [ ] Step 3: `npm test` → passa; commit.

### Task 3: Equilíbrio

**Files:** Modify `tools/simular.js` (o robô compra ⭐ também), `config.js` se precisar.

- [ ] Step 1: rodar `node tools/simular.js 14 20` no `main` (antes) e na branch (depois); anotar lojas em 14 dias e o
  dinheiro parado na 10ª loja.
- [ ] Step 2: se passar de +0,3 loja, baixar o fator para 0,4 ou o multiplicador para 2,5 e repetir.
- [ ] Step 3: commit com os números na mensagem; atualizar `CLAUDE.md`.
