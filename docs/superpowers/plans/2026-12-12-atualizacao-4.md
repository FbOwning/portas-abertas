# Atualização 4 (4a + 4b) — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 4a: conquistas em séries (🥉/🥈/🥇) + secretas, títulos, barras de progresso e 4 pets especiais. 4b: ramos de talento Equipe e Ofício, Maestria ♾️ e os ramos ☕ Cafeteria e 🎮 Loja de games.

**Architecture:** Config declara séries (`C.series`), secretas (`C.secretas`), pets especiais em `C.pets.tipos` (com `especial`, `requer`, efeito) e os talentos/ramos novos no formato existente. O motor ganha `checkSeries(s)` (retorna níveis novos e paga prêmios), `seriesProgress(s, k)`, `titulos(s)`/`setTitulo`, contagens novas em `s.stats`, e lê os bônus do pet especial ativo nos pontos que já leem talentos/conquistas. A UI só desenha.

**Tech Stack:** JS puro, node:test, `tools/simular*.js`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-atualizacao-4-design.md`

## Global Constraints
- As 13 conquistas antigas e a fórmula das resistências não mudam (efeito e condição).
- Nenhuma conquista nova soma % de bônus. Prêmios: 🥉 dinheiro (~30 min de `salesPerMin` da loja atual), 🥈 +1 ⭐ (`s.stars`), 🥇 título (+ pet em 4 séries).
- Pets especiais: bônus só com o pet ativo; só o Faísca brilha pedindo toque.
- Título e pet são `settings` (sobrevivem à venda). Saves antigos abrem sem perder nada.
- Contagens novas começam em zero na publicação: `diasSeguidos`, `ramosJogados` (lista), `petToques`.
- Nenhuma loja passa de 2 dias no simulador; Maestria +1% vendas/nível, custo 1, 2, 3… ⭐.
- Textos em português; novidades nº 14 (4a) e nº 15 (4b); cache sobe em cada entrega.

## Review Focus
- Save antigo com muitas estatísticas: ganha de uma vez vários bronzes/pratas — os prêmios entram uma vez só e o aviso não vira uma enxurrada (um aviso resumido).
- Dias seguidos: virar o dia com o jogo fechado vários dias seguidos (conta), pular um dia (zera), voltar o relógio do celular (não soma).
- Pet especial escolhido e depois bloqueado por save editado → volta para o gato, como o Faísca.
- Bronze pago em crise (salesPerMin 0) não paga 0: usa o mínimo de R$ 100 × tamanho do ponto.
- Ramos novos: saves antigos com `wins` alto liberam Cafeteria/Games na próxima venda; encomenda e Chuva corretas na Cafeteria (Chuva *aumenta* clientes).

---

# Entrega 4a

### Task 1: Séries, secretas e contagens novas (motor)
**Files:** `config.js` (`series`, `secretas`), `engine.js`, test `tests/series.test.js`.
**Produces:** `checkSeries(s) -> [{ serie, nivel: 1|2|3, premio: { dinheiro?|estrelas?|titulo?|pet? } }]`; `seriesProgress(s, k) -> { nivel, atual, proxima, meta }`; `checkSecretas(s, evento) -> [k]`; `registrarDia(s, dayKey)` atualiza `stats.diasSeguidos`/`ultimoDia`; `registrarRamo(s)` adiciona `s.ramo` em `stats.ramosJogados`; `s.series = { [k]: nivel }`, `s.secretas = { [k]: true }`.
- Séries (`stat` → metas bronze/prata/ouro iniciais, calibradas na Task 3): clientes `customers` 1.000/10.000/100.000; VIPs `vips` 25/250/2.500; faturamento `totalEarned` 1e6/1e8/1e10; frenesi `frenzies` 50/500/3.000; problemas `problemsResolved` 50/500/3.000; crises `crisesSurvived` 3/15/50; lojas `wins` 3/6/10; ramos `ramosJogados.length` 3/6/10; encomendas `orders` 10/100/500; peças `pecaToques` 100/1.000/10.000; dias seguidos `diasSeguidos` 3/7/30.
- Títulos de ouro (um por série) e pets: lojas→🦊 raposa, ramos→🐱 astronauta, problemas→🦉 coruja, diasSeguidos→🐢 tartaruga.
- Secretas (6): madrugada (abrir entre 0h e 4h), petCarinho (`petToques` ≥ 50), vendaApertada (vender com caixa < 1% da meta), maratona (10 evoluções em 60 s), semCrise (vender 3 lojas seguidas sem crise), vipDuplo (2 VIPs na loja ao mesmo tempo). Prêmio: título.
- [ ] Testes (ver falhar): níveis sobem um de cada vez, mas um save com stats altas ganha 🥉+🥈+🥇 na mesma checagem e cada prêmio entra uma vez; prata soma 1 ⭐; bronze paga ≥ mínimo em crise; dias seguidos (dia seguinte +1, pulou zera, mesmo dia não soma, dia anterior não soma); ramos sem repetição; secretas por evento; save antigo sem `series`/`secretas` abre com `{}`; tudo sobrevive à venda.
- [ ] Implementar; `npm test` verde; commit.

### Task 2: Títulos e pets especiais (motor)
**Files:** `config.js` (`pets.tipos` + `especial`, `requer`, `efeito`), `engine.js`, test `tests/series.test.js`.
**Produces:** `titulos(s) -> [{ id, nome }]`; `setTitulo(s, id|'')`; `petOptions(s)` inclui os especiais ganhos; `petBloqueados(s) -> [{ tipo, dica }]`; `petBonus(s, chave)` lido em: duração do Frenesi (+3 s raposa), horas fora (+1 h astronauta), peso dos problemas (×0,95 coruja), presente diário (×1,5 tartaruga).
- [ ] Testes: título só se ganho; setTitulo inválido → false; pet especial não ganho → setPet false; com pet ativo o efeito aparece e some ao trocar; save com pet especial não ganho volta para gato; Faísca inalterado.
- [ ] Implementar; commit.

### Task 3: Calibração
- [ ] `tools/simular-series.js`: jogador comum e jogador intenso por 60 dias; registrar em que dia cai cada 🥉/🥈/🥇 e quantas ⭐ extras entram. Alvo: primeiro bronze no 1º dia, pratas em semanas (≈ 1 ⭐ extra por semana no jogador comum), ouros em meses; pets especiais não mudam o ritmo mais que 5%; nenhuma loja passa de 2 dias. Ajustar metas em `config.js`, registrar a tabela no ledger. Commit.

### Task 4: Interface 4a
**Files:** `index.html`, `ui.js`, `style.css`, `scene.js`.
- [ ] Aba Progresso: conquistas por categoria (séries com 3 medalhas e barra "atual/meta" + próximo prêmio; antigas com barra quando têm número; secretas "❓ Secreta" até ganhar); resistências com barra até o máximo; seletor de título.
- [ ] Topo: título ao lado do nome da loja.
- [ ] Aviso ao ganhar (um por checagem: "🏆 3 conquistas novas!" quando várias), som `conquista`, prêmios aplicados; bolinha da Progresso (conquista nova) já cobre.
- [ ] Pets: escolha com especiais (⭐ no cantinho) e bloqueados com cadeado + dica; cena desenha os 4 especiais (emoji como os domésticos, brilho leve, sem "toque").
- [ ] Contagem de `petToques` no carinho do pet.
- [ ] Navegador 390 e 320 px: sem erros, sem barra de rolagem lateral. Commit.

### Task 5: Fechamento 4a
- [ ] FAQ (séries, títulos, pets especiais), novidades nº 14, cache, README.
- [ ] Revisão de código independente; corrigir importantes; relatório; OK do dono para publicar; IDEIAS + documento.

# Entrega 4b

### Task 6: Talentos Equipe, Ofício e Maestria (motor)
**Files:** `config.js` (`talentos.equipe`, `talentos.oficio`, `maestria`), `engine.js`, test `tests/talentos4b.test.js`.
- Equipe: contratoBarato (−8% contratação/nível, max 3), acordo (−6% salário, max 3), estoquistaLigeiro (+20% reposição, max 2), caixaExpresso (+20% cobrança, max 2).
- Ofício: freguesEncomenda (+10% prêmio, max 3), maosDeFada (+10% bônus do toque, max 3), poderCarregado (−8% recarga do poder, max 2), peDeMeia (+5 p.p. das vendas para a dívida, max 2).
- Maestria: abre com todos os outros no máximo; nível n custa n ⭐; +1% vendas por nível; `refazer` devolve as estrelas da Maestria também.
- [ ] Testes: cada efeito aparece no ponto certo; Maestria trancada até tudo no máximo; custo crescente; refazer devolve tudo; save antigo sem os ramos abre igual. Commit.

### Task 7: Ramos ☕ Cafeteria e 🎮 Loja de games (motor + config)
**Files:** `config.js` (`ramos.cafeteria`, `ramos.games`, nomes do 🎲, itens de encomenda, melhorias `moedorProfissional` e `fliperamaTurbo`, evento `lancamento` só no Games), `engine.js` (só se o molde não cobrir), test `tests/ramos4b.test.js`.
- Cafeteria: `lojasVendidasParaLiberar: 4`; pico 6–11h ×1,7, 11–18 ×1, 18–6 ×0,6; `chuvaClientes: 1.2`; clientes altos, gasto baixo; peça `espresso` com efeito "entram 2 clientes"; poder Hora do cafezinho (clientes, 60 s).
- Games: `lojasVendidasParaLiberar: 7`; clientes baixos, gasto alto, `vip: 2`; peça `fliperama` "próximo cliente paga +80%"; poder Noite de lançamento (90 s, recarga longa); evento Lançamento (mais clientes, só neste ramo).
- [ ] Testes: liberação por vendas; Chuva aumenta clientes na Cafeteria e a encomenda na Chuva não fica impossível; evento Lançamento só no Games; melhorias só no ramo; 2 clientes da peça entram. Commit.

### Task 8: Calibração 4b
- [ ] Simulador: talentos novos e Maestria não aceleram mais que ~10% o jogador intenso; Cafeteria ≈ Pizzaria, Games ≈ Loja de roupas +10%; quem toca ganha 10–15%; nenhuma loja passa de 2 dias. Ajustar e commitar.

### Task 9: Interface e fechamento 4b
- [ ] Árvore com os 2 ramos novos e a Maestria; cena da Cafeteria (balcão de café, quadro de menu, máquina de espresso no lugar da janela) e da Loja de games (prateleiras de jogos, fliperama, neon); frases e nomes; explicação da 1ª vez das peças.
- [ ] FAQ, novidades nº 15, cache; navegador; revisão independente; relatório; OK do dono.
