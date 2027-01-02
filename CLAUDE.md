# Portas Abertas — instruções para o Claude

## Vídeos do TikTok do jogo: SEMPRE com narração

Todo vídeo gerado para o TikTok do jogo sai **com narração em português do Brasil**.

1. **Roteiro com emoção** — `tools/video/roteiros/<video>.json`, uma lista de falas. Cada fala tem:
   `id`, `momento` (em que cena/momento entra), `emocao`, `tela` (texto na tela, pode ter emoji)
   e `fala` (o mesmo texto reescrito em linguagem falada: curta, natural, sem formalidade).
   **A narração conta uma história, não lê a tela.** O texto da tela é curto e chamativo; a fala é
   narrativa: situa, comenta, brinca e conecta uma cena com a próxima (ex.: tela "LOTOU!! ⚡" →
   fala "E a loja simplesmente lota! Gente saindo pela porta!").
   Emoções permitidas: neutro, empolgado, misterioso, urgente, calmo, engraçado, dramático.
   O Claude escolhe a emoção de cada fala conforme a cena. Pontuação e reticências criam pausas.
2. **Voz** — só pelo módulo `tools/video/narracao.py`, função `gerar_voz(texto, emocao) -> arquivo`.
   Motor padrão edge-tts, voz `pt-BR-AntonioNeural` (variáveis no topo do arquivo). Cada emoção vira
   velocidade/tom/volume na tabela `PROSODIA`. Trocar para ElevenLabs ou OpenAI TTS: `NARRACAO_MOTOR`
   = `elevenlabs` (chave em `ELEVENLABS_API_KEY`, voz em `ELEVENLABS_VOZ`) ou `openai` (`OPENAI_API_KEY`).
   O edge-tts precisa do host `speech.platform.bing.com` liberado na rede (ambiente "portas-abertas").
3. **Sincronia** — a voz manda no ritmo: a duração de cada áudio é medida e a legenda/cena fica na tela
   até a fala terminar, com folga de 0,3 s antes da próxima (`gravador.js`, função `fala(id).fim()`).
4. **Montagem** — `tools/video/montar.py`: cada áudio no seu momento, `loudnorm` na narração, MP4
   vertical 1080x1920 a 30 fps, **acelerado 1,25×** no final (imagem e voz juntas, a voz sem ficar fina;
   `VELOCIDADE` no topo do `montar.py` ou `VIDEO_VELOCIDADE=1.0` para desligar). Música de fundo só se o usuário fornecer, a ~15% do volume, e só música
   de direitos livres.
5. **Entrega** — `tools/video/fazer_video.sh <video> [musica.mp3]` gera `videos-saida/<video>/video.mp4`
   com `roteiro.json` ao lado. Ao terminar, informar o caminho do vídeo e listar as falas com a emoção
   de cada uma. Se a voz ou o ffmpeg falharem: avisar o usuário e entregar o vídeo sem áudio (o script
   não trava; o motivo fica em `duracoes.json`).

**Exceção — vídeo sem voz:** só quando o usuário pedir (ex.: para story). Roteiro com `"semVoz": true` e
`segundos` em cada fala; gerar com `tools/video/fazer_video_mudo.sh <video>` (sem áudio, velocidade normal).

Cenas e ações de cada vídeo ficam em `tools/video/videos/<video>.js`; o visual (legendas grandes que
entram pulando, flash, tremida, tela final) fica em `gravador.js`.

## Regras do projeto (combinadas com o usuário)

- Responder sempre em português do Brasil.
- Mudanças no jogo só vão para o `main` com o OK explícito do usuário.
- `CLAUDE.md` e as ferramentas em `tools/video/` também não são o jogo: publicar no `main` sem perguntar e
  avisar depois.
- A fila de ideias (documento "Fila de ideias" + `IDEIAS.md`) é atualizada junto e o `IDEIAS.md` vai para o
  `main` sem perguntar (é só anotação).
