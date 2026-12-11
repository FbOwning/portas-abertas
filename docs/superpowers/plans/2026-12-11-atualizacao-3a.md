# Atualização 3a: pets, Faísca, missões semanais e ajustes rápidos — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** pets da loja com nome, o pet exclusivo do alfa (Faísca, com toque e guardião), missões semanais e os ajustes rápidos (novidades no menu, confirmação de venda, modo escuro, letra maior, menos animação).

**Architecture:** motor (`engine.js`) ganha estado de pet/alfa/Faísca/semana em `s.settings`, `s.alfa`, `s.faisca` e `s.daily.semana`; números em `config.js`; cena (`scene.js`) generaliza o `Gato` numa classe `Pet` com tipos; telas em `ui.js`; preferências visuais viram classes no `<body>`.

**Tech Stack:** JS puro (UMD), `node --test`, Playwright para conferir telas.

**Spec:** `docs/superpowers/specs/2026-12-11-atualizacao-3-design.md` (parte 3a)

## Global Constraints

- Textos em português. Números novos em `config.js`.
- Saves antigos abrem sem perder nada; preferências e `alfa` sobrevivem à venda da loja (entram em `PERSISTENTE` / `settings`).
- Quem não toca em nada vende igual a hoje; nenhuma loja passa de 2 dias para o jogador comum.
- Faísca: ganho total ~5–10% para quem toca (calibrado no simulador).
- `npm test` verde ao fim de cada tarefa. Cache do `sw.js` sobe uma versão. Novidades nº 10.

## Review Focus

1. Save antigo (sem `settings.pet`, sem `alfa`, sem `faisca`, sem `daily.semana`) abre com gato, sem Faísca e sem erro.
2. Faísca escolhido por quem NÃO é alfa (save editado) não dá bônus nem aparece na lista.
3. Guardião com o jogo fechado: espanta no máximo 1 problema por dia, mesmo numa ausência de 12 h que atravessa a meia-noite.
4. Virada da semana com missões semanais não resgatadas: a semana nova substitui a antiga; a estrela só é dada uma vez por semana.
5. Confirmação de venda: cancelar não vende; confirmar vende uma vez só (toque duplo não vende duas lojas).

---

### Task 1: Pets e marcação do alfa (motor + config)

**Files:** Modify `config.js`, `engine.js`. Test: `tests/pets.test.js` (novo).

**Interfaces — Produces:**
- `C.pets = { tipos: { gato, cachorro, papagaio, coelho, aquario, faisca }, nomes: { <tipo>: [..] } }`, cada tipo `{ nome, icone, alfa?: true }`; `C.alfa = { ate: null }` (string 'AAAA-MM-DD' ou null).
- `E.markAlfa(s, dayKey) -> boolean` (marca `s.alfa = true` se `C.alfa.ate` é null ou `dayKey <= C.alfa.ate`; nunca desmarca).
- `E.petOptions(s) -> string[]` (tipos disponíveis; `faisca` só se `s.alfa`; inclui `'nenhum'`).
- `E.setPet(s, tipo) -> boolean`, `E.petNameIdea(tipo, evitar) -> string`, `E.setPetName(s, nome) -> boolean` (mesma limpeza do nome da loja, máx. 16 letras).
- `s.settings`: `pet` (padrão `'gato'`), `petNome` (padrão `''` = usa o nome do tipo), `escuro`, `letraMaior`, `menosAnimacao` (padrão false). `'alfa'` entra em `PERSISTENTE`.

- [ ] Step 1: testes — save novo tem `settings.pet === 'gato'`; `markAlfa` com `ate:null` marca; com `ate:'2026-12-31'` e dia `'2027-01-02'` não marca; já marcado continua marcado; `petOptions` sem alfa não tem `faisca`, com alfa tem; `setPet(s,'faisca')` falha sem alfa; `alfa` e `settings.pet` sobrevivem a `sellStore`; save antigo sem `settings.pet` desserializa com `'gato'`; `petNameIdea('cachorro', x)` devolve nome da lista de cachorro diferente de `x`; `setPetName` limpa `<b>` e corta em 16.
- [ ] Step 2: `npm test` → falham (funções não existem).
- [ ] Step 3: implementar; nomes com ≥ 12 por tipo (ex.: gato Mingau, Frajola, Bichano, Pipoca…; cachorro Bolinha, Thor, Pudim, Caramelo…; papagaio Louro, Zé, Chico…; coelho Tambor, Algodão…; aquário Nemo, Bolha…; faisca Faísca, Brasa, Cometa, Safira…). Dado sorteia nome simples ou nome + apelido ("Mingau Jr.", "Dona Pipoca").
- [ ] Step 4: `npm test` → verde. Commit.

### Task 2: Faísca — sorte que se toca e guardião (motor)

