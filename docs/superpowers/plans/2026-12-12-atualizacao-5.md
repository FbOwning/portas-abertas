# Atualização 5 (5a + 5b): Dinheiro e dívidas — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 5a: caloteiro com 3 jeitos de cobrar (minigame recalibrado, cobrador, tirar satisfação), score de crédito,
banco a qualquer hora e boleto com juros crescentes e protesto. 5b: agiota com visita e 5 ramos novos, um por venda: 🏋️ Academia (8), 🌸 Floricultura (9), 🍣 Restaurante japonês (10), 🏨 Pousada (11) e 🏬 Shopping (12).

**Architecture:** Números em `config.js` (`calote`, `credito`, `banco`, `boleto`, depois `agiota`). O motor ganha o score
(`s.score`, persistente), o empréstimo à vista (`s.aVista`) ao lado da dívida parcelada que já existe (`s.divida`), o
estado do cobrador dentro do problema (`p.cobrador`) e os juros do boleto calculados pelo tempo (`p.jurosDesde`). Tudo
que corre com o jogo fechado é resolvido no `advance`. A UI só desenha e chama o motor.

**Tech Stack:** JS puro, node:test, `tools/simular.js`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-atualizacao-5-design.md`

## Global Constraints
- Caloteiro: minigame até 65% (`descontoMaximo: 0.65`, `toquesParaMaximo: ~32`), soma com Lábia/bônus com teto de 75% só
  neste minigame; cobrador recupera 85–100% e fica com 25%; satisfação 120% com ~65% de chance, senão perde tudo + multa
  + clientes com medo por alguns minutos.
- Score 0–1000, começa 700 (saves antigos também); faixas 700+ / 400–699 / <400; persiste entre lojas.
- Banco: parcelado ~30%, à vista ~15% com prazo ~24 h; nome sujo nega (também o empréstimo da crise).
- Boleto: juros crescem por hora (também fechado); protesto em ~6 h (score cai, multa, banco nega até pagar).
- Saves antigos: score 700; `divida` atual continua como parcelado; boletos pendentes contam juros novos a partir da
  abertura com a versão nova (sem protesto retroativo).
- Falência continua só para quem gasta sem cuidado; nenhuma loja passa de 2 dias no simulador.
- Novidades nº 16 (5a) e nº 17 (5b); FAQ e cache em cada entrega; textos em português.

## Review Focus
- Jogo fechado por 12 h com boleto pendente, cobrador a caminho e à vista vencendo: cada coisa acontece uma vez, na
  ordem certa, e o relatório da volta conta o que houve.
- Crise no meio: boleto vira protesto durante a crise; cobrador volta durante a crise (o dinheiro entra e pode tirar
  da crise); banco/à vista com a loja falida.
- Vender a loja com cobrador a caminho, à vista aberto ou boleto protestado: o que passa para a loja nova (o nome e as
  dívidas passam; problemas da loja não).
- Toque duplo nos botões de cobrar/pegar empréstimo não cobra nem empresta duas vezes.
- Score nunca sai de 0–1000 nem vira NaN com save editado.

---

# Entrega 5a

### Task 1: Caloteiro — três jeitos de cobrar (motor)
**Files:** `config.js` (`minigames.cobranca`, `calote.cobrador`, `calote.satisfacao`), `engine.js`, test `tests/calote5a.test.js`.
- `cobrancaResult(s, toques)`: desconto = min(teto 0.75, min(1, toques/toquesParaMaximo)·0.65 + descontoExtra).
- `chamarCobrador(s, id) -> bool`: marca `p.cobrador = { volta: now + minutos·MIN, recupera: between(0.85, 1) }`; o problema
  fica pendente (continua cortando vendas) até a volta; no `advance` (aberto ou fechado), na volta resolve com desconto
  `recupera·(1 − 0.25)`; conta como problema resolvido. Não na crise/falida; não duas vezes.
- `tirarSatisfacao(s, id) -> { ok, valor }`: sucesso (`chance ~0.65`) → desconto 1,2 (entra 20% do valor no caixa);
  falha → paga o valor cheio + multa (fração do valor) e debuff `medo` (clientes ×~0,7 por ~5 min). `debuffFactor`
  passa a achar a penalidade também em `C.calote.satisfacao.penalidade`.
- [ ] Testes: teto 75% mesmo com Lábia 3 + conquistas; cobrador resolve na volta (aberto e com o jogo fechado 12 h),
  não resolve antes, não pode ser chamado duas vezes nem na crise; satisfação com rng fixo (sucesso e falha), medo reduz
  clientes e expira. Commit.

### Task 2: Score de crédito (motor)
**Files:** `config.js` (`credito`), `engine.js`, test `tests/credito5a.test.js`.
- `s.score` (PERSISTENTE; deserialize: número finito em 0–1000, senão 700). `scoreFaixa(s) -> 'limpo'|'atencao'|'sujo'`.
- `mudarScore(s, delta, motivo)` com limite 0–1000 e registro `s.scoreUltimo = { delta, motivo }` para a UI.
- Ganhos: pagar boleto (+ se pago antes de N h), quitar empréstimo, +X por hora jogada (aberta) sem boleto atrasado nem
  à vista vencido. Perdas: protesto, à vista estourado.
- [ ] Testes: começa em 700 (novo e save antigo); limites; ganho por hora só com o jogo aberto e sem atraso; persiste
  ao vender a loja. Commit.

### Task 3: Banco a qualquer hora (motor)
**Files:** `config.js` (`banco`), `engine.js`, test `tests/banco5a.test.js`.
- `bankOffer(s) -> { disponivel, motivo, limite, jurosParcelado, jurosAVista, prazoHoras }` (limite ∝ faturamento/min e
  score; juros menores com score melhor; nega com nome sujo, boleto protestado, à vista aberto, falida).
- `takeLoan(s, valor, forma)`: 'parcelado' → `s.divida += valor·(1+juros)`; 'avista' → `s.aVista = { saldo, ate }`.
- `payAVista(s)` paga tudo do caixa (sobe score); `quitarDivida(s)` paga a dívida parcelada com desconto nos juros.
- `advance`: à vista vencido → score −, vira `divida` com multa, `s.aVista = null` (uma vez, também fechado).
- Empréstimo da crise: `crisisPreview` indisponível com nome sujo ("O banco não empresta para nome sujo").
- [ ] Testes: limite e juros variam com o score; nega nos casos acima; à vista vence com o jogo fechado e vira
  parcelado com multa uma vez; quitar com desconto; dívida e à vista passam para a loja nova. Commit.

### Task 4: Boleto com juros crescentes e protesto (motor)
**Files:** `config.js` (`boleto`), `engine.js`, test `tests/boleto5a.test.js`.
- `p.jurosDesde` (novo boleto = createdAt; save antigo = hora da abertura). Juros atuais = base·(1 + taxaPorHora·horas).
- Em `protestoHoras` (~6): `p.protestado = true`, score −, multa somada ao boleto (uma vez; também fechado).
- `problemCost` usa os juros atuais. Pagar boleto protestado limpa o bloqueio do banco.
- [ ] Testes: juros sobem com o tempo (aberto e fechado); protesto uma vez; save antigo sem protesto retroativo;
  banco nega com protesto e volta a oferecer depois de pagar. Commit.

### Task 5: Calibração 5a
- [ ] Simulador: estratégias de cobrança (minigame bom/médio, cobrador, satisfação) com resultados próximos e nenhuma
  dominante; quem resolve boleto logo não sente diferença, quem deixa parado perde de verdade; banco usado com cuidado
  acelera pouco; perfil gastador continua sem falir à toa; ritmo de lojas ±5% do main; nenhuma loja > 2 dias. Commit.

### Task 6: Interface e fechamento 5a
- [ ] Janela do caloteiro com os 3 jeitos (valor esperado de cada um); cobrador a caminho no cartão do problema
  (contagem); boleto mostra juros subindo e o selo de PROTESTO; score na aba ⭐ Progresso (medidor e faixa) e aviso
  quando muda de faixa; botão 🏦 Banco (valor, parcelado/à vista, prazo, quitar); relatório da volta com o que
  aconteceu fora; FAQ; novidades nº 16; cache.
- [ ] Navegador (celular e 320 px); revisão independente; relatório; OK do dono.

---

# Entrega 5b

### Task 7: Agiota (motor)
- `agiotaOffer`/`takeAgiota(s, valor)` (sempre disponível, também na crise como ação extra), juros crescendo por hora,
  score −; `pagarAgiota`; em `visitaHoras` sem pagar → visita: leva 1 nível de evolução, debuff `medo`, repete se
  continuar devendo. Testes incluindo jogo fechado e crise. Commit.

### Task 8: Ramos 🏋️ Academia e 🏬 Shopping (motor + config)
- Academia: 8 vendas, `mensalidades` (parte das vendas automáticas não depende de cliente e vale fechado), picos
  6–9 h e 18–21 h, peça Esteira (próximos 3 gastam mais), poder Aula aberta.
- Shopping: **12** vendas, clientes e gasto altos, despesa maior (`despesas` do ramo), peça Telão de anúncio, trocada da escada rolante em 15/12 (entram 3
  clientes), poder Liquidação do shopping, evento Feirão de fim de semana (só no ramo).
- Melhorias, nomes do 🎲, itens de encomenda. Testes. Commit.

### Task 8b: Ramos 🌸 Floricultura, 🍣 Restaurante japonês e 🏨 Pousada (motor + config)
- Floricultura: 9 vendas, evento só do ramo *Datas das flores* (mesmo mecanismo da data especial da Loja de roupas,
  `ramo: 'floricultura'`, `dataReal` mais forte nas datas reais), peça Buquê pronto (`vendaDireta`, como a moto),
  poder Semana das flores.
- Restaurante japonês: 10 vendas, gasto alto, `picoPorHora` com almoço 11–14 h e jantar 19–23 h, peça Esteira de
  sushi (próximos 2 gastam muito mais), poder Festival de temaki.
- Pousada: 11 vendas, poucos clientes e gasto alto, `horasForaExtra: 2` do ramo somado em `horasFora`, peça Recepção
  (entra 1 VIP), poder Alta temporada.
- Teste: a fila libera exatamente um ramo novo a cada venda da 8ª à 12ª. Melhorias, nomes do 🎲, itens de encomenda.
  Commit.

### Task 9: Calibração, interface e fechamento 5b
- [ ] Simulador (Academia ≈ Loja de games, cada ramo novo um pouco acima do anterior; Shopping o maior lucro e o mais difícil; agiota pune quem não paga);
  5 cenas novas; personagem do agiota; FAQ; novidades nº 17; cache; navegador; revisão; OK do dono; mensagem única do
  grupo (5a + 5b).