- **Notas de atualização:** a cada entrega que muda o jogo, acrescentar a versão nova no TOPO de `notas.js`
  (número: atualização grande sobe o 1º número, entrega menor sobe o 2º; data; ícone; título; resumo; itens com tipo
  `novo`/`equilibrio`/`visual`/`correcao`, escritos para o jogador). A página `notas.html` lê daí; `tests/notas.test.js`
  confere a ordem. Assim o grupo não precisa receber cada atualização.
- Textos para o grupo de WhatsApp: negrito com um asterisco só (`*assim*`), itálico com `_sublinhado_`,
  dentro de um bloco de código.
- Mensagem para o grupo SÓ em atualização grande ou importante (1º número da versão, ramo novo, sistema novo, correção que
  afeta o save). Entregas pequenas ficam só nas notas (`notas.html`); não oferecer texto de WhatsApp para elas.
  De vez em quando, sugerir ideias para manter o grupo ativo (enquete, desafio da semana, print de recorde, spoiler).

## Estado atual (21/12/2026)

Resumo para a próxima conversa começar sabendo onde paramos. Atualize esta seção a cada entrega.

**Já publicado no `main`:**
- Até a Atualização 4: 4a (conquistas em séries 🥉🥈🥇, 6 secretas, títulos, 4 pets especiais) e
  4b (Cafeteria, Loja de games, talentos Equipe e Ofício, Maestria ♾️).
- Interface com abas no rodapé (Loja, Crescer, Equipe, Progresso, Ajustes) e botão rápido com seletor ⭐ melhor / 💲 barato.
- Sons do ambiente (música desligada por padrão), Faísca em pixel art 64×64.
- Alfa encerra no domingo 13/12/2026 (`config.alfa.ate`).
- Presente diário nunca diminui (do 8º dia em diante +10 min de vendas por dia, `bonusDiarioPorDia`; a tela mostra semana 2, 3...).
  Faísca brilha a cada 3–5 min e espera 45 s.
- Atualização 5a: caloteiro com 3 jeitos (minigame até 65%/teto 75%, cobrador 15 min, tirar satisfação), score de
  crédito (`credito`), banco a qualquer hora na aba Loja (`banco`), boleto com juros por hora e protesto em 6 h
  (`boleto`; boleto que nasce com o jogo fechado só conta na volta).
- Minigames sem zoom de pinça no iPhone (gestos bloqueados; o botão do caloteiro conta cada dedo no pointerdown).
- Atualização 5b: agiota (`agiota`: empresta com nome sujo e na crise sem gastar ação; juros 50% + 10%/h; sem pagar
  em 4 h ele visita, leva 1 nível da maior evolução e espanta clientes; a dívida passa por venda e falência) e 5 ramos,
  um por venda: Academia (8), Floricultura (9), Restaurante japonês (10), Pousada (11), Shopping (12, peça Telão de anúncio).
- Cenas: móveis e máquinas ficam no chão, depois do balcão do caixa, com o balão de toque em cima; na parede só janela,
  vitrine, espelho e placas. O agiota usa o desenho dos clientes (terno, óculos escuros, corrente).
- Pendências: o cartão só é redesenhado quando muda de verdade; juros e contagens trocam só o texto de `.sub` (senão a animação
  de entrada repete e o cartão pisca, corrigido em 17/12).
- Bugs pequenos (17/12): caixa enorme diminui a letra até caber (`ajustarCaixa`); bolinha da Crescer só acende com evolução
  que não dava para comprar na última visita à aba (`settings.crescerVisto`); som do iPhone religa do estado "interrupted"
  (ligação) e, se não voltar, o toque seguinte cria um áudio novo. Pet shop cumpre 98% das encomendas (`SESSAO=30` no simulador).
- Conquistas antigas espalhadas pela 1ª semana (17/12): metas maiores, bônus iguais (VIPs 20, clientes 600, frenesi 20,
  problemas 25, faturar R$ 100 mil numa loja, abrir a 4ª loja). Ritmo no simulador: 14,0 lojas em 14 dias (era 14,4).