**Files:** Modify `config.js`, `engine.js`. Test: `tests/pets.test.js`.

**Interfaces — Consumes:** Task 1 (`s.alfa`, `s.settings.pet`). **Produces:**
- `C.faisca = { intervaloSeg: [180, 240], janelaSeg: 15, douradoGasto: 3, guardiaoPorDia: 1 }` (valores iniciais).
- `E.faiscaAtivo(s) -> boolean` (`s.alfa && s.settings.pet === 'faisca'`).
- `s.faisca = { pedeAte, proximoPedido, dourado: false, guardiaoDia: '' }` (no `newGame`, limpo; `guardiaoDia` persiste via carry do próprio objeto no `sellStore`).
- `E.faiscaState(s) -> { pedindo: boolean } | null`; tick dentro do `advance` só com o jogo aberto (mesma regra do `pieceTick`).
- `E.tapFaisca(s) -> { ok: boolean }`: liga `s.faisca.dourado = true`; o próximo `rollCustomer` sai VIP com gasto × `douradoGasto` sobre o gasto de VIP e devolve `dourado: true`; conta em `stats.faiscaToques`.
- Guardião: no ponto do `advance` onde nasce um problema, se `faiscaAtivo(s)` e `s.faisca.guardiaoDia !== s.daily.day`, o tipo é sorteado, não entra em `s.problems`, `guardiaoDia = s.daily.day` e `report.guardiao = <tipo>`.

- [ ] Step 1: testes — sem alfa, `tapFaisca` → `ok:false` e problemas nascem normalmente; com Faísca ativo e pedindo, toque → próximo cliente `vip:true, dourado:true` e valor ≥ 3× o mínimo de VIP; na crise o toque falha; guardião: primeiro problema do dia some e `report.guardiao` vem preenchido, o segundo nasce; ausência de 12 h atravessando a meia-noite espanta no máximo 1 (o dia só muda em `startDay`); pet trocado para gato desliga os dois efeitos; save antigo sem `faisca` abre.
- [ ] Step 2: falham. Step 3: implementar. Step 4: verde. Commit.

### Task 3: Missões semanais (motor + config)

**Files:** Modify `config.js`, `engine.js`. Test: `tests/semana.test.js` (novo).

**Interfaces — Produces:**
- `C.missoesSemana = { porSemana: 3, estrelas: 1, tipos: { vender: { texto: 'Venda {n} loja', stat: 'wins', meta: 1, minutosDeVenda: 120 }, encomendas: { stat:'orders', meta:3 }, vips: { stat:'vips', meta:50 }, poderes: { stat:'pecaPoderes', meta:10 }, frenesi: { stat:'frenzies', meta:15 }, clientes: { stat:'customers', meta:400 } } }` (metas e prêmios iniciais; todos `minutosDeVenda: 120`).
- `E.weekKey(dayKey) -> 'AAAA-MM-DD'` da segunda-feira daquela semana.
- `E.refreshWeekly(s, dayKey) -> boolean` (cria `s.daily.semana = { key, missions:[{tipo, meta, base, recompensa, claimed}], estrela:false }` se a chave mudou).
- `E.weeklyProgress(s, m)`, `E.claimWeekly(s, i) -> number`, `E.claimWeeklyStar(s) -> boolean` (todas 3 resgatadas e `estrela` false → `s.stars += C.missoesSemana.estrelas`).
- Leitura de stat: `'wins'` lê `s.wins`; o resto lê `s.stats`.

- [ ] Step 1: testes — `weekKey('2026-12-11')` (sexta) → `'2026-12-07'`; `weekKey('2026-12-07')` → ele mesmo; `weekKey('2026-12-13')` (domingo) → `'2026-12-07'`; refresh cria 3 sem repetir; mesma semana não recria; semana nova substitui (mesmo com não resgatadas); `claimWeekly` só com meta feita e na crise devolve 0; estrela só depois das 3 e só uma vez; "vender" conta venda feita depois do refresh (`sellStore` mantém `daily`).
- [ ] Step 2: falham. Step 3: implementar. Step 4: verde. Commit.

### Task 4: Calibração

**Files:** `tools/simular.js` (opção `FAISCA=1`), `config.js`.

- [ ] Simular 30 sementes × 40 dias: jogador sem Faísca = mesmo ritmo do main (±1%); com Faísca tocando: ganho com o jogo aberto entre 5% e 10%; nenhuma loja > 2 dias. Ajustar `intervaloSeg` e `douradoGasto`.
- [ ] Prêmio das semanais: conferir que 3 × 120 min + 1 ⭐/semana não baixa o tempo médio por loja mais que ~5%; se baixar, reduzir `minutosDeVenda`.
- [ ] Registrar a tabela no fim deste plano. `npm test` verde. Commit.

### Task 5: Cena — pets e Faísca

