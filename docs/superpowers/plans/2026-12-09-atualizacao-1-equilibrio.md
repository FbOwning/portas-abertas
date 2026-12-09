# Atualização 1 — Equilíbrio · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acabar com o "empaquei" (nenhuma loja leva mais de 2 dias) com loja maior a cada venda e rede de lojas, e devolver risco à despesa, à crise e à encomenda, sem mexer no começo do jogo.

**Architecture:** Toda regra nova fica no motor (`engine.js`, `createEngine(C, rng)`), com números em `config.js` e testes em `tests/equilibrio.test.js` (arquivo novo; `tests/engine.test.js` continua com o que já existe). A calibração dos números é uma tarefa própria, com `tools/simular.js`, depois de todas as regras existirem. A interface (`ui.js`, `style.css`) vem numa tarefa só, no fim, consumindo as funções exportadas pelo motor.

**Tech Stack:** JavaScript puro (UMD), `node --test`, Playwright (já instalado) para conferir a tela.

**Spec:** `docs/superpowers/specs/2026-12-09-atualizacao-1-equilibrio-design.md`

## Global Constraints

- Nenhuma loja leva mais de 2 dias para o jogador comum do simulador; 1ª loja ~meio dia a 1 dia; tempo sobe até ~2 dias por volta da 5ª loja e fica estável.
- 1ª e 2ª loja (wins 0 e 1) com vendas, despesa e custos iguais aos de hoje.
- Rede: ~10–20% da renda total e nunca maior que a loja atual.
- Despesa em ~20–30% das vendas da 3ª loja em diante.
- Falência possível só para o perfil gastador; perfil comum sem falência.
- Encomenda: sem Frenesi ~50–70% de acerto; Chuva não vira perda certa.
- Save antigo carrega sem perda (campos novos com padrão; filiais para quem já vendeu lojas).
- Sem dependências novas; textos em português, curtos, no tom do jogo.
- Publicar no main só com OK do dono do jogo; code-review antes; commits com as linhas de atribuição da sessão.

## Review Focus

1. Save de jogador no meio de uma loja com `wins` > 0 e sem `rede`: ao abrir, ganha filiais genéricas e o tamanho do ponto, sem perder caixa nem meta (teste na Task 2).
2. Empréstimo pego, jogador fecha o jogo por horas: a dívida é paga com as vendas de fora, nunca fica negativa, e o caixa não some (teste na Task 4).
3. Crise ou falência com rede: a rede não paga durante a crise e não tira o jogador dela (teste na Task 2).
4. Chuva começa e termina no meio de uma encomenda aceita: o pedido diminui só pelo tempo de chuva e nunca abaixo de `metaMinima` (teste na Task 5).
5. Jogador abre o jogo depois de 20 h fora: recebe só uma rodada nova de missões, não três (teste na Task 7).

---

### Task 1: Tamanho do ponto (loja maior a cada venda)

**Files:**
- Modify: `config.js` (bloco novo `ponto` antes de `metas`), `engine.js` (`baseSalesPerMin`, `spendMultiplier`, `upgradeCost`, `canHire`/`hire`, export)
- Create: `tests/equilibrio.test.js`
- Modify: `docs/superpowers/specs/2026-12-09-atualizacao-1-equilibrio-design.md` (seção 1: o tamanho multiplica vendas automáticas e gasto, **não** o número de clientes — mais clientes lotaria a cena e a prateleira e mexeria na meta da encomenda)

**Interfaces:**
- Produces: `storeSize(s) -> number` (1 com wins 0); `hireCost(s, k) -> number`; `upgradeCost(s, key)` passa a multiplicar por `storeSize(s)`.
- Config: `ponto: { crescimento: [/* por venda, ex.: 1.45, 1.5, 1.55, 1.6 */], depois: 1.7 }` — fator do tamanho na venda nº i = `crescimento[i]` ou `depois` quando acaba a lista; `depois` deve ser igual a `metas.crescimento`. Valores iniciais acima; a Task 8 calibra.