- Resistências aos poucos (17/12): cada punição chega 3% mais perto dos 50% (`resistenciaCurva: 0.97`; 30% perto da 30ª,
  40% perto da 53ª). Casca grossa pede 40% (~7º dia). Saves antigos guardam a regra antiga como piso (`resistenciaPiso`).
  Ritmo no simulador: 13,7 lojas em 14 dias.
- Minigames (17/12): Lábia +5% por nível (era +8%); fiscal 25% por papel, teto 85% com bônus (`papelada.tetoComBonus`);
  boleto só tira 100% dos juros na parada perfeita, senão no máximo 90% (`minigame.tetoSemPerfeito`); caloteiro segue 75%.
- Concorrente na rua (17/12, `concorrente`): da 2ª loja, aos 30% da meta, abre um rival (nome do dado do ramo) que corta
  20% das vendas e dos clientes, aberto ou fechado; disputa de 10 s na calçada (tocar nos clientes); vencer fecha e paga
  30 min de vendas, perder espera 15 min; sem disputa desiste em 6 h. Estado `s.rival` só da loja atual. Série 🥊 Briga
  de rua (1/5/15). Panfleteiro de colete laranja na cena. Simulador `RIVAL=disputa|ignora` (13,8 / 13,1 lojas).
- Aviso de dívida na venda e toques (17/12): a janela "Meta batida!" lista banco, à vista e agiota pendentes
  (`dividasPendentes`) e sugere quitar antes. `trocar()` e a encomenda usam `remendar()`, que muda só o que mudou
  sem recriar botões (no iPhone, botão recriado sob o dedo cancelava o toque: o "às vezes precisa tocar 2 vezes").
- Ritmo das lojas (17/12, `metas.ritmo`): cada loja demora mais (no simulador 1 dia na 1ª, 2 na 5ª, 3,6 na 10ª, 4 da
  11ª em diante; Shopping por volta do 29º dia). A meta ganha o fator (1 + 0,2 × vendas, até 3)^2,3. Loja aberta antes
  da regra segue com a meta antiga até a venda (`metaRitmo` 0). Substitui a regra antiga de "no máximo 2 dias por loja".
- Porta de vidro (17/12): a rua (`.porta .vista`: céu, nuvens, prédios, calçada, passantes maiores) fica atrás da folha;
  aparece pelo vidro e inteira quando a porta abre. Estilos do minigame da calçada agora só em `#calcada`.
- Contadores de uso (17/12, `s.uso`, só no save): toques por botão (`registrarToque`), evoluções compradas e ordem média
  em que entram na loja (`contarEvolucao`, `ordemLoja`), tempo por aba (`registrarAba`). Enquete 2 em
  `docs/formulario-testadores-2.gs`; relatório dos saves das respostas: `node tools/analisar-saves.js respostas.csv`.
- Notas de atualização (17/12): página `notas.html` (dados em `notas.js`, versões 0.1 a 5.7), em ⚙️ Ajustes e nas
  janelas de novidades; busca, filtro por tipo, selo "NOVO PRA VOCÊ", modo escuro do jogo, funciona sem internet.
- Ícone novo (18/12): lojinha de toldo laranja em `icons/` (180, 192, 512) + `icon-512-maskable.png` com margem para o Android.
- Disputa mais difícil (18/12): clientes 🏃 apressados (`concorrente.disputa.apressado`: 30%, 2,6× mais rápidos, 35% em dupla);
  travessia 2,0 s na 2ª loja até 1,3 s. Medido com robô de reação 550 ms: ~10×3 na 2ª loja, ~11×9 na 8ª.
- Aviso (18/12): no iPhone, remover o jogo da tela inicial apaga o save (o app da tela inicial tem armazenamento próprio).
  NUNCA sugerir remover/readicionar o atalho sem backup. Aviso na nota 5.10, no Backup e no FAQ.
