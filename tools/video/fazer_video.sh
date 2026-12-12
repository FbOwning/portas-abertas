#!/usr/bin/env bash
# Faz um vídeo narrado do TikTok:  tools/video/fazer_video.sh <video> [musica.mp3]
#   1. gera as falas (narracao.py)   2. grava o jogo no ritmo da voz (gravador.js)
#   3. monta o MP4 1080x1920 30 fps com a narração (montar.py)
# Saída: videos-saida/<video>/video.mp4 e roteiro.json ao lado.
set -euo pipefail
NOME="${1:?uso: fazer_video.sh <video> [musica.mp3]}"; MUSICA="${2:-}"
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$(cd "$AQUI/../.." && pwd)"
SAIDA="$RAIZ/videos-saida/$NOME"; mkdir -p "$SAIDA"
[ -f /root/.ccr/ca-bundle.crt ] && export SSL_CERT_FILE=/root/.ccr/ca-bundle.crt
python3 -c "import edge_tts" 2>/dev/null || pip install -q edge-tts 2>/dev/null || true
if ! curl -s -o /dev/null http://localhost:8766/; then
  (cd "$RAIZ" && nohup python3 -m http.server 8766 >/dev/null 2>&1 &); sleep 1
fi
python3 "$AQUI/narracao.py" "$AQUI/roteiros/$NOME.json" "$SAIDA"
node "$AQUI/gravador.js" "$NOME" "$SAIDA"
python3 "$AQUI/montar.py" "$SAIDA" ${MUSICA:+"$MUSICA"}
cp "$AQUI/roteiros/$NOME.json" "$SAIDA/roteiro.json"
echo "Pronto: $SAIDA/video.mp4"
