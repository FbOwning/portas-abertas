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

Cenas e ações de cada vídeo ficam em `tools/video/videos/<video>.js`; o visual (legendas grandes que
entram pulando, flash, tremida, tela final) fica em `gravador.js`.

## Regras do projeto (combinadas com o usuário)

- Responder sempre em português do Brasil.
- Mudanças no jogo só vão para o `main` com o OK explícito do usuário.
- `CLAUDE.md` e as ferramentas em `tools/video/` também não são o jogo: publicar no `main` sem perguntar e
  avisar depois.
- A fila de ideias (documento "Fila de ideias" + `IDEIAS.md`) é atualizada junto e o `IDEIAS.md` vai para o
  `main` sem perguntar (é só anotação).
- Textos para o grupo de WhatsApp: negrito com um asterisco só (`*assim*`), itálico com `_sublinhado_`,
  dentro de um bloco de código.
