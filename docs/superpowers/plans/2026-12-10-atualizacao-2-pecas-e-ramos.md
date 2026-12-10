# Atualização 2 (peças dos ramos + Mercadinho e Loja de roupas) — Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada ramo ganha uma peça com toque opcional, poder para ativar e melhoria própria (Lojinha, Padaria, Mercadinho, Loja de roupas), e entram os ramos Mercadinho (1ª venda) e Loja de roupas (6ª venda, com datas especiais).

**Architecture:** Um molde de peça em `config.js` (`ramos.<k>.peca`) lido por funções genéricas do motor (`engine.js`): o motor decide quando a peça pede toque, aplica o bônus e conta o dinheiro; a cena só desenha e repassa toques (mesmo padrão da prateleira e de `setShelfWorking`). As melhorias das peças entram em `C.melhorias` com um campo `ramo`.

**Tech Stack:** JS puro (UMD), `node --test`, Playwright (Chromium pré-instalado), simulador `tools/simular.js`.

**Spec:** `docs/superpowers/specs/2026-12-10-atualizacao-2-pecas-e-ramos-design.md`

## Global Constraints
- Todo texto do jogo em português; celular primeiro (iPhone 13); sem barras de rolagem no PC.
- Quem **não toca** na peça vende igual a hoje (0% de perda); quem toca e ativa ganha **uns 10 a 15%** a mais.
- Jogo fechado: a peça não faz nada. Crise: o poder não pode ser ativado.
- Liberação: Lojinha 0, Padaria 1, **Mercadinho 1**, Oficina 2, Salão 3, Pizzaria 4, Farmácia 5, **Loja de roupas 6**.
- Mercadinho: clientes ×1,3, gasto ×0,8, prateleira com o dobro da capacidade.
- Loja de roupas: data especial ~2 min, ~+80% de clientes, uma a cada 10–15 min de jogo aberto; nas datas reais ×2 de frequência e ~+150%; fora das datas, um pouco abaixo da Lojinha.
- Datas reais: Dia das Mães = 2º domingo de maio; Namorados = 12/06; Pais = 2º domingo de agosto; Black Friday = última sexta de novembro; Natal = 18 a 24/12 (hora local do aparelho).
- Encomenda: cada cliente conta 1 (VIP 3), mesmo levando 2 itens.
- Ritmo da Equilíbrio mantido: nenhuma loja passa de 2 dias para o jogador comum.
- Save antigo continua valendo; peças começam sem melhoria e com o poder pronto.
- Novidades nº 8; cache `portas-abertas-v22`.
- Publicar no main só com o ok do dono.

## Review Focus
1. Poder ativado e depois o jogo fechado: ao voltar, nenhum bônus de peça entra no cálculo offline e o poder não fica "ativo" para sempre (teste na Task 2).
2. Trocar de ramo/vender a loja com bônus de toque pendente: a loja nova começa limpa (teste na Task 2).
3. Ofertão (2 itens) com 1 item na prateleira: o cliente leva o que tem e paga só pelo que levou, sem prateleira negativa (teste na Task 2).
4. Data especial sorteada fora da Loja de roupas: nunca acontece (teste na Task 4).
5. Save antigo de quem tem 7 lojas vendidas e estava na Farmácia: carrega sem erro e já vê Mercadinho e Loja de roupas liberados (teste na Task 1).

---

### Task 1: Ramos novos (Mercadinho e Loja de roupas)

**Files:**
- Modify: `config.js` (`ramos`, `nomes.porRamo`, `encomendas.itens`)
- Modify: `engine.js` (`shelfCapacity`)
- Test: `tests/ramos2.test.js` (novo)

**Interfaces:**
- Produces: `C.ramos.mercadinho`, `C.ramos.roupas` (chaves usadas por todas as tasks seguintes); campo de ramo `prateleira` (multiplicador da capacidade, padrão 1); `E.shelfCapacity(s)` exportado.