- Pets redesenhados (18/12): SVG no traço do gato (`PET_SVG` em `scene.js`), com comportamentos (cachorro/raposa passeiam,
  sentam e deitam; papagaio voa do poleiro ao balcão; astronauta flutua; coruja no balcão vira a cabeça; tartaruga anda e se
  esconde). Balão dos pets agora é absoluto (antes empurrava o desenho). Faísca segue em pixel art.
- Save na nuvem (18/12, versão 6.0): conta opcional, login por código de 6 números no e-mail (Supabase OTP, e-mail pela
  Brevo SMTP, remetente portasabertasidle@gmail.com). `nuvem.js` (decisão subir/trazer/perguntar + sincronizador com checagem
  de versão `atualizado_em`), `lib/supabase.js` (supabase-js 2.120.1 UMD), cartão em ⚙️ Ajustes, tela "Dois saves diferentes",
  reserva em `localStorage['portas-abertas-nuvem-reserva']`, `privacidade.html`, convite único (`settings.conviteNuvem`).
  Projeto Supabase `vqsmyijixehufqkppohr` (São Paulo); só URL + chave anon em `config.js`. SQL em `docs/nuvem/supabase.sql`
  (RLS por `auth.uid()`, gatilho de datas, `apagar_minha_conta()`), guia do dono em `docs/nuvem/passo-a-passo.md`.
  Testado de ponta a ponta com o projeto real. NUNCA pôr service_role nem senha do banco no repositório ou na sessão.
- Barra de abas no iPhone (18/12, 6.1): com a página mais curta que a tela, o iPhone (app da tela inicial) subia a barra
  fixa e deixava uma sobra embaixo; `main` tem `min-height: 100lvh`. Não confirmado no aparelho ainda (sem WebKit aqui).
- 🍺 Bar (18/12, 6.2): 13º ramo (13ª venda), `picoPorHora` + `porDiaDaSemana` (sex/sáb ×1,3; dom/seg ×0,8; só mexe nos
  clientes, não na venda do tempo fora), peça Chopeira (2 itens) + Happy hour, evento `jogoTv` só das 16h às 23h (campo `horas`
  vale para qualquer evento), problema só do Bar `fiado` "📒 Conta pendurada" (`ramo: 'bar'` no tipo; `pickType(s)` filtra),
  minigame `minigames.caderninho` (achar o nome; fregueses com gênero, "o Galego"/"a Dona Cida"), resistência Freguês honesto
  (só aparece na lista no Bar ou se já punido), série `fiados`. Cena de boteco (`.ramo-bar`, `.peca-chopeira`), TV sorteia
  programas (`PROGRAMAS_TV`). O "Pendurar na conta" no caloteiro foi feito e retirado a pedido do dono.
- Bolinha da Progresso (18/12, 6.3): quadro "🔴 Novidade aqui" no topo da aba (`#avisoProgresso`, `desenharAvisoProgresso`) diz o
  motivo (estrelas para gastar, missão do dia/semana pronta, conquista clássica nova) com atalho; a conquista nova ganha selo NOVA.
  Só esses 4 motivos acendem a bolinha (séries, secretas, score e resistências não).
- Loja lotada (19/12, 6.4): a cena cabe 6 clientes (8 no frenesi); quem chega com ela cheia entra junto com o próximo
  (`grupoEspera` na cena, até 12 por boneco, selo ×N) e paga a compra de cada um; `receivePurchase` conta `cliente.grupo` nas
  estatísticas e na encomenda. Medido: Bar com equipe 61/61 clientes por minuto (antes 35). Sem estoquista a prateleira esvazia.
- Reduzir animações (19/12, 6.5): com `prefers-reduced-motion` (comum no Windows) as animações da cena usavam .01s e os loops
  repetiam 100×/s ("super acelerado" no PC). Agora `animation-iteration-count: 1` junto: tocam uma vez e param.