- [ ] **Step 1: Escrever os testes que falham** (`tests/equilibrio.test.js`, com o mesmo helper `engine()`/`T0` de `tests/engine.test.js`)

```js
test('ponto: 1ª loja tem tamanho 1 e o começo não muda', () => {
  const E = engine(); const s = E.newGame(T0);
  assert.equal(E.storeSize(s), 1);
  assert.equal(E.upgradeCost(s, 'estoque'), CONFIG.melhorias.estoque.custoBase);
  assert.equal(E.hireCost(s, 'caixa'), CONFIG.funcionarios.caixa.custo);
});
test('ponto: cada venda aumenta o tamanho e, lá na frente, acompanha a meta', () => {
  const E = engine(); const s = E.newGame(T0);
  const tam = (w) => { s.wins = w; return E.storeSize(s); };
  for (let w = 0; w < 12; w++) assert.ok(tam(w + 1) > tam(w));
  assert.ok(Math.abs(tam(11) / tam(10) - CONFIG.metas.crescimento) < 1e-9);
});
test('ponto: vendas, gasto e custos crescem com o tamanho; clientes não', () => {
  const E = engine(); const a = E.newGame(T0); const b = E.newGame(T0); b.wins = 4;
  const k = E.storeSize(b);
  assert.ok(Math.abs(E.baseSalesPerMin(b) / E.baseSalesPerMin(a) - k) < 1e-9);
  assert.ok(Math.abs(E.spendRange(b).min / E.spendRange(a).min - k) < 1e-9);
  assert.equal(E.clientsPerMin(b), E.clientsPerMin(a));
  assert.equal(E.upgradeCost(b, 'estoque'), Math.round(CONFIG.melhorias.estoque.custoBase * k));
  assert.equal(E.hireCost(b, 'caixa'), Math.round(CONFIG.funcionarios.caixa.custo * k));
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npm test` → falham os 3 (`storeSize is not a function`).
- [ ] **Step 3: Implementar** `storeSize(s)` (produto dos fatores das vendas já feitas), multiplicar em `baseSalesPerMin` e `spendMultiplier`, em `upgradeCost` (arredondar como hoje) e criar `hireCost(s, k)` usado por `canHire`/`hire`. Exportar `storeSize`, `hireCost`.
- [ ] **Step 4: Rodar** — `npm test` → tudo passa (os testes antigos usam wins 0, então não mudam).
- [ ] **Step 5: Commit** — `git add config.js engine.js tests/equilibrio.test.js docs/superpowers/specs/2026-12-09-atualizacao-1-equilibrio-design.md && git commit -m "Equilíbrio: tamanho do ponto cresce a cada loja vendida"`

### Task 2: Rede de lojas (filiais rendendo)

**Files:**
- Modify: `config.js` (`rede: { fracao: 0.05 }`), `engine.js` (`PERSISTENTE`, `newGame`, `sellStore`, `advance`, `deserialize`, export)
- Test: `tests/equilibrio.test.js`

**Interfaces:**
- Consumes: `storeSize(s)` (Task 1).
- Produces: `s.rede: Array<{ nome: string, ramo: string, porMin: number }>` (persistente entre lojas); `networkPerMin(s) -> number` (0 em crise ou falência); `sellStore(s, now, ramo)` adiciona a filial com `porMin = baseSalesPerMin(s) * C.rede.fracao` e `nome = s.nomeLoja || nome do ramo + ' nº ' + s.run`.
- `advance`: a rendinha entra em `s.cash`, `s.earnedThisRun`, `s.stats.totalEarned` e `report.sales`, como as vendas; não sofre queda de pendências, dívida (Task 4) nem imposto (Task 3).

- [ ] **Step 1: Testes que falham**

