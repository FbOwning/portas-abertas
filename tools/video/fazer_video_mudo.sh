#!/usr/bin/env bash
# Vídeo SEM narração (só o jogo e as legendas), para quando o dono pedir assim — ex.: cantinho do story.
#   tools/video/fazer_video_mudo.sh <video>
# A duração de cada legenda vem do campo "segundos" do roteiro. Saída: videos-saida/<video>/video.mp4
set -euo pipefail
NOME="${1:?uso: fazer_video_mudo.sh <video>}"
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$(cd "$AQUI/../.." && pwd)"
SAIDA="$RAIZ/videos-saida/$NOME"; mkdir -p "$SAIDA"
if ! curl -s -o /dev/null http://localhost:8766/; then
  (cd "$RAIZ" && nohup python3 -m http.server 8766 >/dev/null 2>&1 &); sleep 1
fi
python3 - "$AQUI/roteiros/$NOME.json" "$SAIDA/duracoes.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
json.dump({"duracoes": {f["id"]: f.get("segundos", 2.5) for f in r["falas"]}, "semVoz": True}, open(sys.argv[2], "w"), indent=2)
PY
node "$AQUI/gravador.js" "$NOME" "$SAIDA"
mv "$SAIDA/video-mudo.mp4" "$SAIDA/video.mp4"
cp "$AQUI/roteiros/$NOME.json" "$SAIDA/roteiro.json"
echo "Pronto: $SAIDA/video.mp4"