- [ ] **Step 1: Escrever os testes**
```js
test('ramos novos: Mercadinho na 1ª venda, Loja de roupas na 6ª', () => {
  const E = engine(); const s = E.newGame(T0);
  s.wins = 0; assert.equal(E.ramoLiberado(s, 'mercadinho'), false);
  s.wins = 1; assert.equal(E.ramoLiberado(s, 'mercadinho'), true); assert.equal(E.ramoLiberado(s, 'padaria'), true);
  s.wins = 5; assert.equal(E.ramoLiberado(s, 'roupas'), false);
  s.wins = 6; assert.equal(E.ramoLiberado(s, 'roupas'), true);
});
test('mercadinho: prateleira com o dobro da capacidade', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  assert.equal(E.shelfCapacity(s), 2 * CONFIG.prateleira.capacidade);
  assert.equal(s.prateleira, 2 * CONFIG.prateleira.capacidade);
});
test('ramos novos: nomes do dado e itens de encomenda próprios', () => {
  const E = engine(Math.random);
  for (const r of ['mercadinho', 'roupas']) {
    assert.ok(CONFIG.nomes.porRamo[r]); assert.ok(CONFIG.encomendas.itens[r]);
    assert.ok(E.storeNameIdea(r).length > 0);
  }
});
test('save antigo com 7 lojas na Farmácia carrega e vê os ramos novos', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'farmacia', wins: 7 });
  delete s.peca; // save de antes da atualização
  const s2 = E.deserialize(JSON.stringify(s), T0 + 1000);
  assert.equal(s2.ramo, 'farmacia');
  assert.ok(E.ramoLiberado(s2, 'mercadinho') && E.ramoLiberado(s2, 'roupas'));
});
```
- [ ] **Step 2:** `npm test` → FAIL (ramos não existem).
- [ ] **Step 3: Implementar.** Em `C.ramos`: `mercadinho: { nome: 'Mercadinho', icone: '🛒', lojasVendidasParaLiberar: 1, descricao: 'Muito movimento, prateleira grande', clientes: 1.3, gasto: 0.8, vip: 1, vendas: 1, prateleira: 2 }` e `roupas: { nome: 'Loja de roupas', icone: '👗', lojasVendidasParaLiberar: 6, descricao: 'Datas especiais lotam a loja', clientes: 0.9, gasto: 1.1, vip: 1, vendas: 1.15 }` (valores iniciais; a Task 5 calibra). `nomes.porRamo` com ~90 combinações cada (mesmo formato `tipos/estilos/especiais`), sem palavra repetida e dentro de `C.nomeLoja.maximoLetras`. `encomendas.itens`: `mercadinho: 'caixas de compras'`, `roupas: 'looks'`. `shelfCapacity` multiplica pela `prateleira` do ramo (arredondado).
- [ ] **Step 4:** `npm test` → PASS (todos).
- [ ] **Step 5: Commit** `Ramos novos: Mercadinho (1ª venda) e Loja de roupas (6ª)`.

### Task 2: Molde da peça no motor

**Files:**
- Modify: `config.js` (`ramos.<k>.peca` para loja, padaria, mercadinho, roupas)
- Modify: `engine.js`
- Test: `tests/pecas.test.js` (novo)

**Interfaces:**
- Consumes: `C.ramos.mercadinho/roupas` (Task 1).
- Produces:
  - Config por ramo: `peca: { id, nome, icone, frasePedido, toque: { intervaloSeg: [min, max], janelaSeg, bonus: { restam, gasto?, itens?, clientesNovos? } }, poder: { nome, icone, duracaoSeg, recargaSeg, clientes?, gasto?, itens? } }`. `gasto` e `clientes` são multiplicadores; `itens` é quantos itens cada cliente leva; `clientesNovos` é quantos clientes a cena deve criar na hora do toque.
  - Estado `s.peca = { pedeAte: 0, proximoPedido: <ms>, bonus: null | { restam, gasto, itens }, poderAte: 0, poderProntoEm: 0 }`.
  - `E.pieceOf(s) -> peca|null`
  - `E.pieceState(s) -> { pedindo: bool, bonusRestam: number, poder: { status: 'pronto'|'ativo'|'recarregando', restanteMs, totalMs } } | null`
  - `E.tapPiece(s) -> { ok: bool, clientesNovos: number }`
  - `E.activatePiecePower(s) -> bool`
  - `E.itemsForNextCustomer(s) -> number` (já aplicado dentro de `rollCustomer`, exportado para a cena e o simulador)
  - `rollCustomer(s)` passa a devolver `{ valor, vip, itens }`; `shelfTake(s, n = 1)` tira até `n` e devolve `'pegou'|'vazia'|'desistiu'` mais `levou` (quantos saíram).

