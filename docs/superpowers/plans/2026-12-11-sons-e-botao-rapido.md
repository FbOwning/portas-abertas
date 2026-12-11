# Sons do ambiente + botão rápido de evolução — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** a loja soar viva (porta, burburinho, chuva, peças, pets, música opcional) e comprar a melhor evolução com 1 toque.

**Architecture:** o motor ganha `bestUpgrade(s)` (escolha pura, testável) e `settings.musica`. A tela ganha o botão
abaixo dos poderes, que reaproveita a ação `melhorar`. O `sound.js` ganha sons novos, uma camada de ambiente
(ruído filtrado com volume ajustável) e uma caixinha de música por notas; a tela só informa o estado a cada tique.

**Tech Stack:** JS puro (UMD), Web Audio API, node --test, Playwright.

**Spec:** docs/superpowers/specs/2026-12-11-sons-e-botao-rapido-design.md

## Global Constraints

- Sem arquivos de áudio. Música começa desligada (`settings.musica: false`); com `settings.som` desligado nada toca.
- Sino da porta no máximo 1 a cada 2 s. Ambiente abaixo dos efeitos; música abaixo do ambiente.
- Ambiente e música param com o jogo em segundo plano (`document.hidden`), na crise e falida.
- Contratações não entram no botão. O equilíbrio do jogo não muda.
- Textos em português. Cache sobe para v30. Novidades nº 12.

## Review Focus

1. Save antigo sem `settings.musica` abre com música desligada, sem erro.
2. Botão com dinheiro exato no preço: compra; com R$ 1 a menos: apagado com "faltam R$ 1".
3. Ramo sem melhoria de peça (ou peça já no máximo): o 2º grupo não sugere melhoria de outro ramo.
4. Voltar do segundo plano: ambiente e música não tocam em dobro (sem nós duplicados).
5. iPhone: nada toca antes do primeiro toque na tela; ligar 🎵 sem nenhum toque anterior não dá erro.

---

### Task 1: Motor — escolha do botão e chave da música

**Files:** `engine.js`, `tests/botao.test.js` (novo).

**Interfaces — Produces:**
- `bestUpgrade(s) -> null | { tudoMax: true } | { key, custo, nivel, pode, falta, grupo: 1|2 }`
  - `null` na crise ou falida.
  - Grupo 1: evoluções do ramo (`upgradesForRamo`) abaixo do máximo cujo +1 nível aumenta `netPerMin` (calculado
    com Frenesi, evento e poder desligados num clone raso de `s`); vence o maior `ganho / custo`.
  - Grupo 2 (só quando o grupo 1 está vazio): as demais abaixo do máximo, a mais barata.
  - `nivel` = nível que será comprado; `pode` = `canBuy(s, key)`; `falta = max(0, custo − s.cash)`.
- `SETTINGS_PADRAO.musica = false`; `deserialize` mantém booleano.

- [ ] Testes (escrever e ver falhar):
  - `bestUpgrade: escolhe o maior ganho por real` — save novo: o resultado é o `key` de maior Δnet/custo,
    conferido calculando à mão no teste para todas as evoluções do grupo 1.
  - `bestUpgrade: Megafone, Estoque e melhoria da peça só no 2º grupo, pela mais barata` — grupo 1 todo no máximo →
    `grupo === 2` e `custo` é o menor entre os restantes; nunca a melhoria de outro ramo.
  - `bestUpgrade: tudo no máximo` → `{ tudoMax: true }`.
  - `bestUpgrade: some na crise` → `null`.
  - `bestUpgrade: dinheiro exato compra, R$ 1 a menos falta 1`.
  - `bestUpgrade: Frenesi ativo não muda a sugestão`.
  - `settings: save antigo sem musica abre com musica false`.
- [ ] Implementar; `npm test` verde. Commit "Motor: escolha do botão rápido e chave da música".

### Task 2: Botão rápido na tela

**Files:** `index.html`, `ui.js`, `style.css`.

**Interfaces — Consumes:** `E.bestUpgrade(s)`. Ação existente `melhorar` com `data-k`.

- [ ] `<button id="btnRapido" class="rapido" data-acao="melhorar">` logo depois de `#poderes`.
- [ ] A cada tique: `null` → `hidden`; `tudoMax` → "✅ Tudo no máximo" desabilitado; senão
  "{icone} {nome} nv {nivel} · R$ {custo}", `data-k = key`, classe `apagado` + "faltam R$ X" quando `!pode`.
  Ícone de melhoria de peça via `ICONES_MELHORIA`.
- [ ] Toque usa o mesmo caminho da compra normal (aviso, animação, som `melhoria`).
- [ ] Playwright (celular e PC): botão aparece, compra e muda para a próxima sugestão; apagado sem dinheiro;
  some na crise; 0 erros; sem rolagem no PC. Commit "Botão rápido de evolução".

### Task 3: Sons

**Files:** `sound.js`, `scene.js`, `ui.js`.

**Interfaces — Produces (sound.js):**
- `Som.tocar(nome)` com nomes novos: `porta`, `prateleira`, `peca-<id>` para as 10 peças
  (vitrine, forno, ilha, provador, elevador, cadeira, moto, balcao, sabores, banheira), `pet-<tipo>` para os 6 pets.
  `moeda` um pouco mais alto e com variação de tom.
- `Som.ambiente({ clientes, chuva, ativo })` — ruído filtrado contínuo; volume do burburinho ∝ `min(clientes, 6)`,
  zero com `!ativo`; chuva liga/desliga. Idempotente (nunca cria nós em dobro).
- `Som.musica(ligada, { noite, frenesi })` — melodia curta em repetição agendada por notas; tempo mais lento à noite,
  mais rápido no Frenesi. `ligada=false` para tudo.
- `Som.pausar(oculto)` — suspende ambiente e música em segundo plano.
- Tudo respeita `Som.ligar(false)` e nada roda sem `AudioContext` desbloqueado.

- [ ] Ganchos: `cena.aoCliente` (sino, limitado a 1/2 s); toque na peça → `peca-<id>`; pet → `pet-<tipo>`;
  prateleira → `prateleira`. Tique da tela chama `Som.ambiente` e `Som.musica` com o estado (clientes na cena,
  evento chuva ativo, crise/falida, hora, Frenesi). `visibilitychange` → `Som.pausar`.
- [ ] Menu ⚙︎: botão "🎵 Música: ligada/desligada" (`settings.musica`).
- [ ] Playwright: abrir com som, provocar clientes, chuva, toques e ligar a música; 0 erros no console; contar
  que o número de fontes de ambiente não cresce depois de ocultar/mostrar a página 3 vezes.
  Commit "Sons: porta, ambiente, chuva, peças, pets e música".

### Task 4: Textos e fechamento

- [ ] Novidades nº 12 (botão rápido + sons + 🎵 no menu). FAQ: pergunta do botão rápido e da música.
  Cache v30. README.
- [ ] `npm test` verde. Revisão final por revisor independente; Críticos/Importantes com teste RED→GREEN.
  Relatório e OK do dono antes de publicar.
