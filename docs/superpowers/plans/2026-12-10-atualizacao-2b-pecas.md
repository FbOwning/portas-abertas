# Atualização 2b: peças da Oficina, Salão, Pizzaria e Farmácia — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar às peças dos 4 ramos que faltam o molde da Atualização 2, com dois efeitos novos (virar VIP e venda sem cliente).

**Architecture:** tudo passa pelo molde existente (`config.js` → `ramos.X.peca` + melhorias com `ramo`). O motor (`engine.js`) ganha dois efeitos genéricos; a cena (`scene.js`/`style.css`) desenha as peças; `ui.js` mostra a venda da moto.

**Tech Stack:** JS puro (UMD), `node --test`, simuladores em `tools/`, Playwright para fotos.

**Spec:** docs/superpowers/specs/2026-12-10-atualizacao-2b-pecas-design.md

## Global Constraints
- Quem não toca **não pode vender menos que hoje** (ritmo a menos de 5% do main no simulador).
- Quem toca e ativa: uns 10 a 15% a mais. Nenhuma loja passa de 2 dias.
- Quem conta dinheiro é o motor; a cena só desenha e avisa.
- Jogo fechado: a peça não faz nada (o poder só segue a recarga, como hoje).
- Textos do jogo em português, com o tom dos textos que já existem.

## Review Focus
1. Toque do Salão na crise ou com o jogo fechado: não pode virar VIP nem guardar o bônus (teste na Task 1).
2. Poder "Dia de noiva" junto com Salão + melhoria de atendimento: chance de VIP nunca passa de 90% (Task 1).
3. Entrega da moto durante a encomenda: conta 1, não VIP; durante a crise ou falência não paga (Task 2).
4. Entrega da moto não tira item da prateleira, mesmo vazia (Task 2).
5. Save antigo de Salão/Pizzaria/Oficina/Farmácia abre com peça limpa e sem erro (Task 3).

---

### Task 1: efeito "virar VIP" no motor

**Files:** Modify `engine.js` (`vipChance`, `tapPiece`, `rollCustomer`) · Test `tests/pecas2b.test.js` (novo, mesmo cabeçalho de `tests/pecas.test.js`)

**Interfaces:**
- Produces: `toque.bonus.vip: true` → `s.peca.bonus.vip = true`; os próximos `restam` clientes de `rollCustomer` saem com `vip: true` (valor × sorteio do VIP de hoje). `poder.vip: x` → `vipChance` × `pieceMult(s,'vip')`, teto 0,9 mantido.

- [ ] **Step 1: testes que falham** (usar um config de teste com `ramos.salao.peca` montado no próprio teste, porque o config real só chega na Task 3):
  - `vip do toque: o próximo cliente sai VIP e só ele` — rng 0.5 (sem VIP natural); depois do toque `rollCustomer(s).vip === true`, o seguinte `false`.
  - `vip do toque: na crise o toque não faz nada` — `s.crisis = {...}` → `tapPiece(s).ok === false` e `bonusRestam === 0`.
  - `dia de noiva: chance de VIP multiplicada, nunca acima de 0,9` — `vipChance` com poder ativo = `min(0.9, base × vip)`; com `vip: 100` → `0.9`.
- [ ] **Step 2:** `npm test` → os 3 falham.
- [ ] **Step 3:** implementar. Em `tapPiece`, guardar `vip: !!b.vip` no bônus (e aceitar `restam` com `vip`). Em `rollCustomer`, `vip = bonusVip || rng() < vipChance(s)` (consumir o `rng` do mesmo jeito nos dois casos, para não mudar sorteios dos testes antigos). Em `vipChance`, multiplicar por `pieceMult(s,'vip')` antes do `min`.
- [ ] **Step 4:** `npm test` → tudo passa.
- [ ] **Step 5:** commit "Peças: efeito virar VIP".

### Task 2: efeito "venda sem cliente" no motor

**Files:** Modify `engine.js` (`tapPiece`) · Test `tests/pecas2b.test.js`