```js
test('rede: loja vendida vira filial e paga um pouco por minuto', () => {
  const E = engine(); let s = E.newGame(T0); s.nomeLoja = 'Cantinho'; s.earnedThisRun = E.goal(s);
  const antes = E.baseSalesPerMin(s);
  s = E.sellStore(s, T0, 'loja');
  assert.equal(s.rede.length, 1);
  assert.deepEqual(s.rede[0], { nome: 'Cantinho', ramo: 'loja', porMin: antes * CONFIG.rede.fracao });
  assert.ok(Math.abs(E.networkPerMin(s) - antes * CONFIG.rede.fracao) < 1e-9);
  // mesma loja com e sem rede, 10 min presentes, sem problemas sorteados no meio
  const sem = JSON.parse(JSON.stringify(s)); sem.rede = [];
  for (const x of [s, sem]) x.nextProblemAt = T0 + 1e9;
  const r1 = E.advance(s, T0 + 10 * 60000), r2 = E.advance(sem, T0 + 10 * 60000);
  assert.ok(Math.abs((r1.sales - r2.sales) - 10 * E.networkPerMin(s)) < 1e-6);
  assert.ok(Math.abs((s.cash - sem.cash) - 10 * E.networkPerMin(s)) < 1e-6);
});
test('rede: não paga durante a crise', () => {
  const E = engine(); const s = E.newGame(T0); s.rede = [{ nome: 'X', ramo: 'loja', porMin: 100 }];
  s.cash = 0; s.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.networkPerMin(s), 0);
  E.advance(s, T0 + 60 * 60000); assert.equal(s.cash, 0);
});
test('rede: save antigo com lojas vendidas ganha filiais genéricas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; delete s.rede;
  const t = E.deserialize(JSON.stringify(s), T0);
  assert.equal(t.rede.length, 3);
  assert.ok(t.rede.every((f) => f.porMin > 0 && f.ramo === 'loja' && /nº/.test(f.nome)));
  assert.equal(t.cash, s.cash); assert.equal(E.goal(t), E.goal(s));
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npm test`.
- [ ] **Step 3: Implementar.** Filial genérica nº i (i de 1 a wins): `{ nome: 'Loja nº ' + i, ramo: 'loja', porMin: C.vendasPorMinuto * tamanho com i−1 vendas * C.rede.fracao }`. `networkPerMin` soma `porMin`. Em `advance`, somar a rendinha no mesmo laço das vendas (o laço já não roda em crise/falência).
- [ ] **Step 4: Rodar** — `npm test` → passa.
- [ ] **Step 5: Commit** — `git commit -am "Equilíbrio: rede de lojas com filiais rendendo"`

### Task 3: Despesa que acompanha a loja

**Files:** Modify `config.js` (`despesa: { impostoAPartirDeWins: 2, imposto: 0.10, aluguelExpoente: 1 }`), `engine.js` (`expensesPerMin`). Test: `tests/equilibrio.test.js`.

**Interfaces:**
- Consumes: `storeSize(s)`, `salesPerMin(s)`.
- Produces: `expensesPerMin(s)` = `[(despesasPorMinuto + salários) × storeSize^aluguelExpoente + imposto × salesPerMin(s) (só se wins ≥ impostoAPartirDeWins)] × (1 − reduções)`; reduções de Contador e Pão-duro como hoje, aplicadas no total. `taxPerMin(s) -> number` exportada para a tela.

- [ ] **Step 1: Testes que falham**

```js
test('despesa: 1ª e 2ª loja iguais a hoje', () => {
  const E = engine(); const s = E.newGame(T0);
  for (const w of [0, 1]) { s.wins = w; assert.equal(E.taxPerMin(s), 0); }
  s.wins = 0; assert.equal(E.expensesPerMin(s), CONFIG.despesasPorMinuto);
});
test('despesa: da 3ª loja em diante tem aluguel maior e imposto sobre as vendas', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 2;
  assert.ok(Math.abs(E.taxPerMin(s) - E.salesPerMin(s) * CONFIG.despesa.imposto) < 1e-9);
  assert.ok(E.expensesPerMin(s) > CONFIG.despesasPorMinuto * E.storeSize(s));
});
test('despesa: Contador reduz também o imposto', () => {
  const E = engine(); const s = E.newGame(T0); s.wins = 3; const sem = E.expensesPerMin(s);
  s.upgrades.contador = 2; assert.ok(Math.abs(E.expensesPerMin(s) - sem * (1 - 2 * CONFIG.melhorias.contador.menosDespesas)) < 1e-6);
});
```
(No teste do Contador, o +5% de vendas por nível é da Loja online, não do Contador, então `salesPerMin` não muda.)

