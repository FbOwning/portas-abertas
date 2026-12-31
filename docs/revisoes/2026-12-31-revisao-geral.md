# Revisão completa do Portas Abertas 7.7.1

Feita na cópia `revisao/jogo`, só com Chromium (393x852 com toque, 320x568 com toque, PC 1280x800). Nada foi corrigido. Prints em `revisao/prints/`.
CONFIRMADO = reproduzido no navegador ou provado no código com valor concreto.

Total: 2 ALTA, 9 MÉDIA, 15 BAIXA e 3 SUSPEITAS.

## 1. Defeitos

### ALTA

**A1. Toque duplo num ramo vende a loja sem confirmar** (CONFIRMADO)
- Reproduzir: loja com a meta batida, tela "Meta batida!" em 393x852; dois toques com 130 ms de intervalo na Oficina, na altura y = 730-770.
- Acontece: o 1º toque abre "Vender a loja?" e o botão "Vender" nasce sob o dedo (y 718 a 770); o 2º toque confirma. No teste: 3 para 4 lojas vendidas, ramo oficina, caixa de R$ 80 mil para R$ 1.000, sem ler a pergunta. Não tem volta.
- Deveria: a confirmação exigir um toque separado.
- Onde: ui.js:2293-2303. Prints: meta.png, vender-conf.png, toque-duplo-venda.png.
- Correção: ignorar cliques em `vender-ok` nos primeiros ~500 ms após abrir, ou pôr "Cancelar" no lugar de "Vender".

**A2. Save que não abre é apagado por cima, sem aviso** (CONFIRMADO o efeito; não sei com que frequência um save estraga na vida real)
- Reproduzir: gravar em localStorage um save cortado (os últimos 40 caracteres a menos) e abrir.
- Acontece: vira jogo novo com R$ 1.000 e tutorial, e o texto original (loja com 5 vendas e R$ 9 milhões) é sobrescrito logo em seguida. Nenhuma cópia fica, nenhum aviso aparece.
- Deveria: guardar o texto original em outra chave e avisar, oferecendo nuvem/backup.
- Onde: ui.js:125-131, e o salvar() de iniciarSessao.
- Correção: no `catch`, copiar o texto para `portas-abertas-save-estragado` e mostrar um aviso.

### MÉDIA