- Etiquetas de ramo + dono que não cobrava (19/12, 6.6): na escolha do próximo negócio, cada ramo mostra "Vendeu N vezes",
  "Aberta agora" ou "Nunca abriu" (`historicoRamos`, de `s.rede`; ideia do jogador Ioxi). Bug: se o dono estava cobrando
  (ocupado) na hora da venda, `reposicionar()` não o movia e ele ficava parado no lugar de "ajudante" (sem Caixa, ninguém
  cobrava). Agora quem cobra e está parado fora do lugar volta sozinho para o balcão.
- Caixa no PC (19/12, 6.7): o `.caixa` ocupava a largura toda e o pulo `scale(1.08)` com origem no centro saía da tela
  (rolagem de lado no PC). Agora `width: fit-content`, origem à esquerda e `overflow-x: clip` no `.topo`.
- Vídeo "nuvem" (19/12): tutorial narrado de salvar na nuvem; `gravador.js` aceita `script` por segmento (nuvem falsa) e `digitar()`.
- Níveis ⭐ + Boosts (20/12, 6.8): depois do máximo a evolução continua (⭐1, ⭐2...; `melhoriasEstrela`: metade do efeito,
  custo 2,2× o anterior, até +200; `nivelEfeito`/`estrelas`); prateleira, VIP, problemas raros, horas fora e recarga do frenesi
  têm teto. Boosts (`C.boosts`, fim da aba Crescer): 📣 Panfletagem (+50% clientes e vendas, 10 min), 💎 Noite VIP (VIP ×2, 5 min),
  🌙 Turno da noite (+3 h fora na próxima saída), 🛡️ Seguro (sem problema novo 30 min). Preço = minutos de vendas × 1,5^compras
  na loja (`boostPrecoSobe`, zera na venda); Panfletagem e VIP acabam ao sair do jogo. Simulador `BOOST=1` (ou lista) e
  `SEM_ESTRELA=1`: ritmo igual (14,0 lojas em 40 dias), faturamento +35% com boosts.
- 🧑‍💼 Gerente (20/12, 6.9, ideia do jogador Dã): funcionário `funcionarios.gerente` (`libera: 1`, `foraDaCena`) que só age com o
  jogo fechado (`gerenteAge` no laço de `advance`): cada pendência espera 30 min (boleto: antes do prazo do protesto), negocia
  com 50% de desconto (chance `gerenteChance`: 20% + 5% por treino, até 50%) ou paga cheio; só paga se sobrar caixa; ignora
  cobrador. Treino `gerenteTreino` 0–6 (preço 30–960 min de vendas) vale só na loja atual (dono, 20/12: "cada loja é uma loja"). Fora do jogo o limite de 3 problemas conta
  os que ele resolveu. Revisado por agente; simulador `GERENTE=1`: 14,0 lojas, protestos 0,4 → 0,1, faturamento +33%.
- 🎨 Personalização (20/12, 6.10): dono (pele, cabelo, corte, camisa, chapéu, óculos, roupa, acessório) e loja (letreiro, tapete,
  planta, quadro, balcão) em ⚙️ Ajustes → 🎨 Personalizar; 12 especiais das conquistas com bônus enquanto em uso (`C.visual`,
  `visualAtual`, `Cena.svgDono`). Junto: treino do gerente passou a zerar na venda.
- 🤝 Jogar com amigos (21/12, 7.0): @nome único (`^[a-z0-9_]{3,15}$`, palavrões barrados no servidor, 1ª troca livre e depois
  1 a cada 30 dias), pedidos, visita (dono + prévia da loja da vitrine, sempre passada por `Amigos.visualSeguro`), ranking e
  presente 1/dia por amigo (`C.amigos`: 10 min de vendas, até 5 por dia em `s.daily.presentesAmigos`, não conta na meta).
  `amigos.js` (lógica), `nuvem.js` `rpc`, seção `#secAmigos` no topo da Progresso, @nome no cartão da nuvem. Banco em
  `docs/nuvem/amigos.sql` (já aplicado; tabelas sem acesso direto, só funções security definer). Teste do banco no projeto
  real: `bash tools/testar-amigos-sql.sh` (aplicar: `bash tools/testar-amigos-sql.sh docs/nuvem/amigos.sql`). Presente só é
  resgatado depois de comparar com a nuvem. Revisado por agente; pequenos deixados no `IDEIAS.md` (seção 4).