**Interfaces:**
- Produces: `toque.bonus.vendaDireta: n` → `tapPiece(s)` devolve `{ ok, clientesNovos, venda }`, com `venda` = soma de `n` sorteios de `spendRange` (sem VIP, sem bônus de peça), já posta no caixa por `receivePurchase(s, { valor: venda, vip: false })`. Sem `vendaDireta`, `venda: 0`. O teste antigo `tocar fora da janela` passa a esperar `{ ok:false, clientesNovos:0, venda:0 }`.

- [ ] **Step 1: testes que falham** (config de teste com `ramos.pizzaria.peca`):
  - `moto: toque põe uma venda no caixa na hora, sem tirar da prateleira` — caixa sobe `venda > 0`; `s.prateleira` igual; `stats.customers` +1.
  - `moto: entrega conta 1 na encomenda e não é VIP` — encomenda ativa, `feitos` +1, `stats.vips` igual.
  - `moto: sem bônus restante depois da entrega` — `pieceState(s).bonusRestam === 0`.
- [ ] **Step 2:** `npm test` → falham.
- [ ] **Step 3:** implementar em `tapPiece` (depois de reagendar o pedido). Ajustar o teste antigo do retorno.
- [ ] **Step 4:** `npm test` → passa.
- [ ] **Step 5:** commit "Peças: efeito venda sem cliente".

### Task 3: as 4 peças e as 4 melhorias no config

**Files:** Modify `config.js` · Test `tests/pecas.test.js` (o teste `as 4 peças estão no config e os ramos da 2b ainda não têm` vira `os 8 ramos têm peça`), `tests/pecas2b.test.js`

Valores iniciais (a Task 4 calibra):

| Ramo | id / ícone | frasePedido | toque | bônus | poder |
|---|---|---|---|---|---|
| oficina | `elevador` 🚗 | "Carro pronto! toque" | [60,90], janela 12 | `{restam:1, gasto:1.5}` | "Revisão completa" 🔩 60/240, `gasto:1.25` |
| salao | `cadeira` 💺 | "Escova pronta! toque" | [240,360], janela 15 | `{restam:1, vip:true}` | "Dia de noiva" 👰 90/300, `vip:2` |
| pizzaria | `moto` 🛵 | "Entrega pronta! toque" | [45,75], janela 12 | `{restam:0, vendaDireta:1}` | "Noite da pizza" 🍕 60/240, `clientes:1.3` |
| farmacia | `balcao` 📋 | "Receita na mão! toque" | [45,70], janela 12 | `{restam:3, gasto:1.25}` | "Plantão 24h" 🏥 60/240, `clientes:1.3` |

Melhorias (custoBase 350, multiplicadorCusto 2.0, nivelMaximo 5): `ferramentasNovas` (oficina, `bonusMaior 0.08`), `cadeiraPremium` (salao, `intervaloMenor 0.05`), `motoRapida` (pizzaria, `intervaloMenor 0.06`), `balcaoOrganizado` (farmacia, `bonusMaior 0.08`), descrição no estilo das existentes.

- [ ] **Step 1: testes que falham:** `os 8 ramos têm peça`; `save antigo de Salão abre com peça limpa` (save serializado sem `peca`, `ramo: 'salao'` → `deserialize` dá `pieceState` sem erro e `pedindo false`); `melhorias da 2b só no ramo delas` (oficina não compra `cadeiraPremium`).
- [ ] **Step 2:** falham. **Step 3:** preencher o config. **Step 4:** `npm test` passa. **Step 5:** commit "Peças da 2b no config".

### Task 4: calibração

**Files:** Modify `tools/simular-pecas.js` (a moto já funciona pelo caixa; conferir que o perfil "ativo" toca o Salão e soma a venda), `config.js`