**Files:** Modify `scene.js`, `style.css`.

**Interfaces — Consumes:** `s.settings.pet`, `E.faiscaState`. **Produces:** `cena.definirPet(tipo, nome)`, `cena.faisca(pedindo: boolean)`, `cena.aoPet` (toque no pet), `cena.aoFaisca` (toque no brilho), `cena.evento('dourado')` (boneco com brilho dourado), `cena.evento('guardiao', {tipo})`.

- [ ] Generalizar `Gato` em `Pet` com comportamento por tipo: gato (atual), cachorro (deita na porta, abana o rabo quando entra cliente), papagaio (poleiro, às vezes balão "Bem-vindo!"), coelho (pula pelo chão), aquário (no balcão, peixe nadando), faisca (voa em arcos, solta faíscas; quando pedindo, brilha e mostra balão "toque"), nenhum (nada).
- [ ] Conferir com Playwright: foto de cada pet nos ramos Lojinha e Salão; Faísca pedindo toque; 0 erros no console; sem barra de rolagem no tamanho de PC. Commit.

### Task 6: Telas

**Files:** Modify `ui.js`, `style.css`, `index.html`.

- [ ] Menu ⚙︎ → "🐾 Pet da loja": grade com os pets de `E.petOptions`, campo de nome com sugestões e 🎲 (mesmo componente do nome da loja).
- [ ] Toque no Faísca → `E.tapFaisca` → aviso "🐉 O Faísca chamou um cliente dourado!"; cliente dourado → aviso "🌟 Cliente dourado: +R$ X"; `report.guardiao` → aviso "🐉 O Faísca espantou o <problema>!" (na volta, uma linha no resumo).
- [ ] Missões: abas "Hoje" / "Semana"; na Semana, 3 missões e o cartão "Feche as 3: +1 ⭐" com botão de resgatar.
- [ ] Novidades no menu: botão "📰 Novidades" com pontinho quando `settings.novidades < NOVIDADES`; lista todos os cartões, do mais novo ao mais antigo.
- [ ] Venda: tocar no ramo abre confirmação "Vender a [nome] e abrir uma loja nova de [ramo]?" com Cancelar / Vender; o botão Vender fica desabilitado após o primeiro toque.
- [ ] Menu ⚙︎ → "Aparência": Modo escuro, Letra maior, Menos animação (classes `escuro`, `letra-maior`, `menos-animacao` no `<body>`; menos animação desliga balanços, piscadas e confetes via CSS e `cena.festa` vira no-op).
- [ ] Playwright: cada tela, escuro + letra maior juntos, confirmação de venda (cancelar e confirmar), 0 erros. Commit.

### Task 7: Textos e fechamento

**Files:** `faq.js`, `ui.js` (NOVIDADES = 10), `sw.js`, `README.md`, testes de FAQ.

- [ ] FAQ: perguntas sobre pets, Faísca (só alfa), semanais, aparência. Teste do FAQ cobre as novas perguntas sem NaN.
- [ ] Novidades nº 10. Cache `portas-abertas-v27`. README.
- [ ] `npm test` verde. Revisão final por revisor independente; corrigir Críticos/Importantes com teste RED→GREEN. Relatório e OK do dono antes de publicar.

## Calibração (Task 4, 11/12)

- **Cliente dourado:** "VIP × 3" dava de 24% a 115% a mais (Oficina, que tem VIP caríssimo, a pior). Agora o dourado
  conta como VIP, mas paga **1,5 minuto de vendas** (`douradoMinutos: 1.5`). Ganho com o jogo aberto, tocando 80%:
  Lojinha 7,2% · Padaria 6,4% · Oficina 9,0% · Salão 4,1% · Pizzaria 4,8% · Farmácia 11,4% · Mercadinho 8,5% · Roupas 8,5%.
- **Ritmo (30 sementes × 40 dias):** sem nada 45,4 lojas (= main); Faísca 46,0; semanais 46,6; os dois 46,8.
  Loja mais lenta: 1,38 dia sem nada, 1,13 com os dois. Semanais aceleram ~2,6% (< 5%): prêmio de 120 min mantido.

- **Recalibração (Task 6):** no navegador, o dourado de 1,5 min pagou R$ 24, menos que um VIP comum. Agora ele é
  mais raro e bem maior: brilha a cada **12–15 min** (janela de 20 s) e paga **6 min de vendas, nunca menos que um
  VIP**. Ganho com o jogo aberto: Lojinha 6,5% · Padaria 6,0% · Oficina 13,1% · Salão 4,9% · Pizzaria 6,0% ·
  Farmácia 11,8% · Mercadinho 9,7% · Roupas 10,5% (média ~8,6%). Ritmo: 46,7 lojas com Faísca + semanais
  (45,4 sem nada); loja mais lenta 1,38 dia.