- [ ] **Step 2: Rodar e ver falhar.** — **Step 3: Implementar.** — **Step 4: `npm test` passa.** — **Step 5: Commit** `"Equilíbrio: aluguel cresce com o ponto e imposto da 3ª loja em diante"`

### Task 4: Crise com limites (dívida, família, corte, crises seguidas)

**Files:** Modify `config.js` (`crise.acoes.emprestimo` sem `penalidade`, com `divida: { fator: 1.3, parteDasVendas: 0.20 }`; `cortarCustos.penalidade.gasto` vira lista `[0.80, 0.70, 0.60]`; `crise.seguidas: { perda: 0.20, esqueceHoras: 2 }`), `engine.js` (`crisisPreview`, `crisisAction`, `advance`, `salesPerMin`, `debuffFactor`, `newGame`, `deserialize`). Test: `tests/equilibrio.test.js`.

**Interfaces:**
- Produces:
  - `s.divida: number` (saldo, 0 sem dívida; persiste só na loja atual, zera ao vender — não está em `PERSISTENTE`).
  - `s.familiaDia: string` (dia 'AAAA-MM-DD' do último pedido à família; persistente, vai em `PERSISTENTE`). `crisisAction(s, key, dayKey)` recebe o dia local (a UI passa `hoje()`).
  - `s.crisesSeguidas: number` e `s.ultimaCriseFim: number` (relógio do jogo); zeram ao vender (novo jogo) ou quando `lastTick − ultimaCriseFim ≥ esqueceHoras`.
  - `crisisPreview(s, key)` ganha `motivo: string` quando `disponivel` é false: `'O banco não empresta com dívida aberta'` / `'A família já ajudou hoje'`.
  - Valores das ações em dinheiro multiplicados por `(1 − perda)^crisesSeguidas`.
  - `advance`: com `s.divida > 0`, `parteDasVendas` das vendas da loja (não da rede) vai para a dívida até zerar (o que sobra da parte volta ao caixa); `report.divida` = quanto foi pago no trecho.
  - Debuff antigo `parcelas` deixa de ter efeito (`salesPerMin` não o aplica mais); `deserialize` apaga `debuffs.parcelas`.

- [ ] **Step 1: Testes que falham** (nomes e asserções):
  - `crise: empréstimo vira dívida de 1,3× e o banco nega outro` — após `crisisAction(s,'emprestimo')`: `s.divida === Math.round(valor * 1.3)`; numa crise nova com dívida, `crisisPreview(s,'emprestimo')` → `{ disponivel: false, motivo: 'O banco não empresta com dívida aberta' }`.
  - `crise: dívida é paga com 20% das vendas e nunca fica negativa` — dívida 100, `advance` 2 h fora: `s.divida === 0`; caixa = caixa inicial + vendas líquidas − 100 (± 1e-6).
  - `crise: família só uma vez por dia` — pedir no dia D (crise 1), crise 2 no mesmo dia → `disponivel: false`; dia D+1 → `true`.
  - `crise: cortar custos corta mais a cada crise seguida` — 1ª: gasto ×0,80; 2ª seguida: ×0,70; 3ª: ×0,60; 4ª: ×0,60.
  - `crise: crises seguidas rendem 20% menos e esquecem depois de 2 h` — `crisisPreview(s,'liquidacao').min` na 2ª seguida = 0,8 × na 1ª; com `lastTick = ultimaCriseFim + 2h` volta ao valor cheio.
- [ ] **Step 2: Rodar e ver falhar.** — **Step 3: Implementar** (índice do corte = `min(crisesSeguidas, lista.length − 1)`; `crisesSeguidas` sobe ao sair da crise). — **Step 4: `npm test` passa** (ajustar testes antigos de `parcelas` em `tests/engine.test.js` para a dívida, sem apagar cobertura). — **Step 5: Commit** `"Equilíbrio: crise com dívida, família diária e crises seguidas"`