Valores iniciais (a Task 5 calibra):
| Ramo | toque.intervaloSeg | janelaSeg | bonus | poder |
|---|---|---|---|---|
| loja (Vitrine) | [35, 60] | 10 | `{ restam: 0, clientesNovos: 1 }` | "Vitrine nova" 60 s, recarga 240 s, `clientes: 1.5` |
| padaria (Forno) | [40, 60] | 12 | `{ restam: 4, gasto: 1.4 }` | "Pão saindo!" 60 s, recarga 240 s, `clientes: 1.6` |
| mercadinho (Ilha) | [45, 70] | 15 | `{ restam: 6, itens: 2 }` | "Ofertão" 60 s, recarga 240 s, `itens: 2` |
| roupas (Provador) | [40, 70] | 10 | `{ restam: 1, gasto: 2 }` | "Liquidação" 90 s, recarga 300 s, `clientes: 1.8, gasto: 0.75` |

- [ ] **Step 1: Escrever os testes**
```js
test('peça: pede toque no intervalo e o toque dá o bônus aos próximos clientes', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const P = CONFIG.ramos.padaria.peca;
  assert.equal(E.pieceState(s).pedindo, false);
  for (let t = 1; t <= P.toque.intervaloSeg[1]; t++) E.advance(s, T0 + t * 1000);
  assert.equal(E.pieceState(s).pedindo, true);
  const base = E.rollCustomer(s); // rng fixo: mesmo sorteio, sem VIP
  assert.equal(E.tapPiece(s).ok, true);
  assert.equal(E.pieceState(s).pedindo, false);
  assert.equal(E.pieceState(s).bonusRestam, P.toque.bonus.restam);
  const c = E.rollCustomer(s);
  assert.equal(E.pieceState(s).bonusRestam, P.toque.bonus.restam - 1);
  assert.ok(Math.abs(c.valor - base.valor * P.toque.bonus.gasto) < 0.02);
});
test('peça: tocar fora da janela não faz nada', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  assert.deepEqual(E.tapPiece(s), { ok: false, clientesNovos: 0 });
});
test('peça: janela passa sem toque e nada muda (quem não toca vende igual)', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const antes = E.spendMultiplier(s), cpm = E.clientsPerMin(s);
  for (let t = 1; t <= 300; t++) E.advance(s, T0 + t * 1000);
  assert.equal(E.pieceState(s).bonusRestam, 0);
  assert.equal(E.spendMultiplier(s), antes); assert.equal(E.clientsPerMin(s), cpm);
  assert.equal(E.salesPerMin(s) > 0, true);
});
test('vitrine: toque pede um cliente novo para a cena', () => {
  const E = engine(); const s = E.newGame(T0);
  for (let t = 1; t <= 50; t++) E.advance(s, T0 + t * 1000); // rng 0,5: pede aos 47,5 s, janela de 10 s
  assert.deepEqual(E.tapPiece(s), { ok: true, clientesNovos: 1 });
});
test('poder: ativa, dura, recarrega; não ativa na crise', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'roupas', wins: 6 });
  const P = CONFIG.ramos.roupas.peca.poder, cpm = E.clientsPerMin(s);
  assert.equal(E.activatePiecePower(s), true);
  assert.ok(Math.abs(E.clientsPerMin(s) / cpm - P.clientes) < 1e-9);
  assert.equal(E.activatePiecePower(s), false);
  E.advance(s, T0 + (P.duracaoSeg + 1) * 1000);
  assert.equal(E.pieceState(s).poder.status, 'recarregando');
  const s2 = E.newGame(T0); s2.crisis = { used: {}, startedAt: T0 };
  assert.equal(E.activatePiecePower(s2), false);
});
test('ofertão: cliente leva 2 itens e paga 2; com 1 na prateleira leva 1 e paga 1', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  const base = E.rollCustomer(s);
  E.activatePiecePower(s);
  const c = E.rollCustomer(s);
  assert.equal(c.itens, 2); assert.ok(Math.abs(c.valor - 2 * base.valor) < 0.02);
  s.prateleira = 1;
  const r = E.shelfTake(s, 2);
  assert.equal(r.levou, 1); assert.equal(s.prateleira, 0);
});
test('encomenda: cliente de 2 itens conta 1', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'mercadinho', wins: 1 });
  s.order = { status: 'ativa', meta: 10, feitos: 0, ate: T0 + 60000 };
  E.receivePurchase(s, { valor: 10, vip: false, itens: 2 });
  assert.equal(s.order.feitos, 1);
});
test('jogo fechado: poder e bônus não entram no cálculo e não ficam presos', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  const vendas = E.salesPerMin(s);
  E.activatePiecePower(s);
  const r = E.advance(s, T0 + 3 * HORA);
  assert.ok(r.offline);
  assert.ok(Math.abs(r.sales - vendas * 180) / (vendas * 180) < 0.05);
  assert.equal(E.pieceState(s).poder.status, 'pronto');
  assert.equal(E.pieceState(s).bonusRestam, 0);
});
test('vender a loja com bônus pendente: a loja nova começa limpa', () => {
  const E = engine(); const s = E.newGame(T0, { ramo: 'padaria', wins: 1 });
  s.peca.bonus = { restam: 3, gasto: 1.4 }; s.earnedThisRun = E.goal(s);
  const n = E.sellStore(s, T0 + 1000, 'mercadinho');
  assert.equal(E.pieceState(n).bonusRestam, 0); assert.equal(E.pieceState(n).poder.status, 'pronto');
});
```
- [ ] **Step 2:** `npm test` → FAIL (`pieceState` não existe).
- [ ] **Step 3: Implementar** em `engine.js`, junto do Frenesi: estado `s.peca` em `newGame` (não é persistente; `deserialize` cria quando falta); `pieceTick(s, now)` chamado em `advance` no mesmo ramo de `shelfTick` (só com o jogo aberto e fora da crise) agenda `proximoPedido` (sorteio em `intervaloSeg`) e abre `pedeAte = now + janelaSeg`; no bloco `report.offline` zera `pedeAte`, `bonus`, `poderAte` e `poderProntoEm` (o poder volta pronto). Poder entra em `clientsPerMin` (`clientes`) e `spendMultiplier` (`gasto`) como um fator igual ao do Frenesi. `rollCustomer` aplica `itens` (poder ou bônus, o maior) multiplicando o valor e consome 1 de `bonus.restam`. `shelfTake(s, n)` devolve objeto `{ resultado, levou }`; atualizar o `aoPegar` de `ui.js` e o simulador para o novo retorno; o valor pago é proporcional a `levou / itens`. Exportar as funções da lista de Interfaces.
- [ ] **Step 4:** `npm test` → PASS (todos, inclusive os 130 antigos).
- [ ] **Step 5: Commit** `Peças: molde no motor (toque, bônus e poder)`.

