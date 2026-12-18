# 🎨 Personalização do dono e decoração da loja — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cardápio 🎨 Personalizar (👤 Dono / 🏪 Loja) com básicos de graça e 12 itens especiais desenhados, liberados por
conquistas, com bônus que só valem em uso.

**Architecture:** Catálogo em `config.js` (`C.visual`), regras em `engine.js` (ganho, escolha, bônus dentro de `bonus()`,
como os pets), cardápio em `ui.js`, desenho em `scene.js` (`svgBoneco` do dono + itens da loja) e `style.css`.

**Tech Stack:** JS puro, `node:test`, Playwright (Chromium), `tools/simular.js`.

**Spec:** `docs/superpowers/specs/2026-12-18-personalizacao-design.md`

## Global Constraints

- Escolhas em `s.settings.visual = { dono: {pele, cabelo, corte, camisa, chapeu, oculos, roupa, acessorio}, loja: {letreiro, tapete, planta, quadro, balcao} }`; persiste entre lojas (está em `settings`).
- Padrão = dono e loja de hoje: pele `PELES[0]`, cabelo `CABELOS[0]`, corte `curto`, camisa `#2d5a43`, chapéu `bone` (laranja `#e8833a`), óculos `nenhum`, roupa `avental`, acessório `nenhum`; letreiro `padrao`, tapete `padrao`, planta `vaso`, quadro `nenhum`, balcão `sino`.
- Especiais e bônus exatamente como na tabela do spec (props já existentes: `clientesExtra`, `gastoExtra`, `frenesiSegExtra`, `bonusVendas`, `presenteExtra`, `descontoExtra`, `danoMenor`, `horasForaExtra`).
- Liberação: `{ serie: k, nivel: 2|3 }` ou `{ secreta: k }`; bônus só se ganho E em uso.
- Não mexer em piso, parede e toldo dos ramos. Nenhum item cobre balcão, porta, balões ou clientes.
- Entrega: cache `sw.js` v58, `NOVIDADES` 29, nota 6.3 no topo de `notas.js`, FAQ "Como personalizo o dono e a loja?".

## Review Focus

1. Save antigo / backup / nuvem sem `settings.visual` ou com valores inválidos (item especial não ganho, cor fora da lista) → cai no padrão daquele espaço, sem erro (Task 1).
2. Item em uso deixa de estar ganho (ex.: save importado de outro aparelho) → bônus some e o desenho volta ao básico (Task 1).
3. Vender a loja / falir / trocar de ramo → escolhas continuam iguais (Task 1).
4. Ritmo: todos os especiais equipados assim que ganhos não passam de ~+1 loja em 14 dias no simulador (Task 1, passo do simulador).
5. Cena com Bar (quadro de giz), Shopping (telão) e telas de 320 px → itens não sobrepõem balcão, porta e balões (Task 3).

---

### Task 1: Catálogo e regras no motor

**Files:** Modify `config.js`, `engine.js`, `tools/simular.js` · Test: `tests/visual.test.js` (novo)

**Interfaces — Produces:**
- `C.visual.dono` / `C.visual.loja`: `{ espaco: { itens: { id: { nome, icone, basico?: true, libera?: {serie,nivel}|{secreta}, efeito?: string, <prop>: n } } } }` mais `C.visual.cores = { pele, cabelo, camisa, letreiro }` (arrays).
- `E.visualGanho(s, lado, espaco, id) -> boolean`, `E.visualAtual(s) -> {dono, loja}` (sempre válido, com fallback ao padrão), `E.setVisual(s, lado, espaco, valor) -> boolean`, `E.visualNovos(s) -> [{lado, espaco, id}]` (especiais ganhos e ainda não vistos, via `settings.visualVisto`), `E.marcarVisualVisto(s)`.
- `bonus(s, prop)` soma o `prop` de cada especial em uso e ganho.

