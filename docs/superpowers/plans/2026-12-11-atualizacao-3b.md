# Atualização 3b: Sorveteria e Pet shop — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dois ramos novos no molde de peça da Atualização 2 — 🍦 Sorveteria (libera na 2ª venda, pico 12h–17h, sofre mais na Chuva) e 🐾 Pet shop (3ª venda, banho e tosa com venda sem cliente).

**Architecture:** só configuração + uma regra nova no motor (Chuva mais forte por ramo); cena ganha tema, produtos, falas e a arte das duas peças; telas e textos reaproveitam o que existe.

**Tech Stack:** JS puro (UMD), `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-atualizacao-3-design.md` (parte 3b)

## Global Constraints

- Fila: 0 Lojinha · 1 Padaria e Mercadinho · 2 Oficina e **Sorveteria** · 3 Salão e **Pet shop** · 4 Pizzaria · 5 Farmácia · 6 Loja de roupas. Nenhum ramo atual muda de lugar.
- Quem não toca vende igual; quem toca ganha 10–15% com o jogo aberto; nenhuma loja passa de 2 dias para o jogador comum; cada ramo novo rende parecido com o ramo que libera junto (Sorveteria ~ Oficina, Pet shop ~ Salão).
- Textos em português; FAQ, novidades nº 11, cache `portas-abertas-v28`, README.

## Review Focus

1. Save antigo com `wins` ≥ 3 vê os dois ramos novos liberados na próxima venda, sem erro.
2. Pico da Sorveteria atravessando horas na encomenda (prazo não fica impossível na virada das 17h).
3. Chuva na Sorveteria com encomenda ativa: o pedido diminui proporcional à Chuva mais forte.
4. Banho do Pet shop na crise ou com a prateleira vazia: não vende na crise; não tira item da prateleira.
5. Melhorias das peças novas só aparecem no ramo delas e têm ícone.

---

### Task 1: Ramos, peças e melhorias (config + motor)

**Files:** `config.js`, `engine.js`. Test: `tests/ramos3b.test.js` (novo).

**Valores iniciais (a calibrar na Task 2):**
- `ramos.sorveteria`: nome 'Sorveteria', ícone 🍦, `lojasVendidasParaLiberar: 2`, descrição 'Muito movimento à tarde (12h–17h)', clientes 1.6, gasto 0.6, vip 1, vendas 1.1,
  `picoPorHora: [{de:12, ate:17, x:1.6}, {de:17, ate:21, x:1}, {de:21, ate:8, x:0.5}, {de:8, ate:12, x:0.8}]`, `chuvaClientes: 0.3`.
  Peça `sabores` 'Balcão de sabores' 🍨, frase 'Cobertura extra! toque', toque `[40,60]`/12 s, bônus `{restam:3, gasto:1.3}`; poder 'Dia de calor' ☀️ 60 s / 240 s, `clientes: 1.35`.
- `ramos.petshop`: nome 'Pet shop', ícone 🐾, `lojasVendidasParaLiberar: 3`, descrição 'Banho e tosa: poucos clientes, caros', clientes 0.5, gasto 2.3, vip 0.8, vendas 1.12.
  Peça `banheira` 'Banheira de banho e tosa' 🛁, frase 'Banho pronto! toque', toque `[50,80]`/12 s, bônus `{restam:0, vendaDireta:2}`; poder 'Feira de adoção' 🐶 60 s / 240 s, `clientes: 1.35`.
- Melhorias: `freezerMaior` (ramo sorveteria, `bonusMaior: 0.08`), `secadorPotente` (ramo petshop, `intervaloMenor: 0.06`), `custoBase: 40` como as outras de peça.
- Nomes do dado (`nomes.porRamo`): tipos/estilos/especiais para os dois (≥ 6 tipos, ≥ 10 estilos, ≥ 6 especiais). Itens de encomenda: sorveteria 'casquinhas', petshop 'banhos'.
- **Motor — Chuva por ramo:** `eventEffect(s, 'clientes')` com Chuva ativa usa `ramo.chuvaClientes` quando existir.