### Task 3: Melhorias das peças

**Files:** Modify `config.js` (`melhorias`), `engine.js`; Test `tests/pecas.test.js`.

**Interfaces:**
- Consumes: `s.peca`, `pieceOf` (Task 2).
- Produces: `C.melhorias.<id>.ramo` (string); efeitos `intervaloMenor` (fração por nível sobre `toque.intervaloSeg`), `bonusMaior` (fração por nível somada ao excesso dos multiplicadores do poder e do bônus), `restamMais` (inteiro por nível). `E.upgradesForRamo(s) -> string[]` (melhorias sem `ramo` + as do ramo atual).
  - `vitrineDecorada` (ramo loja, `bonusMaior: 0.15`), `fornoMaior` (padaria, `intervaloMenor: 0.12`), `ilhaMaior` (mercadinho, `restamMais: 2`), `espelhoGrande` (roupas, `bonusMaior: 0.15`); todas `nivelMaximo: 5`, `custoBase`/`multiplicadorCusto` iguais aos de `megafone`.

- [ ] **Step 1: Testes:** `upgradesForRamo` da padaria contém `fornoMaior` e não `ilhaMaior`; `canBuy(s, 'ilhaMaior')` é `false` na padaria; com `fornoMaior` nível 5 o maior intervalo de pedido cai 60%; com `ilhaMaior` 2 o bônus da ilha rende `restam + 4`; com `vitrineDecorada` 1 o poder da vitrine dá `clientes` = `1 + 0.5 * 1.15`; `baseSalesPerMin` não muda com essas melhorias.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar:** `canBuy` recusa melhoria de outro ramo; efeitos lidos nas funções da Task 2.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `Peças: melhoria própria de cada ramo`.