**M1. Dúvidas ilegíveis no modo escuro** (CONFIRMADO)
- Ajustes > Modo escuro > Dúvidas: as perguntas ficam creme sobre cartão branco, contraste 1,23 (o mínimo usual é 4,5).
- Onde: style.css:749-751 (fundo fixo #fff, sem regra `body.escuro`). Print: j-cel-escuro-faq.png.
- Correção: usar `var(--cartao)` e `var(--linha)`.

**M2. Avisos e botões dourados quase ilegíveis no modo escuro** (CONFIRMADO)
- Contraste 1,77 em `.aviso.ouro` e `.btn.ouro` (À vista do banco, Abrir talentos, Treinar gerente): a cor é `--tinta`, que no escuro vira creme. Também: % da meta, % das resistências e bônus das conquistas 1,90 (verde escuro no fundo escuro); títulos das colunas de talentos 2,23; links "Saiba mais" 1,88 e "política de privacidade" nas novidades 1,60 (azul padrão).
- Onde: style.css `.aviso.ouro`, `.btn.ouro`, `.meta-topo b`, `.resist .pct`, `.conq .bonus`. Prints: v-cel-escuro-loja.png, v-cel-escuro-progresso.png, j-cel-escuro-talentos.png.
- Correção: texto escuro fixo sobre dourado e `body.escuro` trocando o verde2 de texto por menta.

**M3. Toque duplo em "Pagar" paga dois problemas diferentes** (CONFIRMADO)
- Com 3 pendências, dois toques a 130 ms no mesmo lugar pagam a 1ª e a 2ª: o cartão some e o seguinte sobe para baixo do dedo (3 para 1 pendência, os dois pelo valor cheio).
- Onde: ui.js, case 'pagar'. Correção: ignorar `pagar` por ~400 ms depois de um pagamento.

**M4. "Apagar tudo" não recomeça o jogo direito** (CONFIRMADO)
- Ajustes > Apagar tudo: fica tutorialDone = false, mas tutorial, nome da loja e presente não aparecem (9 s de espera, nada). Só ao recarregar a página o tutorial abre.
- Onde: ui.js:2344-2351 (não chama iniciarSessao nem vai para a aba Loja). Correção: `irAba('loja')` e `iniciarSessao()` no fim do case.

**M5. "Entrega chegou" tocada no fim paga R$ 0** (CONFIRMADO)
- O evento dura 60 s e o minigame 10 s. Entrando com 6 s restantes: "23 caixas arrumadas: +R$ 0". Vale para quem toca nos últimos 10 s.
- Onde: engine.js:1583-1586 (o evento já expirou). Print: entrega-zero.png.
- Correção: consumir o evento e guardar o direito ao prêmio ao abrir o minigame.

**M6. Relógio do aparelho que volta congela o jogo sem explicar** (CONFIRMADO)
- Save com lastTick 3 h no futuro: em 6 s o caixa ficou em R$ 5.000,00 exatos (o controle subiu), com o topo mostrando "Vendas R$ 12,00/min". Vendas por minuto, problemas e recargas param até o relógio alcançar. Mudar só o fuso não causa isso (a hora interna é UTC); mudar a hora na mão, sim.
- Onde: engine.js:1305-1306. Correção: se dt < 0, ajustar lastTick para agora (sem pagar nada) e seguir.

**M7. "Vender equipamento" paga bem menos que a metade nos níveis ⭐** (CONFIRMADO)
- Estoque nível 13 (⭐3): o último nível custou R$ 922.771; a crise devolve R$ 274.354, ou 30%. O texto diz "metade do que pagou nele".
- Onde: engine.js:1601-1604 (`custoPago` ignora o multiplicador ⭐ 2,2 de engine.js:1484). Correção: reaproveitar a conta de `upgradeCost` com nível − 1.

**M8. Quem volta com uma janela aberta não fica sabendo o que aconteceu** (CONFIRMADO)
- Deixar Dúvidas aberta, ausentar-se 3 h, voltar: o dinheiro entra (5.000 para 5.767), mas "Bem-vindo de volta" não aparece nem depois de fechar, e os avisos de problemas, agiota e protesto são omitidos quando é tempo fora.
- Onde: ui.js:2783 (`!janelaAtual`). Correção: guardar o resumo e mostrá-lo ao fechar a janela (já existe `resumoGuardado` para a nuvem).

**M9. Pagar com caixa baixo joga direto na crise, sem aviso** (CONFIRMADO)
- Caixa R$ 200, boleto R$ 240 + R$ 96, "Pagar": crise na hora (−R$ 135,93). O botão não mostra valor nem alerta. É comum no começo: um novato que comprou as sugestões do botão verde ficou com R$ 219 aos 15 s e recebeu o 1º problema aos 118 s, com R$ 277 em caixa.
- Onde: ui.js case 'pagar' e botão em desenhar(). Print: pagar-antes.png. Correção: botão "Pagar R$ 336" e, se faltar caixa, uma pergunta "isso deixa a loja em crise".

### BAIXA

- **B1. Caixas do estoque somem cedo demais** (CONFIRMADO): ao pegar uma caixa, o temporizador de 950 ms dela continua e apaga a próxima que nascer na mesma vaga. Medi caixas não tocadas durando 110 ms. ui.js:1827 e 1837-1844. Correção: guardar o temporizador na vaga e cancelá-lo ao pegar.
- **B2. Bandeirinhas do feriado de cabeça para baixo** (CONFIRMADO): viram uma faixa laranja contínua com dentes para cima, cobrindo as luminárias, o topo da prateleira e quase todo o relógio. style.css:310-313 e 637. Prints: z-feriado.png, ev-pets.png. Correção: girar o conic-gradient em 180 graus.
- **B3. Coruja e aquário tapam o rosto do dono** quando há Caixa contratado (CONFIRMADO). scene.js:531. Print: z.png. Correção: afastar o pet do balcão com 2 pessoas.
- **B4. Depois do tutorial a tela fica rolada e esconde o letreiro** que a pessoa acabou de nomear (CONFIRMADO). Prints: novo8.png, novo-fim.png. Correção: `scrollTo(0,0)` ao terminar o tutorial.
- **B5. Personalizar e Pet voltam ao topo a cada escolha** (CONFIRMADO): rolagem 300 para 0. ui.js:538. O código do Título é igual, mas não o testei. Correção: preservar o scrollTop, como em Talentos.
- **B6. Texto errado na cena ao evoluir** (CONFIRMADO): Contador, Loja online, Megafone e a melhoria da peça mostram "Atendimento melhor!". scene.js:1352-1355. Correção: usar o nome da evolução.
- **B7. Meta mostra 100% antes de bater** (CONFIRMADO): com 99,6% aparece "100%" e "Faturado R$ 24.900" de R$ 25.000, sem botão de vender. ui.js:1184. Correção: arredondar para baixo.
- **B8. Atalho "Missão do dia pronta" deixa as duas abas de missões sem marca** (CONFIRMADO): manda `dia`, mas a aba se chama `hoje`. ui.js:2387 e 1045. Print: atalho-missao.png.
- **B9. "Menos animação" não para o pulso do botão de poder** (CONFIRMADO): `chama` segue sem fim, também com a preferência de movimento reduzido do sistema. As pernas dos clientes também seguem animadas com "Menos animação". style.css:260 e 1000-1003.
- **B10. Botão "Dúvidas" cortado em 320 px com letra maior** (CONFIRMADO): passa 35 px da tela. Print: lm-mini-ajustes.png. Correção: `white-space: normal` em `.btn.grande`.
- **B11. Turno da noite gasto por uma saída de 70 segundos** (CONFIRMADO): engine.js:1334. O texto diz "na próxima vez que você fechar o jogo", então é literal, mas a pessoa perde o boost ao trocar de app. A mesma regra abre "Bem-vindo de volta! 1 min". Correção: só gastar se o tempo fora passar do limite normal.
- **B12. Importar um backup com a meta batida não mostra a janela "Meta batida!"** (CONFIRMADO): o jogo marca `goalNotified` e fecha a janela na hora. O botão de vender continua na aba Loja. ui.js:1971-1973.
- **B13. Fiscal 3 de 3 não conta como acerto perfeito** (CONFIRMADO): o jogo mostra o acerto total, mas `stats.perfects` fica em 0 e a conquista Negociador nato ("Acerto perfeito no minigame") não vem. Só o boleto conta. engine.js:1553. Correção: contar, ou escrever "no boleto".
- **B14. Campo perde o foco quando Ajustes é redesenhado pela nuvem** (CONFIRMADO): 60 s após pedir o código, ou ao salvar sozinho a cada 2 min; o texto fica, o cursor não. ui.js:169 (`redesenharNuvem`). Suposição: no iPhone o teclado fecharia. Correção: não redesenhar com um campo focado.
- **B15. Acabamento de texto e listas** (CONFIRMADO): "Vendedora contratado(a)!", "3 ação(ões)", "0 conquista(s)"; "Conta pendurada" e "Cliente que não paga" com botão "Pagar"; a lista completa de Novidades não traz Amigos 7.0, Gerente 6.9 nem Evoluções ⭐ 6.8 (ui.js:893); 🧑‍💼 serve para Caixa, Gerente e Cobrador; 🐱 para Gato e Gato astronauta; a linha da árvore de talentos passa por cima do texto das cartas trancadas; botão verde (35 px de altura), "melhor" (58x35), abas de missões (36 px) e cores de Personalizar (32 px) abaixo de 40 px; avisos empilhados cobrem o título de "Crise!" e "Meta batida!".

### SUSPEITAS
- **S1. VIP escondido no grupo "x3"** (loja lotada): scene.js:1190 soma só valor e itens dos clientes extras; se um deles for VIP ou dourado, não há coroa e ele não conta em VIPs nem vale 3 na encomenda. Lido no código, não flagrado ao vivo.
- **S2. `nextProblemAt` nulo no save**: deixou o caixa em −R$ 179 milhões. Só forcei à mão; não achei caminho no jogo que grave isso. Bastaria validar ao carregar.
- **S3. Armazenamento cheio**: `salvar()` engole o erro (ui.js:149) e o jogador não saberia que parou de salvar. Não simulei.

## 2. Sessão longa (pista da tela piscando)

Dois navegadores ao mesmo tempo, 25 min cada (medidas a cada 1 min, até o minuto 24, com coleta de lixo antes): 9ª loja, ramo games, pet Faísca, equipe completa, efeitos sonoros ligados; um deles também com a música. Frenesi usado 7 vezes, poder da peça, café e problemas pagos quando prontos. Logs: `longa.log` e `longa-mus.log`.

**Nada cresceu sem voltar.** Valores do navegador sem música (o outro foi equivalente):

| medida | min 1 | min 10 | min 20 | min 24 | faixa do min 1 ao 24 |
|---|---|---|---|---|---|
| nós dentro da cena | 439 | 446 | 447 | 407 | 398 a 520 |
| nós na página | 1147 | 1170 | 1173 | 1133 | 1120 a 1247 |
| nós na memória | 2330 | 2460 | 2484 | 2392 | 2295 a 2707 |
| ouvintes | 28 | 28 | 28 | 28 | sempre 28 |
| memória JS (MB) | 3,01 | 3,37 | 3,41 | 3,39 | 3,01 a 3,59 |
| camadas de desenho | 63 | 107 | 45 | 51 | 37 a 107 |
| animações ativas | 20 | 21 | 21 | 17 | 13 a 75 |
| intervalos / esperas | 7 / 7 | 7 / 3 | 7 / 4 | 7 / 5 | 7 / 2 a 46 |
| nós de áudio vivos | 6 | 6 | 6 | 6 | 6 a 24 |

- Bonecos 5 a 7, balões 6 a 8, passantes 0 a 2, moedas 0 a 7, avisos 0 a 2, confetes 0 ou 26: sempre voltam. Dos 13.175 nós de áudio criados com música, restavam 12 vivos.
- Memória JS sobe de 3,0 para ~3,4 MB nos primeiros minutos e estabiliza. Um terceiro teste, por retrato da memória, não achou nenhum nó solto (0) em ~6 min.
- Quadros: 60 a 61 por segundo do começo ao fim; pior intervalo 17 ms, com um de 33 ms no minuto 23. Trabalho do processador estável, ~9 s por minuto.
- O que varia é o número de camadas: em outro teste, 32 a 48 com a loja calma, até 89 no Frenesi e 77 na festa de confetes. É pico passageiro, não acúmulo.

Conclusão: no Chromium não há vazamento que explique piscar depois de 20 min. Isso **não prova** que o iPhone está bem: ele limita camadas e memória de vídeo de outro jeito, e aquecimento não aparece aqui. Só dá para confirmar jogando mais de 20 min na 7.7.1 nele. Se voltar, o primeiro teste útil é "Menos animação" ligada, que tira a maior parte das animações sem fim.


## 3. Primeiros 5 minutos de quem nunca jogou
- Antes de jogar livremente: **10 telas**, sendo 7 passos do tutorial, nome da loja, presente do dia e explicação da Vitrine, mais 2 avisos. O "Pular" corta os passos do tutorial, não as 3 janelas.
- Numa partida de 5,5 min seguindo o botão verde: 4 evoluções em 4 s, caixa em R$ 219, e depois **nenhuma compra até o fim** (R$ 581 aos 315 s). Neste teste o problema não foi resolvido, o que segura as vendas em 10%.
- Aos 118 s chegaram juntos o primeiro problema e a primeira encomenda; a encomenda sumiu 45 s depois.
- Uma partida só: o sorteio muda os eventos.

## 4. Sugestões (jogador novo)
1. Mostrar o valor no botão "Pagar" e avisar quando ele leva à crise.
2. Cortar o tutorial para 3 passos (caixa, botão verde, meta) e explicar o resto quando aparecer.
3. Adiar o presente do dia e a explicação da Vitrine para depois do 1º minuto.
4. Dar uma compra ou meta curta entre 15 s e 5 min, hoje um vazio.
5. Não soltar a 1ª encomenda junto com o 1º problema.
6. Fazer o 1º problema caber no caixa de quem acabou de evoluir.
7. Botão "Começar!" no fiscal, no caderninho e no estoque, como já há na disputa: hoje os dois primeiros começam 0,9 s após abrir, sem tempo de ler.
8. Trocar "Pagar" por "Aceitar a perda" no calote e no fiado.
9. Mostrar no máximo 2 avisos por vez, embaixo do título das janelas.
10. No PC, fechar as janelas com Esc (hoje só fecha clicando fora ou no botão).

## 5. Testado e bom
- `npm test`: 496 de 496. Todo `data-acao` gerado tem tratamento e vice-versa.
- Valor mostrado igual ao cobrado: 7 evoluções, 4 boosts, 4 contratações, treino, banco parcelado, agiota, presente e missão.
- Crise (empréstimo, liquidação, cortar custos) e falência com recomeço; encomenda aceita; fiscal 3/3; desistir do boleto; recarregar no meio do fiscal mantém a pendência.
- 18 ramos às 14h e às 22h, 10 eventos, 10 pets: sem erro no console e sem NaN. Notas e privacidade abrem no escuro sem estourar a largura.
- Modo escuro, letra maior e 320 px: sem rolagem lateral, fora o B10. Nenhum conteúdo preso atrás da barra de abas.
- Disputa do concorrente funciona com movimento reduzido (suspeita derrubada).
- Troca de dia com o jogo aberto: a janela do presente aparece à meia-noite, com a sequência certa.
- 17 saves com campos estragados abriram sem travar; importar lixo é recusado sem perder o jogo. Um problema de tipo desconhecido gerou 1 erro no console.
- Nuvem e amigos com dados falsos: entrar com código, código errado, salvar, visitar, presentear, pedido, ranking, nome e título com HTML (não executa).

## 6. Não testado
- iPhone/Safari, app instalado, aparelho real, som de ouvido (só contei nós de áudio) e Supabase real.
- Ao vivo: calote por toques, cobrador, satisfação, caderninho até o fim, visita do agiota, protesto, à vista vencido, fim da disputa, gerente com o jogo fechado, conflito entre dois saves, uso sem internet, enfeites de Natal (24 a 27/12; testei 20/12, fora da data) e compartilhar arquivo. Essas regras têm testes automáticos do jogo ou só foram lidas.

## 7. Plano proposto ao dono (31/12) — aguardando o ok
Reproduzidos de novo, à parte do revisor: A1, A2, M3, M7, M9, M1 e B2 (nos prints), M6 (no motor).
- Bloco 1, segurança (7.7.2): A1, A2, M3, M4, M5, M6, M7, M8, M9, S2, S3.
- Bloco 2, primeiros minutos (7.8): tutorial de 3 passos, presente e Vitrine mais tarde, 1ª encomenda separada do 1º problema,
  meta curta entre 15 s e 5 min, "Começar!" nos minigames. Mexe no ritmo: medir no simulador.
- Bloco 3, visual (7.8.1): M1, M2, B1 a B15.