- [ ] Step 1: testes em `tests/visual.test.js`:
  `visual: padrão igual ao dono e à loja de hoje` (deepEqual dos valores do padrão nas Global Constraints);
  `visual: especial bloqueado não equipa e não dá bônus` (`setVisual(s,'dono','chapeu','coroa') === false`; `bonus(s,'gastoExtra')` igual ao de antes);
  `visual: série prata libera e o bônus vale só em uso` (s.series.clientes = 2 → `setVisual(...'chapeu','palha')` true → `bonus(s,'clientesExtra')` sobe 0,05; trocar para `bone` → volta);
  `visual: secreta libera` (s.secretas.madrugada = true → camisa florida → `presenteExtra` +0,25);
  `visual: save antigo e valores inválidos caem no padrão` (deserialize sem `visual`; com `chapeu: 'coroa'` não ganho; com `pele: '#000'`);
  `visual: continua depois de vender a loja` (`sellStore` mantém `settings.visual`);
  `visual: itens novos aparecem uma vez` (`visualNovos` lista palha; após `marcarVisualVisto` lista vazia).
- [ ] Step 2: `node --test tests/visual.test.js` → FAIL (funções não existem).
- [ ] Step 3: implementar; `deserialize` limpa `settings.visual` com `visualAtual`; `bonus()` ganha o laço dos especiais.
- [ ] Step 4: `npm test` → PASS.
- [ ] Step 5: simulador: `VISUAL=1` equipa cada especial assim que ganho; registrar o dia médio de liberação de cada um e
  comparar `node tools/simular.js 14 20` com e sem `VISUAL=1`. Expected: diferença ≤ 0,5 loja em 14 dias e nenhum
  especial saindo antes do 2º dia. Se falhar, trocar a liberação (prata↔ouro) e ledger a regra.
- [ ] Step 6: commit "Personalização: catálogo e regras".

### Task 2: Cardápio 🎨 Personalizar

**Files:** Modify `ui.js`, `style.css` · Test: Playwright (script no scratchpad)

**Interfaces — Consumes:** Task 1. **Produces:** `cena.definirVisual(visual)` chamado ao abrir o jogo e a cada troca (Task 3 implementa).

- [ ] Step 1: botão **🎨 Personalizar** em ⚙️ Ajustes logo acima de "Pet da loja"; bolinha nele e em ⚙️ quando `visualNovos` não vazio.
- [ ] Step 2: janela com abas 👤 Dono / 🏪 Loja, prévia ao vivo (boneco do dono grande via o mesmo `svgBoneco`; na aba Loja,
  a própria cena atrás da janela aparece reduzida no topo, ou um recorte — escolha do construtor), fileiras por espaço;
  especial bloqueado com 🔒 e o texto da liberação ("🥈 prata em Pé no acelerador"); especial ganho mostra o efeito.
- [ ] Step 3: aviso "🎁 Item novo para personalizar: 👑 Coroa" quando um especial é ganho (mesmo lugar dos avisos de série).
- [ ] Step 4: FAQ "Como personalizo o dono e a loja?" (lista os especiais com liberação e bônus, gerada de `C.visual`);
  nota 6.3 "🎨 Personalização" no topo de `notas.js`; novidade com `NOVIDADES = 29`; `sw.js` v58.
- [ ] Step 5: Playwright 390 e 320 px, claro e escuro: abrir, trocar cada básico, ver 🔒, equipar um especial com save que o tem; 0 erros; `npm test` passa.
- [ ] Step 6: commit "Personalização: cardápio, FAQ e versão 6.3".

### Task 3: Desenhos na cena

**Files:** Modify `scene.js`, `style.css` · Test: Playwright + `npm test`

- [ ] Step 1: `svgBoneco` aceita `chapeu` (bone/palha/coroa), `oculos` (grau/escuros), `roupa` (avental/terno/florida), `acessorio` (corrente); o dono (funcionário 0) usa `visualAtual(s).dono`; clientes e outros funcionários não mudam.
- [ ] Step 2: loja: letreiro (cor; neon com brilho piscando), tapete (padrão/listrado/liso/vermelho), planta no balcão (vaso/cacto/samambaia), quadro na parede (nenhum/paisagem/dourado; escondido onde o ramo já tem algo no lugar, ex. Bar), enfeite do balcão (sino/gato da sorte acenando/troféu).
- [ ] Step 3: menos animação e `prefers-reduced-motion` param neon e gato da sorte.
- [ ] Step 4: screenshots: Loja, Bar e Shopping, tudo básico e tudo especial, 390 e 320 px; conferir nada sobre balcão/porta/balões; 0 erros.
- [ ] Step 5: commit "Personalização: desenhos do dono e da loja".