### Task 4: Datas especiais da Loja de roupas

**Files:** Modify `config.js` (`eventos.tipos.dataEspecial`, `eventos.datasReais`), `engine.js` (`pickEvent`, `advance`); Test `tests/ramos2.test.js`.

**Interfaces:**
- Produces: `eventos.tipos.dataEspecial = { nome: 'Data especial', icone: '🛍️', duracaoSeg: 120, peso: <calibrar>, clientes: 1.8, ramo: 'roupas', nomes: ['Dia do Look Novo', 'Semana da Moda', 'Queima de Estoque', 'Festival de Verão', 'Dia da Amiga', 'Desfile na Rua'], dataReal: { peso: 2, clientes: 2.5 } }`; `E.realSpecialDate(date: Date) -> string|null` ('Dia das Mães', 'Dia dos Namorados', 'Dia dos Pais', 'Black Friday', 'Natal'); `s.event.nome` (nome sorteado) e `s.event.real` (bool); `eventEffect` usa `dataReal.clientes` quando `s.event.real`. `pickEvent(s)` ignora tipos cujo `ramo` não é `s.ramo`.

- [ ] **Step 1: Testes:**
```js
test('datas reais', () => {
  const E = engine(); const d = (a, m, dia) => new Date(a, m - 1, dia, 12);
  assert.equal(E.realSpecialDate(d(2026, 5, 10)), 'Dia das Mães');   // 2º domingo
  assert.equal(E.realSpecialDate(d(2026, 5, 3)), null);
  assert.equal(E.realSpecialDate(d(2026, 6, 12)), 'Dia dos Namorados');
  assert.equal(E.realSpecialDate(d(2026, 8, 9)), 'Dia dos Pais');
  assert.equal(E.realSpecialDate(d(2026, 11, 27)), 'Black Friday');
  assert.equal(E.realSpecialDate(d(2026, 11, 20)), null);
  assert.equal(E.realSpecialDate(d(2026, 12, 18)), 'Natal');
  assert.equal(E.realSpecialDate(d(2026, 12, 25)), null);
});
test('data especial só na Loja de roupas', () => {
  for (const ramo of ['loja', 'padaria', 'mercadinho', 'farmacia']) {
    const E = engine(Math.random); const s = E.newGame(T0, { ramo, wins: 7 });
    for (let i = 0; i < 300; i++) assert.notEqual(E.pickEvent(s), 'dataEspecial');
  }
  const E = engine(Math.random); const s = E.newGame(T0, { ramo: 'roupas', wins: 7 });
  let n = 0; for (let i = 0; i < 300; i++) if (E.pickEvent(s) === 'dataEspecial') n++;
  assert.ok(n > 0);
});
```
  mais um teste com `rng` fixo em que um evento `dataEspecial` aberto no dia 10/05/2026 tem `real: true` e `clientsPerMin` = base × 2,5.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar** (`pickEvent(s)` com peso ×`dataReal.peso` quando `realSpecialDate(new Date(now))`; exportar `pickEvent`).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `Loja de roupas: datas especiais (inventadas e reais)`.

### Task 5: Simulador e calibração