- Botão rápido (21/12, 7.1): perdia cliques no PC porque o conteúdo era recriado com `innerHTML` sob o mouse; agora usa `trocar()`
  e compra a evolução mostrada no aperto (`rapidoAperto`); trava de toque duplo 150 ms (era 400). Botão NUNCA com `innerHTML` em redesenho.
- Agiota "dinheiro grande e rápido" (23/12, 7.2): 480 min de vendas, juros 30% + 5%/h, 1ª visita em 6 h leva 1 nível e as seguintes
  (a cada 4 h) levam 2 (`agiota.niveisVisita`, `agiotaLeva`). Substitui os números da 5b. Simulador: `AGIOTA=arranque|banco`, `AG_LIM/AG_J0/AG_JH/AG_VIS/AG_NIV/AG_REP`.
- Missões da semana maiores (23/12, 7.3): metas ~3× (medidas nos saves da nuvem), 300 min de vendas cada, 2 ⭐ ao fechar; `vender` usa
  `metaPorVitorias`; o prêmio acompanha a loja (`weeklyReward`, `m.minutos`). Semana já sorteada fica como estava. Simulador: `SEMANA=1` mostra o dia em que fecha.
- Resumo × nuvem (23/12, 7.3.1): a pergunta "Dois saves diferentes" guarda o "Bem-vindo de volta" (`resumoGuardado`) e ele volta após a escolha;
  `limparJanela()` fecha sem `verificarEstado`. `verificar()` não pergunta se a última gravação da nuvem foi deste mesmo `aparelho` (resposta perdida).
- Volta rápida (24/12, 7.4): depois de 30 min fora (`eventos.voltaRapidaMin`), 1º pedido do Faísca em 30–60 s (`faisca.voltaSeg`) e 1º evento
  em 1–2 min (`eventos.voltaMin`); saídas curtas seguem com o intervalo normal, para não compensar abrir e fechar.
- Botão ⭐ melhor (24/12, 7.4.1): Megafone e melhoria da peça (ganho zero no lucro) são sugeridos quando custam até `rapidoApoio` (10%) da próxima
  evolução; antes, com os ⭐ sem fim, nunca apareciam.
- Natal (24/12, 7.5): enfeites só visuais em todas as cenas, de `temaNatal.de` até `temaNatal.ate` (28/12 00:00, hora do aparelho). `E.temaNatal(data)` decide,
  `Cena.relogio()` liga a classe `.cena.natal` e o CSS esconde tudo fora dela. No próximo ano basta trocar as datas em config.js.
- Natal com bônus (25/12, 7.5.1): `temaNatal.clientesEVendas` 1,25 só em `salesPerMin`/`clientsPerMin` (não em `baseSalesPerMin`, então preços e renda das filiais não mudam);
  o tempo fora corta o trecho na virada. Conquista exclusiva `secretas.natal2026` (`exclusiva: true`: só aparece para quem ganhou). Outro ano = criar outra conquista e trocar
  as datas e `temaNatal.conquista`; nunca apagar `natal2026`.
- Camadas no iPhone (25/12, 7.5.2): vídeo do dono mostrou parede, prateleira, porta e botão sumindo e piscando depois de muito tempo (memória de vídeo do Safari).
  Causas achadas: efeitos invisíveis animando (chuva, nuvem, flash, portão) e `transform` animado em quem passa na rua, que separava em camadas tudo o que vinha depois.
  Regra nova: efeito desligado = `visibility: hidden` + `animation: none`; dentro de `.janela`/`.porta`, não animar transform/opacity. NÃO confirmado no aparelho ainda.
  Dá para ver as camadas com WebKitGTK (apt `gir1.2-webkit2-4.1` + xvfb, `/usr/bin/python3.12`, `set_draw_compositing_indicators`).