- [ ] Step 1: testes — os dois ramos liberam na 2ª/3ª venda (`ramoLiberado` com wins 1→não, 2→sorveteria, 3→petshop); `ramoHourFactor` da Sorveteria às 14h = 1.6 e às 23h = 0.5; Chuva na Sorveteria → fator de clientes 0.3 (na Lojinha continua 0.5); toque da banheira com `vendaDireta:2` põe dinheiro no caixa, não tira da prateleira e falha na crise; `upgradesForRamo` mostra `freezerMaior` só na Sorveteria e `secadorPotente` só no Pet shop; `storeNameIdea('sorveteria')` e `('petshop')` devolvem nomes do ramo; save antigo com wins 4 vende para a Sorveteria.
- [ ] Step 2: falham. Step 3: implementar. Step 4: verde (inclusive `tests/icones.test.js` falhando até a Task 3 ganhar os ícones — rodar só depois dela, ou já colocar os ícones aqui). Commit.

### Task 2: Calibração

**Files:** `tools/simular.js` (deixar os dois ramos fora da escolha automática, como Mercadinho e Roupas, exceto com `RAMO=`), `config.js`.

- [ ] `RAMO=sorveteria` e `RAMO=petshop`, 30 sementes × 40 dias: lojas vendidas ±5% do mesmo jogador em Oficina / Salão; loja mais lenta < 2 dias.
- [ ] Ganho de quem toca (script de calibração das peças): 10–15% com o jogo aberto. Ajustar `gasto`, `vendas`, `bonus` e intervalos.
- [ ] Registrar a tabela no fim deste plano. Commit.

### Task 3: Cena e telas

**Files:** `scene.js`, `style.css`, `ui.js`.

- [ ] Tema: Sorveteria (toldo rosa-menta, parede de listras pastel, chão quadriculado claro), Pet shop (toldo azul e amarelo, parede com patinhas, chão de madeira clara). Produtos da prateleira (🍦🍨🧁🍫🍓🥤 / 🦴🥫🧸🐾🧴🦮). Falas do ramo.
- [ ] Peças no lugar da janela, como o Forno: Balcão de sabores (vitrine com potes coloridos, a cobertura escorre ao pedir toque) e Banheira (banheira com espuma e um cachorro; ao tocar, o cachorro sai limpinho e o dinheiro flutua).
- [ ] Pet shop: alguns clientes entram com um bichinho (🐕/🐈) ao lado.
- [ ] Ícones das melhorias (🧊 Freezer maior, 💨 Secador potente) em `ICONES_MELHORIA`; explicação da 1ª vez já vem do molde.
- [ ] Playwright: fotos dos dois ramos parados e pedindo toque, tocar na banheira põe dinheiro; 0 erros; sem rolagem no PC. Commit.

### Task 4: Textos e fechamento

- [ ] FAQ (os ramos novos entram na lista de ramos e de peças, com números do config; teste do FAQ cobre os dois). Novidades nº 11. Cache v28. README.
- [ ] `npm test` verde. Revisão final por revisor independente; Críticos/Importantes com teste RED→GREEN. Relatório e OK do dono antes de publicar.

## Calibração (Task 2, 11/12)

- **Ritmo (30 sementes × 40 dias, ramo forçado):** Sorveteria 38,6 lojas × Oficina 39,1 (−1%); Pet shop 44,0 × Salão
  45,4 (−3%). Padrão sem os ramos novos: 45,4 (= main). Loja mais lenta: 1,46 dia (Sorveteria) e 1,38 (Pet shop).
- **Pet shop ajustado:** com 2 banhos por toque e o poder ×1,35, quem tocava ganhava ~20% e o ramo rendia 12% abaixo
  do Salão. Agora 1 banho por toque, poder ×1,25 e vendas ×1,3.
- **Ganho de quem toca (60 min abertos, sem/com equipe, melhoria 0/5):** Sorveteria 12,0 / 17,4 / 12,2 / 16,2% ·
  Pet shop 11,2 / 12,1 / 8,7 / 9,7% (Oficina, para comparar: 11,0 / 15,8 / 10,2 / 14,7%).