**Files:** Modify `tools/simular.js`, `config.js` (só números); Test: saída do simulador.

**Interfaces:** Consumes tudo das Tasks 1–4. Produces: env `PECA=ativo|parado` no simulador (ativo toca 80% das janelas e ativa o poder assim que pronto); env `RAMO=mercadinho|roupas` já existente.

- [ ] **Step 1:** Simulador modela pedidos/toques, poder, itens por cliente, melhorias das peças (comprar como as outras) e a data especial.
- [ ] **Step 2: Rodar** `PECA=parado node tools/simular.js 40 20` e comparar com `main` (antes da mudança, mesmo comando). Expected: dias por loja iguais ±3%.
- [ ] **Step 3: Rodar** `PECA=ativo` para `RAMO=loja`, `padaria`, `mercadinho`, `roupas` com jogo aberto. Expected: ganho das peças entre +10% e +15% nas vendas com o jogo aberto; ajustar `toque`, `poder` e melhorias até caber.
- [ ] **Step 4: Rodar** `RAMO=mercadinho SEM_ESTOQUISTA=1` e `RAMO=roupas` (com datas). Expected: Mercadinho sem Estoquista perde mais que a Lojinha, mas menos de 15%; Loja de roupas com média igual à Lojinha ±5% (sem data real) e nenhuma loja passa de 2 dias no perfil comum.
- [ ] **Step 5:** `npm test` → PASS; registrar a tabela no fim deste plano; **Commit** `Peças e ramos novos: calibração no simulador`.

### Task 6: Cena

**Files:** Modify `scene.js`, `style.css`.

**Interfaces:**
- Consumes: `E.pieceState`, `E.tapPiece`, `E.itemsForNextCustomer`, `rollCustomer().itens`, `shelfTake(s, n)` (Task 2).
- Produces: `cena.atualizar(info)` passa a aceitar `info.peca = E.pieceState(s)` e `info.pecaId`; callbacks novos em `Cena`: `aoTocarPeca()` → ui chama `E.tapPiece(s)` e, se `clientesNovos`, `cena.chegarCliente()` (criar se não existir) essa quantidade; `PRODUTOS`, `FALAS` e cores para `mercadinho` e `roupas`.

- [ ] **Step 1:** Desenhar as 4 peças em CSS/emoji nas posições do desenho (vitrine na frente, forno atrás do balcão, ilha no meio, provador no canto), sem tampar prateleira, balcão nem bonecos; balão pulando "Dourou! toque" / "Olhando a vitrine…" / "Ilha vazia! toque" / "Ficou lindo? toque" enquanto `peca.pedindo`; cliente no provador durante a janela; cliente leva sacola maior quando `itens > 1`.
- [ ] **Step 2:** Mercadinho e Loja de roupas: cores da parede/chão/toldo, produtos e frases dos funcionários.
- [ ] **Step 3: Verificar com Playwright** (iPhone 13) as 4 lojas com a peça pedindo e sem pedir; Expected: fotos sem sobreposição, 0 erros no console, sem barra de rolagem em 1280×800.
- [ ] **Step 4: Commit** `Cena: peças dos ramos e visual de Mercadinho e Loja de roupas`.

### Task 7: Telas

**Files:** Modify `ui.js`, `index.html`, `style.css`.

**Interfaces:** Consumes Tasks 2–4 (`activatePiecePower`, `pieceState`, `upgradesForRamo`, `s.event.nome/real`, `realSpecialDate`).

- [ ] **Step 1:** Botão `#btnPeca` ao lado de `#btnFrenesi` (mesma barrinha e texto de recarga), escondido quando o ramo não tem peça; desabilitado na crise.
- [ ] **Step 2:** Loja de melhorias lista `upgradesForRamo(s)`.
- [ ] **Step 3:** Aviso do evento usa `s.event.nome`; ao abrir o jogo num dia de data real na Loja de roupas, aviso "🎁 Hoje é <data>! Datas especiais em dobro" (uma vez por dia, em `s.settings`).
- [ ] **Step 4:** Primeira vez em cada ramo com peça: balão explicando o toque e o poder (guardar em `s.settings.pecasVistas`).
- [ ] **Step 5:** Escolha de ramo mostra Mercadinho e Loja de roupas com descrição e cadeado certo.
- [ ] **Step 6: Verificar com Playwright:** ativar poder, tocar na peça, comprar melhoria, ver data especial, trocar para Mercadinho na 1ª venda. Expected: 0 erros no console; o dinheiro do toque entra no caixa.
- [ ] **Step 7: Commit** `Telas: botão do poder, melhorias do ramo e avisos de data especial`.

