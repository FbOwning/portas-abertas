# Save na nuvem — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o save do jogador vai para a nuvem sozinho (conta opcional, login por código de e-mail) e volta em qualquer aparelho, sem travar o jogo e sem nunca sobrescrever um save mais novo sem o jogador escolher.

**Architecture:** um módulo novo `nuvem.js` (UMD, como `notas.js`) com a lógica pura de decisão e um "sincronizador" que recebe `auth` e `repo` injetados (falsos nos testes, Supabase no jogo). `ui.js` só desenha o cartão, a tela de escolha e chama o sincronizador nos momentos certos. A biblioteca oficial do Supabase fica em `lib/supabase.js`, no cache offline.

**Tech Stack:** JS puro no navegador, `@supabase/supabase-js` 2.120.1 (build UMD), Supabase (Postgres + Auth OTP por e-mail), `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-18-save-na-nuvem-design.md`

## Global Constraints

- Conta opcional; com `C.nuvem.url` vazia nada aparece e o jogo é idêntico ao de hoje.
- Login só por código de 6 números por e-mail (`signInWithOtp` + `verifyOtp` tipo `'email'`), nunca link nem Google.
- Subida: a cada `C.nuvem.intervaloMin` = 2 min se mudou, ao ocultar (`visibilitychange`), em `pagehide`, depois de vender loja, no evento `online` se pendente, e no botão "Salvar agora".
- Nenhuma ação do jogo espera a nuvem; toda chamada de rede tem tempo-limite de 15 s e falha vira "pendente".
- Nunca sobrescrever save mais novo sem escolha; o save que fica de fora vira reserva (aparelho: `localStorage['portas-abertas-nuvem-reserva']`; nuvem: coluna `reserva`).
- "Jogo novo" = 1ª loja (`run` 1) e `stats.totalEarned` < `C.nuvem.jogoNovoAte` = 5000.
- Metadados em `localStorage['portas-abertas-nuvem']` = `{ aparelho, versaoVista, marca, ultimoEnvio, aceite }`; nunca dentro do save.
- Save > 500 KB não sobe (avisa).
- Contato da política: portasabertasidle@gmail.com. Servidor: região São Paulo (sa-east-1).
- Nenhuma chave secreta (service role) no repositório nem na sessão; só URL + chave "anon" em `config.js`.
- Textos em português simples; e-mail mascarado no cartão (`fu***@gmail.com`).
- Entrega: `notas.js` 6.0 "Save na nuvem", `NOVIDADES` 27, cache `sw.js` v55 com `lib/supabase.js`, `nuvem.js`, `privacidade.html`.

## Review Focus

1. Código digitado com espaço, traço ou errado/vencido → aceita "123 456", mensagem clara e dá para tentar de novo (Task 2).
2. Rede que trava sem responder no meio da subida → em 15 s vira pendente, o jogo segue, a próxima chance tenta de novo (Task 2).
3. Duas subidas ao mesmo tempo (intervalo + `pagehide`) → só uma vai; a outra só marca que há mais a subir (Task 2).
4. Save da nuvem estragado (não abre com `importBackup`) → não troca o do aparelho, avisa (Task 2).
5. Sessão que deixou de valer (resposta 401/JWT) → cartão volta para "entrar", save do aparelho intacto (Task 2).

---

### Task 1: Lógica pura da nuvem

**Files:**
- Create: `nuvem.js`
- Test: `tests/nuvem.test.js`
- Modify: `package.json` só se o script de teste não pegar `tests/*.test.js` (hoje pega).

**Interfaces:**
- Produces (em `module.exports` / `self.Nuvem`):
  - `marca(s) -> string`: `${s.run}|${s.wins||0}|${soma dos níveis em s.upgrades}|${soma de s.uso.botoes}` (só ações do jogador; o tempo fora não muda a marca).
  - `jogoNovo(s, cfg) -> boolean`: `(s.run||1) === 1 && (s.stats.totalEarned||0) < cfg.jogoNovoAte`.
  - `resumo(s, C) -> { ramo, icone, loja, dinheiro }` com `C.ramos[s.ramo].nome/icone`, `loja = s.run`, `dinheiro = s.cash`.
  - `mascararEmail(email) -> string`: `'fulano@gmail.com' → 'fu***@gmail.com'`, `'a@b.co' → 'a***@b.co'`.
  - `decidir({ local, meta, nuvem, cfg }) -> 'subir' | 'trazer' | 'perguntar' | 'nada'` (`nuvem` = linha `{ save, atualizado_em, ... }` ou `null`).
  - `limparCodigo(txt) -> string`: só dígitos (`' 123-456 ' → '123456'`).