- Equipe com nível e cansaço (25/12, 7.6, branch `equipe-nivel`, item 4 da fila): `C.equipe` + `s.equipe[k] = { xp (min), energia, cafeEm }`; `staffRende` multiplica o bônus,
  `staffRepoe` a velocidade do Estoquista, `trabalhou` soma xp e cansa, `darCafe`. Gerente e dono fora. Simulador: `SEM_CAFE=1` nunca dá café. Spec: 2026-12-25-equipe-nivel-cansaco.
  `tests/sintaxe.test.js` confere a sintaxe de todos os .js (os testes não carregam ui.js nem scene.js).
- Contagem anônima (27/12, 7.7, branch `contagem-anonima`): `contagem.js` + `docs/nuvem/contagem.sql` (tabela só com totais + função `contar`), consulta do dono em `docs/nuvem/ver-contagem.sql`,
  teste em `tools/testar-contagem.sql`. Links: `?de=tiktok|instagram|grupo|amigo`. Em localhost e robô não conta (teste: `window.__contagemTeste`). Mudou o que envia = mudar a política ANTES.
  SQL colado pelo dono e conferido em 27/12. O token do Supabase de 27/12 é só de leitura (não cria tabela nem edita save): SQL novo quem cola é o dono.
- Vídeo "criei-um-jogo" (27/12, para atrair gente nova): o dono NÃO quer aparecer nem usar a própria voz; só cenas do jogo + narração gerada. `narracao.py` agora
  tenta de novo quando o serviço de voz cai e apara o silêncio das falas. `gravador.js` precisa da pasta com caminho completo. Faltam os roteiros 1 (caloteiro) e 2 (lojinha ao shopping).
- Piscar no iPhone, 2ª tentativa (27/12, 7.7.1, branch `pisca-iphone`): o vídeo novo mostrou a imagem alternando um quadro sim, um não. Causa provável: repintura sem parar da camada do fundo e
  da página (nuvens/passantes por `left`, posto na 7.5.2; bonecos sem camada; SVG animado por dentro; `transition: width` nas barras do Frenesi/peça/meta; `box-shadow` pulsando).
  Medido no Chromium com os botões recarregando: página 60 → 4 pinturas/s, ladrilhos 405 → 69/s. Regra e teste: `tests/animacoes.test.js`. NÃO confirmado no aparelho.
- Segurança (31/12, 7.7.2, bloco 1 da revisão geral em `docs/revisoes/2026-12-31-revisao-geral.md`): janela nova ignora toques por
  450 ms (`TOQUE_DUPLO_MS`); save que não abre vai para `portas-abertas-save-estragado` e `nuvem.esquecerLocal()` impede o jogo
  novo de subir por cima do save bom; "Pagar" mostra o valor e pergunta antes da crise; `segurarEntrega`; hora do aparelho atrasada
  mostra aviso e espera no máximo `relogio.esperaMaxHoras` (ou o máximo do tempo fora), para mexer na hora não virar dinheiro;
  `resumoGuardado` espera qualquer janela fechar. Testes em `tests/seguranca.test.js`. Faltam: bloco 2 (primeiros minutos) e 3 (visual).
- Primeiros minutos (02/01, 7.8, bloco 2): desenho em `docs/superpowers/specs/2027-01-02-primeiros-minutos-design.md`.
  `C.primeirosPassos` + `s.primeiros` (índice; null = acabou ou save antigo), `C.novato` (1º problema e 1ª encomenda), `novatoEspera`
  (presente e vitrine esperam), `esperarComecar` nos minigames com tempo. Só jogo novo na 1ª loja. Testes em `tests/primeiros.test.js`.
- Números atuais: cache `portas-abertas-v81` (`sw.js`), `NOVIDADES = 34` (`ui.js`), versão `7.8.1` (`notas.js`), 516 testes.
- Simulador: `AGIOTA=paga|calote` (5b), `COBRANCA`/`BANCO` (5a), `CONQ=1` (dia médio de cada conquista antiga),
  `SEM_CONQ=1` (sem os bônus delas) e `RESIST=1` (dia em que cada resistência chega a 10/30/50%).