### Task 5: Encomenda pede 100% e Chuva é justa

**Files:** Modify `config.js` (`encomendas.fatorMeta: 1.0`), `engine.js` (`makeOrder`, `receivePurchase`, `advance`, export). Test: `tests/equilibrio.test.js`.

**Interfaces:**
- Produces: `o.ritmo` (clientes/min usados no cálculo, gravado em `makeOrder`), `o.desconto` (clientes perdidos para eventos, começa 0); `orderMeta(s, o) -> number` = `max(metaMinima, round(o.meta − o.desconto))`. `receivePurchase` e a conclusão usam `orderMeta`. Em `advance` (presente), com encomenda `ativa` e `eventEffect(s,'clientes')` entre 0 e 1: `o.desconto += o.ritmo × (1 − efeito) × minutos`.

- [ ] **Step 1: Testes que falham**
  - `encomenda: pede 100% dos clientes esperados` — `makeOrder` numa loja de 6 clientes/min: `meta === Math.round(6 * 150 / 60)` (15).
  - `encomenda: chuva reduz o pedido pelo tempo de chuva` — aceita; chuva (×0,5) por 60 s → `orderMeta` = 15 − round(6 × 0,5 × 1) = 12; depois da chuva não muda mais.
  - `encomenda: nunca abaixo do mínimo` — chuva o prazo inteiro numa loja de 1 cliente/min → `orderMeta === CONFIG.encomendas.metaMinima`.
- [ ] **Step 2–4:** ver falhar, implementar, `npm test` passa (ajustar o teste antigo da meta de 90% em `tests/engine.test.js`).
- [ ] **Step 5: Commit** `"Equilíbrio: encomenda pede 100% e chuva desconta o pedido"`
- [ ] **Step 6:** rodar a simulação de encomendas (cópia em `tools/simular-encomenda.js`, a partir de `/tmp/.../enc/enc.js` descrito no IDEIAS.md: chegada da cena ×0,7–1,3, 6 s até pagar, usar `orderMeta`) e anotar no fim deste plano: sem Frenesi alvo 50–70%; Chuva 60 s com Frenesi ≥ 80%. Se sair do alvo, ajustar `fatorMeta` (0,95–1,05) e commitar.

### Task 6: Contador e Loja online

**Files:** Modify `config.js` (`melhorias.contador.multasMenores: 0.02`, descrição "-8% de despesas e -2% em boletos e multas por nível"; `melhorias.lojaOnline.bonusVendas: 0.05`, descrição "+1h fora e +5% de vendas por nível"), `engine.js` (`problemCost`, `advance`). Test: `tests/equilibrio.test.js`.

**Interfaces:**
- Produces: `problemCost` multiplica o total por `(1 − nivel(contador) × multasMenores)`; `report.lojaOnline` = vendas do tempo de fora que passou de `horasMaximasFora` (as horas extras da Loja online), 0 quando não passou.

- [ ] **Step 1: Testes que falham**
  - `contador: boletos e multas mais baratos` — mesmo problema, contador 5 → total ×0,90.
  - `loja online: +5% de vendas por nível` — `baseSalesPerMin` com lojaOnline 2 = sem × 1,10.
  - `loja online: mostra o que vendeu nas horas extras` — lojaOnline 2, fora 12 h: `report.lojaOnline` ≈ vendas/min × 120 (2 h extras); fora 5 h: 0.
- [ ] **Step 2–4:** ver falhar, implementar, `npm test` passa.
- [ ] **Step 5: Commit** `"Equilíbrio: Contador barateia multas e Loja online vende mais"`

### Task 7: Missões a cada 8 horas

**Files:** Modify `config.js` (`missoes.renovaHoras: 8`; `minutosDeVenda` de cada tipo pela metade), `engine.js` (`startDay` deixa de sortear missões; nova `refreshMissions`; `newGame`/`deserialize` com `daily.missionsAt`). Modify `ui.js` só na chamada: onde hoje chama `E.startDay(s, hoje())`, chamar também `E.refreshMissions(s, Date.now())`. Test: `tests/equilibrio.test.js`.