- [ ] **Step 1: testes** em `tests/nuvem.test.js` (montar saves com `createEngine(CONFIG).newGame(T0)`):
  - `decidir`: nuvem `null` → `'subir'`; local jogo novo + nuvem → `'trazer'`; `meta.versaoVista === nuvem.atualizado_em` e `meta.marca === marca(local)` → `'nada'`; mesma versão e marca diferente → `'subir'`; versão diferente, `meta.versaoVista` preenchida e marca igual → `'trazer'`; versão diferente e marca diferente → `'perguntar'`; `meta.versaoVista` vazia e local com progresso (run 3) → `'perguntar'`.
  - `marca` não muda depois de `E.advance(s, T0 + 5h)`; muda depois de comprar uma evolução.
  - `jogoNovo`: run 1 com 4999 → true; 5000 → false; run 2 → false.
  - `mascararEmail` e `limparCodigo` com os exemplos acima.
- [ ] **Step 2:** `node --test tests/nuvem.test.js` → falha (módulo não existe).
- [ ] **Step 3:** implementar em `nuvem.js` no formato UMD de `notas.js`.
- [ ] **Step 4:** `npm test` → tudo passa.
- [ ] **Step 5:** commit "Nuvem: lógica pura de decisão".

### Task 2: Sincronizador (com auth e repo injetados)