### Task 8: FAQ, novidades, cache e docs

**Files:** Modify `faq.js`, `tests/faq.test.js`, `ui.js` (NOVIDADES = 8), `sw.js` (v22), `README.md`, `IDEIAS.md`.

- [ ] **Step 1: Teste:** o FAQ tem uma pergunta para cada peça (Vitrine, Forno, Ilha de ofertas, Provador) e cita Mercadinho e Loja de roupas; os números das respostas vêm do config (duração do poder, recarga).
- [ ] **Step 2:** `npm test` → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 3:** Novidades nº 8 (cartão curto), `portas-abertas-v22`, README (regras das peças e ramos), IDEIAS (Atualização 2 feita) e o documento de ideias.
- [ ] **Step 4: Commit** `Atualização 2: FAQ, novidades nº 8, cache v22 e docs`.

### Task 9: Revisão e publicação
- [ ] **Step 1:** Revisão de código do branch inteiro; corrigir o que for importante com teste RED→GREEN.
- [ ] **Step 2:** `npm test` → PASS; Playwright sem erros.
- [ ] **Step 3:** Relatório em português para o dono e **pedir o ok** antes de publicar no main.

---

## Resultado da calibração (Task 5)

**Peças** (`node tools/simular-pecas.js`, 60 min de jogo aberto, 30 jogadores; ganho de quem toca 80% das janelas e usa o poder sobre quem não toca; sem/com equipe, melhoria da peça 0/5):

| Ramo | sem equipe, m0 | sem equipe, m5 | equipe, m0 | equipe, m5 |
|---|---|---|---|---|
| Lojinha (Vitrine) | +15,8% | +15,0% | +12,9% | +16,5% |
| Padaria (Forno) | +11,9% | +12,3% | +11,6% | +13,9% |
| Mercadinho (Ilha) | +14,9% | +18,2% | +15,8% | +16,2% |
| Loja de roupas (Provador) | +10,2% | +12,8% | +10,0% | +12,3% |

Quem não toca: mesma renda que sem peça (diferença só de sorteio, ±2%).

**Ritmo** (`node tools/simular.js 40 20`, jogador comum): sem tocar nas peças, 45,4 lojas em 40 dias (main: 45,8); dias por loja iguais ao main ±5%. Ramo forçado a vida toda: Lojinha 36,0 · Padaria 37,0 · Mercadinho 37,3 · Loja de roupas 42,3 lojas; nenhuma loja passa de 1,71 dia (máximo).

**Prateleira sem Estoquista** (perdidos): Lojinha 8,2% · Mercadinho 9,7%. Com Estoquista: 1,3% · 1,7%.


### Depois da revisão final (limite da cena + Liquidação sem desconto)

Com o simulador passando a contar o limite de clientes na cena (6, ou 8 no Frenesi) e o Frenesi nos dois perfis, ganho de quem toca vs. quem não toca (30 sementes):

| Ramo | m0 | m5 | eq/m0 | eq/m5 | loja no máximo |
|---|---|---|---|---|---|
| Lojinha | 17,0% | 17,5% | 12,7% | 13,9% | 8,9% |
| Padaria | 8,8% | 13,3% | 9,4% | 11,5% | 5,5% |
| Mercadinho | 18,0% | 18,7% | 18,9% | 21,8% | 7,1% |
| Loja de roupas | 11,7% | 13,3% | 11,2% | 14,1% | 11,6% |

Liquidação agora é só `clientes: 1.4` (sem desconto no gasto): com a cena cheia, o desconto fazia a loja vender menos.