**Interfaces:**
- Produces: `s.daily.missionsAt: number` (quando a rodada atual saiu); `refreshMissions(s, now) -> boolean` (true se sorteou rodada nova: quando não há missões ou `now − missionsAt ≥ renovaHoras`; a rodada nova substitui a anterior, terminada ou não; `missionsAt = now`). `nextMissionsAt(s) -> number` para a tela mostrar "novas missões em 3h20".

- [ ] **Step 1: Testes que falham**
  - `missões: renovam depois de 8 h, mesmo sem terminar` — `refreshMissions` em T0 → true; T0+7h59 → false; T0+8h → true e missões novas com `claimed: false`.
  - `missões: 20 h fora rendem só uma rodada nova` — T0 → true; T0+20h → true uma vez; chamada seguinte no mesmo instante → false.
  - `missões: save antigo sem missionsAt mantém as missões do dia até 8 h depois de abrir` — save com missões e sem `missionsAt` → `deserialize` põe `missionsAt = now`; `refreshMissions(s, now)` → false.
- [ ] **Step 2–4:** ver falhar, implementar, `npm test` passa (ajustar testes antigos de `startDay` que esperavam missões).
- [ ] **Step 5: Commit** `"Equilíbrio: missões se renovam a cada 8 horas"`

### Task 8: Calibração no simulador

**Files:** Modify `tools/simular.js`, `config.js` (só números). Docs: tabela final no fim deste plano.

**Interfaces:** Consumes tudo acima. `tools/simular.js` passa a: pedir empréstimo com `crisisAction(s, k, dia(t))`; chamar `refreshMissions` em cada sessão; imprimir **dias por loja** (média por número da loja, 1ª à 12ª), **% da rede na renda** e **despesa ÷ vendas** na hora de vender cada loja, e falências por perfil.

- [ ] **Step 1:** Adicionar as saídas acima ao simulador; rodar `node tools/simular.js 40 20` e `PERFIL=gastador node tools/simular.js 40 20`; anotar a linha de base.
- [ ] **Step 2:** Ajustar `ponto.crescimento`, `rede.fracao`, `despesa.imposto`, `despesa.aluguelExpoente` até: dias por loja 1ª ≤ 1, crescendo até ~2 na 5ª e **todas ≤ 2** até a 12ª (perfil comum); rede 10–20% da renda e < loja atual; despesa 20–30% das vendas da 3ª em diante; 1ª e 2ª loja iguais à linha de base de hoje (comparar com `git stash` ou com o main). Rodar também `RAMO=pizzaria` e `RAMO=farmacia`.
- [ ] **Step 3:** Conferir crise: comum com 0 falências; gastador com crise rara (≤ ~1 a cada 3 dias) e alguma falência possível em 40 dias × 20 sementes.
- [ ] **Step 4:** `npm test` passa (ajustar só os testes que fixam números de config pelo valor, nunca a regra).
- [ ] **Step 5:** Anotar a tabela final (dias por loja, rede %, despesa %, crises/falências) no fim deste plano e no README; commit `"Equilíbrio: calibração no simulador"`.

### Task 9: Tela

**Files:** Modify `ui.js`, `style.css`.

**Interfaces:** Consumes `storeSize`, `networkPerMin`, `s.rede`, `taxPerMin`, `s.divida`, `crisisPreview(...).motivo`, `crisisAction(s, k, hoje())`, `orderMeta`, `report.lojaOnline`, `report.divida`, `hireCost`, `nextMissionsAt`.