**Files:**
- Modify: `nuvem.js`
- Test: `tests/nuvem.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces: `criarSincronia({ auth, repo, E, C, armazenamento, agora, tempoLimiteMs = 15000, versaoJogo })` → objeto:
  - `estado() -> { logado, email, pendente, ultimoEnvio, ocupado, erro }`
  - `async enviarCodigo(email) -> { ok } | { ok: false, erro: 'email' | 'limite' | 'offline' | 'outro' }`
  - `async confirmarCodigo(email, codigo) -> { ok } | { ok: false, erro: 'codigo' | 'offline' | 'outro' }` (usa `limparCodigo`; guarda `meta.aceite = agora()`)
  - `async verificar(s) -> { acao: 'subir'|'trazer'|'perguntar'|'nada'|'offline'|'saiu', nuvem? }`
  - `async subir(s) -> { ok } | { ok: false, motivo: 'conflito'|'offline'|'saiu'|'grande'|'ocupado' }`
  - `trazer(nuvem, sAtual) -> sNovo` (lança se o save da nuvem não abrir; guarda `E.exportBackup(sAtual)` na reserva local; `meta.versaoVista = nuvem.atualizado_em`, `meta.marca = marca(sNovo)`)
  - `async manterLocal(s, nuvem) -> { ok } | {...}` (atualiza com `reserva = nuvem.save` condicionado a `nuvem.atualizado_em`)
  - `reserva() -> string | null`, `async sair()`, `async apagarConta()`
- Contrato dos injetados (o real vem na Task 3):
  - `auth = { enviar(email), confirmar(email, token), sair(), usuario() -> { id, email } | null, apagarConta() }`
  - `repo = { ler(id) -> linha|null, inserir(linha) -> { atualizado_em }, atualizar(id, campos, versao) -> { atualizado_em } | null }`
  - Erros: `{ offline: true }` para falha de rede, `{ status: 401 }` para sessão inválida, `{ duplicado: true }` no insert repetido.

- [ ] **Step 1: testes** com `auth`/`repo` falsos em memória e `armazenamento` = objeto com `getItem/setItem/removeItem`:
  - primeira subida faz `inserir` com `save` = `E.exportBackup(s)`, `ramo`, `loja`, `dinheiro`, `versao_jogo`, `aparelho`, `aceite_privacidade`; `meta.versaoVista` = retorno.
  - segunda subida faz `atualizar(id, campos, versaoVista)`; se o repo devolve `null` → `motivo: 'conflito'` e `meta` não muda.
  - repo lança `{ offline: true }` → `motivo: 'offline'`, `estado().pendente === true`; a próxima subida tenta de novo.
  - repo que nunca responde + `tempoLimiteMs: 50` → `motivo: 'offline'` em ~50 ms.
  - duas `subir` em paralelo → o repo recebe uma chamada; a segunda devolve `motivo: 'ocupado'` e deixa `pendente`.
  - save serializado > 500 000 caracteres → `motivo: 'grande'`, repo não é chamado.
  - repo lança `{ status: 401 }` → `motivo: 'saiu'`, `estado().logado === false`, `armazenamento` do save não é tocado.
  - `confirmarCodigo('a@b.co', ' 123 456 ')` chama `auth.confirmar('a@b.co', '123456')`; erro do auth → `erro: 'codigo'`.
  - `verificar` devolve o que `decidir` devolve, com `nuvem` junto; offline → `acao: 'offline'`.
  - `trazer` com `nuvem.save = 'lixo'` lança e não muda a reserva nem a meta.
  - `trazer` ok: `reserva()` é o backup do save antigo.
  - `apagarConta` chama `auth.apagarConta`, limpa a meta (mantém `aparelho`).
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3:** implementar `criarSincronia` em `nuvem.js` (`aparelho` = id aleatório criado uma vez; tempo-limite com `Promise.race`).
- [ ] **Step 4:** `npm test` → passa.
- [ ] **Step 5:** commit "Nuvem: sincronizador com conflito, offline e reserva".

### Task 3: Supabase de verdade (biblioteca, adaptadores, banco e guia do dono)

**Files:**
- Create: `lib/supabase.js` (de `npm pack @supabase/supabase-js@2.120.1`, arquivo `dist/umd/supabase.js`, sem alterar; no topo um comentário com versão e origem)
- Create: `docs/nuvem/supabase.sql` (tabela, regras e função do desenho + consulta de exportação sem e-mail: `select save, ramo, loja, versao_jogo, atualizado_em from public.saves;`)
- Create: `docs/nuvem/passo-a-passo.md` (para o dono: criar projeto sa-east-1, colar o SQL, ativar OTP de 6 dígitos, modelo do e-mail em português com `{{ .Token }}`, SMTP do Brevo com remetente portasabertasidle@gmail.com, onde achar URL e chave anon, como exportar o CSV dos saves)
- Modify: `nuvem.js` (adaptadores), `config.js` (`nuvem: { url: '', chave: '', intervaloMin: 2, jogoNovoAte: 5000 }`), `index.html` (scripts `lib/supabase.js` e `nuvem.js` antes de `ui.js`), `sw.js` (ARQUIVOS)
- Test: `tests/nuvem.test.js`

**Interfaces:**
- Produces: `ativa(C) -> boolean` (url e chave preenchidas e `self.supabase` carregado); `criarAuthSupabase(cliente)`, `criarRepoSupabase(cliente)` cumprindo o contrato da Task 2 (erros de rede → `{ offline: true }`, PGRST301/401 → `{ status: 401 }`, `23505` → `{ duplicado: true }`); `conectar(C) -> { auth, repo } | null` (cria o cliente com `persistSession: true, autoRefreshToken: true, storageKey: 'portas-abertas-sessao'`).

- [ ] **Step 1: testes**: `ativa({ nuvem: { url: '', chave: '' } }) === false`; `criarRepoSupabase` com um cliente falso de corrente (`from().select().eq().maybeSingle()` etc.) traduz `{ error: { code: '23505' } }` em `{ duplicado: true }` e `TypeError('Failed to fetch')` em `{ offline: true }`; `sw.js` lista `lib/supabase.js`, `nuvem.js`.
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3:** baixar a biblioteca, escrever adaptadores, config, scripts, SQL e passo a passo.
- [ ] **Step 4:** `npm test` passa; no navegador com `url` vazia, o jogo abre sem erros e sem cartão.
- [ ] **Step 5:** commit "Nuvem: biblioteca do Supabase, adaptadores, SQL e passo a passo".

### Task 4: Tela (cartão, escolha, ganchos e reserva)

**Files:**
- Modify: `ui.js`, `style.css`
- Test: `tests/nuvem-tela.test.js` não existe hoje para tela; usar Playwright (script em scratchpad) com `window.__nuvemTeste = { auth, repo }` (falsos) lido por `conectar` quando presente.

**Interfaces:**
- Consumes: `criarSincronia`, `conectar`, `ativa`, `resumo`, `mascararEmail`.
- Produces: `cartaoNuvem() -> html` dentro de `abrirMenu()`, acima de "💾 Backup"; `mostrarEscolhaNuvem(nuvem)`; `subirNuvem(motivo)`; ações `nuvem-enviar`, `nuvem-confirmar`, `nuvem-reenviar`, `nuvem-trocar-email`, `nuvem-salvar`, `nuvem-sair`, `nuvem-apagar`, `nuvem-escolher` (data-lado `aqui`|`nuvem`), `nuvem-reserva`.

- [ ] **Step 1:** cartão nos 3 estados do desenho (sem conta / código / com conta) + linha "⏳ Vai salvar quando a internet voltar" quando pendente e offline; "Enviar código" desabilitado sem e-mail válido e aceite marcado; "Reenviar" só depois de 60 s; "Apagar minha conta" pede digitar APAGAR; "Sair" pergunta antes.
- [ ] **Step 2:** tela de escolha lado a lado (ramo + ícone, loja nº, dinheiro, "agora"/data) com os dois botões "Ficar com este"; aviso "☁️ Progresso trazido da nuvem" quando traz sem perguntar; save estragado → aviso e nada muda.
- [ ] **Step 3:** ganchos: `verificar` ao abrir (se logado) e logo depois do login; `subir` a cada 2 min se `marca` mudou ou pendente, em `visibilitychange` oculto, `pagehide`, depois de `E.sellStore`/`E.restart`, no evento `online`; subida com `motivo: 'conflito'` → `verificar` e, se for o caso, a tela de escolha; `'saiu'` → cartão volta para "entrar"; nada disso bloqueia a tela.
- [ ] **Step 4:** em 💾 Backup, "Recuperar o save que ficou de fora" (só quando há reserva) → confirma e troca.
- [ ] **Step 5:** Playwright com falsos: os 3 estados, escolha nos dois lados, offline, sem `url` (nenhum cartão), modo escuro, tela de 320 px; zero erros de página. `npm test` passa.
- [ ] **Step 6:** commit "Nuvem: cartão em Ajustes, escolha de saves e subida automática".

### Task 5: Política, convites e entrega

**Files:**
- Create: `privacidade.html` (estilo de `notas.html`, modo escuro do save, botão voltar; conteúdo do desenho; contato portasabertasidle@gmail.com; menores de 12 só com autorização dos pais)
- Modify: `ui.js` (`NOVIDADES = 27` com o convite; convite único depois da 1ª venda: `s.settings.conviteNuvem`), `faq.js` (perguntas: "Como salvo na nuvem?", "Preciso entrar toda vez?", "Como apago minha conta?"), `notas.js` (6.0 "Save na nuvem"), `sw.js` (v55 + `privacidade.html`)
- Test: `tests/notas.test.js` (já confere a ordem), novo teste em `tests/nuvem.test.js`: `sw.js` lista `privacidade.html`.

- [ ] **Step 1:** teste do `sw.js` → falha.
- [ ] **Step 2:** escrever página, convites, FAQ, nota e cache.
- [ ] **Step 3:** `npm test` passa; Playwright: link da política abre e volta; convite aparece uma vez só depois da 1ª venda e não volta.
- [ ] **Step 4:** commit "Nuvem: política de privacidade, convites e versão 6.0".

### Task 6: Ponta a ponta com o projeto real (depende do dono)

Só depois que o dono seguir `docs/nuvem/passo-a-passo.md`, passar URL + chave anon e liberar `<id>.supabase.co` na rede.

- [ ] **Step 1:** pôr URL e chave em `config.js`; commit.
- [ ] **Step 2:** Playwright no projeto real com um e-mail do dono: enviar código, o dono lê o código e me passa, confirmar; subir; abrir em outro contexto do navegador (outro "aparelho") e entrar → trazer; jogar nos dois → perguntar; apagar conta → linha some.
- [ ] **Step 3:** offline (rede cortada no Playwright) → pendente e sobe ao voltar.
- [ ] **Step 4:** exportar CSV de teste e rodar `node tools/analisar-saves.js saves.csv` (o analisador já acha os códigos `EMPREENDEDOR1:` em qualquer CSV).
- [ ] **Step 5:** relatório ao dono e pedido de OK para o `main`.