- [ ] Rodar o ganho ativo × parado (30 sementes) para os 4 ramos, nos cenários m0, m5, eq/m0, eq/m5 e loja no máximo.
- [ ] Ajustar intervalos, bônus e recargas até ganho ~10–15% (aceitável 8–20%) em todos.
- [ ] `PECA=ativo RAMO=<ramo> node tools/simular.js 40 20` para os 4: nenhuma loja passa de 2 dias; sem `PECA`, ritmo a menos de 5% do main.
- [ ] Anotar a tabela final no fim deste plano. `npm test` passa. Commit "Calibração das peças da 2b".

### Task 5: cena e telas

**Files:** Modify `scene.js` (`PECAS_ARTE` + frases), `style.css` (`.cena.peca-elevador`, `-cadeira`, `-moto`, `-balcao`), `ui.js` (venda da moto)

- [ ] Arte de cada peça: elevador com carro, cadeira com espelho, moto na porta, balcão com receitas; balão de pedido no lugar que não briga com lâmpadas e prateleira.
- [ ] `ui.js`: quando `tapPiece` devolve `venda > 0`, mostrar o valor subindo (mesmo efeito de uma venda) e a moto saindo/voltando na cena.
- [ ] Fotos com `cena.js` (pedindo e normal) nos 4 ramos e `telas.js` com os 4: 0 erros no console; sem barras de rolagem a 1280×800.
- [ ] Commit "Cena: peças da Oficina, Salão, Pizzaria e Farmácia".

### Task 6: textos, Dúvidas, novidades, cache

**Files:** `faq.js` (uma pergunta por peça nova, números do config), `ui.js` (`NOVIDADES = 9`, cartão da 2b), `sw.js` (`portas-abertas-v23`), `README.md`, `tests/faq.test.js`

- [ ] Teste do FAQ: as 4 peças novas aparecem com os números do config (falha antes).
- [ ] Implementar; `npm test` passa; commit "Textos da 2b".

### Task 7: revisão e publicação

- [ ] Revisão final do branch por um revisor independente; corrigir Crítico/Importante com teste que falha antes.
- [ ] Relatório ao dono em português e pedir o OK para publicar no main. Depois: IDEIAS.md + documento de ideias (2b publicada) e mensagem para o grupo.

## Resultado da calibração (Task 4)

Ganho de quem toca sobre quem não toca, com o jogo aberto (`tools/simular-pecas.js`, 30 jogadores):

| Ramo | m0 | m5 | eq/m0 | eq/m5 | loja no máximo |
|---|---|---|---|---|---|
| Oficina | 11,0% | 15,8% | 10,2% | 14,7% | 8,0% |
| Salão (Dia de noiva ×1,5) | 13,1% | 15,2% | 11,1% | 12,7% | 11,3% |
| Pizzaria | 9,1% | 10,6% | 10,0% | 10,9% | 6,8% |
| Farmácia | 12,9% | 16,8% | 10,8% | 14,0% | 10,1% |

Quem não toca: −2,7% a +1,8% contra a mesma loja sem peça (ruído).

Ritmo, `simular.js 40 20` (lojas vendidas em 40 dias; nenhuma loja passou de 1,46 dia):
- Sem tocar, ramo livre: 45,5 (main: 45,4).
- **Achado:** as melhorias das peças custavam mais do que rendiam (o jogador que tocava e
  comprava ia mais devagar que quem não tocava, nos 8 ramos). Custo base delas: 350 → **40**.
  O simulador sem `PECA` não compra melhoria de peça (`SEM_MELHORIA_PECA=1` testa o perfil ativo sem elas).

| Ramo | não toca | toca + melhorias (custo 40) | toca, sem melhorias |
|---|---|---|---|
| Lojinha | 38,0 | 38,6 | 39,0 |
| Padaria | 38,9 | 38,7 | 39,0 |
| Mercadinho | 39,4 | 40,3 | 41,3 |
| Loja de roupas | 44,5 | 45,8 | 46,6 |
| Oficina | 39,1 | 39,8 | 39,9 |
| Salão | 45,5 | 48,3 | — |
| Pizzaria | 48,2 | 48,5 | 49,1 |
| Farmácia | 45,6 | 46,1 | 46,9 |