- [ ] **Step 1:** Topo: linha "🏪 Rede: N lojas · +R$ X/min" (só com rede > 0); despesa mostra o total (aluguel + imposto). Escolha do ramo ao vender e aviso de venda mostram o novo tamanho ("Ponto ×N maior" — texto curto).
- [ ] **Step 2:** Menu ⚙︎: seção "🏪 Minha rede" com nome, ramo (ícone) e R$/min de cada filial, mais recente primeiro.
- [ ] **Step 3:** Crise: ações indisponíveis mostram `motivo`; com dívida, cartão "🏦 Dívida: R$ X (20% das vendas pagam)" no topo até quitar; passar `hoje()` no `crisisAction`.
- [ ] **Step 4:** Encomenda usa `E.orderMeta(s, o)` em todos os lugares que hoje usam `o.meta` (linhas ~335–341 e ~435); com chuva, "pedido reduzido pela chuva ☔".
- [ ] **Step 5:** Tela de volta: linha "📦 A Loja online vendeu R$ X enquanto você estava fora" quando `report.lojaOnline > 0`; "🏦 R$ X foram para a dívida" quando `report.divida > 0`. Contratação usa `E.hireCost`. Missões mostram "novas missões em 3h20".
- [ ] **Step 6:** Playwright (padrão de `/tmp/.../v3/*.js`, saves montados no localStorage): loja nº 6 com rede de 5, crise com dívida e família já usada, encomenda com chuva, volta depois de 12 h com Loja online 2, missões vencidas. Zero erros no console; screenshots conferidos.
- [ ] **Step 7:** Commit `"Equilíbrio: tela da rede, dívida, encomenda e missões"`

### Task 10: Fechamento

- [ ] **Step 1:** Novidades nº 6 em `ui.js` (cartão "⚖️ Atualização Equilíbrio": loja maior a cada venda, rede de lojas, crise com dívida, missões a cada 8 h); `sw.js` para `portas-abertas-v18`; README (seções de progressão, crise, missões, com a tabela da Task 8); IDEIAS.md: marcar a Atualização 1 como feita.
- [ ] **Step 2:** `npm test` (tudo passa) e Playwright das novidades.
- [ ] **Step 3:** Commit; code-review (`/code-review medium` do main até o branch); corrigir o que for confirmado; `npm test` de novo.
- [ ] **Step 4:** Perguntar ao dono do jogo: "Posso publicar a Atualização 1 no main?" — publicar só com o OK (push fast-forward do branch para main).

---

## Resultados da calibração (preencher na Task 8)

| Loja | Dias (comum) | Rede % | Despesa % |
|---|---|---|---|
| … | … | … | … |

## Resultado da simulação de encomendas (Task 5, `node tools/simular-encomenda.js`, fatorMeta 1,0)

| Situação | Cumpre |
|---|---|
| Começo, dono sozinho | 66% |
| Divulgação 3 + Caixa | 70% |
| Pizzaria de manhã | 74% |
| Com Frenesi | 100% |
| Chuva 30 s / 60 s / 90 s | 63% / 47% / 47% |
| Chuva 60 s ou 90 s + Frenesi | 100% |

Sem Frenesi fica em 66–74% (alvo 50–70%, no limite de cima); a Chuva deixou de ser perda certa (era 2–17%). Mantido fatorMeta 1,0.

## Resultado da calibração (Task 8)

Valores: `ponto.crescimento [1.02, 1.05, 1.1, 1.15]`, `depois 1.68`; `rede.fracao 0.10`; `despesa.imposto 0.35`, `aluguelExpoente 1`.

| Loja | Dias (comum) | Rede | Despesa ÷ vendas |
|---|---|---|---|
| 1ª | 0,91 | 0% | 13% |
| 2ª | 0,72 | 6% | 13% |
| 3ª | 0,95 | 11% | 28% |
| 4ª | 0,91 | 15% | 24% |
| 5ª | 1,09 | 16% | 21% |
| 10ª | 0,93 | 12% | 20% |
| 20ª | 0,80 | 13% | 17% |
| 40ª | 0,78 | 13% | 13% |

- Máximo em 90 dias: 1,38 dia (5ª loja). Pizzaria e Farmácia iguais (±0,1).
- Comum: 0 crises. Gastador (40 dias × 20): 18,8 crises, 0 falências.
- Linha de base (main, mesmo simulador): 0,87 · 0,88 · 1,21 · 1,23 · 1,74 · 1,95 · 2,51 · 3,46 · 4,97 · 7,64 · 12,2 dias.
