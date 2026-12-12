# Interface com abas embaixo + modo do botão rápido — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a rolagem única por 5 abas no rodapé (Loja, Crescer, Equipe, Progresso, Ajustes) com bolinhas de aviso, e dar ao botão rápido um seletor de modo (melhor / mais barato).

**Architecture:** O motor ganha `bestUpgrade(s, modo)`, `rapidoModo` em settings e `avisosAbas(s)` (puro, testável). A interface move as `<section>` existentes para dentro de painéis `.aba`, adiciona a barra `#abas` e troca a janela "Menu" pelo painel Ajustes (mesmo HTML renderizado num painel, não em modal).

**Tech Stack:** JS puro, node:test, Playwright para conferir no navegador.

**Spec:** `docs/superpowers/specs/2026-12-12-interface-abas-design.md`

## Global Constraints
- Nenhuma regra, número ou campo de progresso do save muda; só `settings.rapidoModo` e `settings.conquistasVistas` são novos (preferências, mantidas ao vender a loja).
- Sempre abre na aba Loja; a aba atual não é salva.
- Barra de abas respeita `env(safe-area-inset-bottom)` e cabe em 320 px de largura.
- Crise, venda, minigames e novidades continuam abrindo por cima de qualquer aba.
- Textos em português; novidades nº 13; versão do cache sobe.

## Review Focus
- Save antigo sem `rapidoModo`/`conquistasVistas` abre em modo "melhor" e sem bolinha falsa de conquista.
- Modo "barato" em crise ou com tudo no máximo: o botão e o seletor somem / mostram "Tudo no máximo" como hoje.
- Modo "barato" nunca sugere melhoria de peça de outro ramo.
- Tutorial: cada passo aponta para um elemento visível (troca para a aba certa antes).
- Ações que antes faziam "⬅︎ Menu" (nome, pet, novidades, dúvidas, aparência) voltam para a aba Ajustes sem erro.

---

### Task 1: Motor — modo do botão rápido e avisos das abas

**Files:** Modify `engine.js` (SETTINGS_PADRAO, deserialize/carry de settings, `bestUpgrade`, novo `avisosAbas`, export). Test: `tests/abas.test.js`.

**Interfaces — Produces:**
- `bestUpgrade(s, modo = s.settings.rapidoModo || 'melhor')` → mesmo objeto de hoje; com `'barato'` escolhe `abertas` de menor `upgradeCost` (grupo `0`).
- `setRapidoModo(s, modo)` → aceita só `'melhor'|'barato'`, devolve boolean.
- `avisosAbas(s)` → `{ crescer: bool, progresso: bool, ajustes: bool }`:
  - crescer: alguma evolução de `upgradesForRamo(s)` com `canBuy`.
  - progresso: `starsAvailable(s) > 0` ou missão do dia/semana cumprida e não resgatada ou `Object.keys(s.achievements).length > (s.settings.conquistasVistas || 0)`.
  - ajustes: sempre `false` aqui (novidades é da UI, que sabe NOVIDADES).
- `marcarConquistasVistas(s)` → grava a contagem atual em settings.

- [ ] Testes (escrever, ver falhar): modo padrão = 'melhor' em save novo e antigo; 'barato' devolve a de menor custo (montar s com custos diferentes); 'barato' em crise → null; setRapidoModo rejeita 'xyz'; rapidoModo sobrevive a venda da loja; avisosAbas.crescer acende com caixa alto e apaga com caixa 0; progresso acende com estrela disponível e com conquista nova, apaga após marcarConquistasVistas.
- [ ] Implementar; `npm test` verde.
- [ ] Commit.

### Task 2: Interface — abas, painéis e Ajustes

**Files:** `index.html`, `ui.js`, `style.css`.

- [ ] `index.html`: dentro de `main`, painéis `<div class="aba" id="aba-loja">` (cena até pendências + `#missaoPronta`), `aba-crescer` (seção Crescer), `aba-equipe` (Equipe), `aba-progresso` (Missões, Talentos, Conquistas, Resistências, `#estatisticas`, `#rede`), `aba-ajustes` (`#ajustes`). Barra `<nav id="abas">` com 5 botões `data-acao="aba" data-aba="..."` e `<i class="ponto">`. Remover `#btnMenu`.
- [ ] `ui.js`: `irAba(nome)` (mostra o painel, `scrollTo(0)`, ao abrir Progresso chama `E.marcarConquistasVistas`); `desenharAjustes()` reaproveita o HTML de `abrirMenu` sem `<h3>Menu</h3>`, renderizado em `#ajustes`; rede e estatísticas passam para Progresso. Todo `abrirMenu()`/"⬅︎ Menu" vira `fechar(); irAba('ajustes')` com botão "⬅︎ Ajustes". Desenhar bolinhas a cada render com `E.avisosAbas(s)` + novidades não lidas. Cartão `#missaoPronta` na Loja quando houver missão do dia cumprida, com o botão de resgate existente.
- [ ] `style.css`: barra fixa no rodapé (altura ~58 px + safe-area), `main` com padding-bottom para não ficar atrás dela, aba ativa destacada, `.aba[hidden]`, modo escuro e letra maior.
- [ ] Conferir no navegador (390×844 e 320×640): as 5 abas trocam, bolinhas aparecem, Ajustes funciona (som, nome, backup), sem erros no console. `npm test` verde. Commit.

### Task 3: Seletor de modo do botão rápido

**Files:** `index.html`, `ui.js`, `style.css`.
- [ ] Envolver `#btnRapido` num `.rapido-linha` com `<button id="btnRapidoModo" data-acao="rapido-modo">` à direita (⭐ ou 💲). Toque: `E.setRapidoModo` alternando, `salvar()`, aviso "Botão rápido: melhor compra" / "Botão rápido: mais barato", redesenha. `desenharBotaoRapido` usa `E.bestUpgrade(s)` (já lê o modo) e esconde o seletor junto.
- [ ] Conferir no navegador: alternar troca a sugestão; persiste ao recarregar. Commit.

### Task 4: Tutorial, textos e fechamento
- [ ] PASSOS: cada passo tem a aba (`['cena','loja',...]`); `passoTutorial` chama `irAba` antes de destacar; o último passo destaca `#btnRapido` e menciona a aba ⬆️ Crescer.
- [ ] FAQ (perguntas que citam "menu ⚙︎" passam a dizer "aba ⚙︎ Ajustes"), novidades nº 13, `sw.js` versão nova, README se citar o menu.
- [ ] `npm test`; navegador: tutorial completo sem passo apontando para elemento escondido.
- [ ] Revisão de código independente; corrigir importantes; relatório e pedido de OK para publicar.