**Próximo:**
- Revisão geral: os 3 blocos prontos (7.7.2, 7.8 e 7.8.1). Texto verde/vermelho usa `--verde-txt`/`--vermelho-txt` (nunca `--verde2` em `color`), senão some no modo escuro.
- Próxima atualização na ordem: 5 clientes fixos com nome e álbum.
- Play Store (Android): explicado ao dono em 18/12 (TWA pelo PWABuilder, conta US$ 25, assetlinks.json na raiz do domínio,
  teste fechado com 12 testadores por 14 dias). Falta o dono dizer o endereço do jogo / se compra domínio próprio.
  Pequenos deixados: no Bar o tapete vermelho e a samambaia não aparecem; letreiro com 4 cores; balcão sem "nenhum"; boné sempre laranja.
- Token do Supabase (19/12): o dono DECIDIU MANTER o token de acesso e o segredo "api.supabase.com" no ambiente
  "portas-abertas" para o Claude mexer no Supabase direto (consultas, saves). Não lembrar mais de apagar. Cuidado: o token
  dá poder total no projeto; nunca gravar no repositório, nunca apagar dados sem o dono pedir.
- Faísca devolvido (19/12): o save na nuvem do dono foi editado direto (`alfa: true`, pet `faisca`); o save anterior ficou
  na coluna `reserva`. Colar um backup longo no celular falhou ("não é um backup"): ideia de importação tolerante a texto
  extra, ainda não feita.
- Equilíbrio pelos saves da nuvem: consulta de exportação comentada no fim de `docs/nuvem/supabase.sql` (sem e-mail);
  o usuário roda no SQL Editor, baixa o CSV e manda; depois `node tools/analisar-saves.js`.
- Pequenos deixados da revisão da nuvem: aviso "a escolha vale quando a conexão voltar" é impreciso (na volta pergunta de
  novo); a marca de mudança ignora toques na cena e renda offline; reserva gravada na nuvem não tem botão de recuperar.
- Enquete 2: deixar os contadores acumularem 3–5 dias, o usuário cria o Forms e manda; depois rodar o relatório no CSV.
- Mensagem única para o grupo cobrindo 5a + 5b (escrita em 15/12; conferir se o usuário já mandou).
- Rebalanceamento geral concluído em 17/12 (bugs pequenos, conquistas antigas, resistências, minigames e Lábia).
- Ordem da fila (dono, 18/12): Bar ✅ → decoração + personalização do dono ✅ → jogar com amigos ✅ → funcionários com nível
  e cansaço → clientes fixos com nome + álbum → equilíbrio pelos saves da nuvem.
- Ideia para o Portas Abertas 2: cena em 3D (prévia em `docs/ideias/3d/`).

**Onde olhar:**
- Fila de ideias: `IDEIAS.md` + documento "Fila de ideias" (https://claude.ai/artifact/6rabDyTUpyTuutBRzw3ADU), sempre iguais.
- Desenhos e planos: `docs/superpowers/specs/` e `docs/superpowers/plans/`.
- Simulador de equilíbrio: `node tools/simular.js DIAS SEMENTES` (variáveis: `PECA=ativo`, `SEMANA=1`, `SERIES=1`, `RAMO=x`).
- Teste no navegador: `python3 -m http.server 8766` na pasta do repositório + Playwright (já instalado).
- A cada entrega que muda o jogo: subir a versão do cache em `sw.js`, o contador `NOVIDADES` em `ui.js` e acrescentar a versão em `notas.js`.
- Se o git acusar commits "não enviados" que já estão no GitHub, confira `git config remote.origin.fetch`
  (deve ser `+refs/heads/*:refs/remotes/origin/*`).
- Para gastar menos: comece uma conversa nova a cada atualização; esta seção e o `IDEIAS.md` trazem o contexto.
