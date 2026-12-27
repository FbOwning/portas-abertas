"""Narração dos vídeos do TikTok do Portas Abertas.

Uso como módulo:   from narracao import gerar_voz
                   caminho = gerar_voz("Tudo lindo na sua loja...", "calmo")
Uso na linha de comando (gera todas as falas de um roteiro):
                   python3 narracao.py roteiro.json pasta_saida

O motor de voz é escolhido na variável MOTOR (ou na variável de ambiente
NARRACAO_MOTOR). Para trocar de motor, nada mais precisa mudar:
  - "edge"       edge-tts, grátis, sem chave (padrão)
  - "elevenlabs" lê a chave de ELEVENLABS_API_KEY (voz em ELEVENLABS_VOZ)
  - "openai"     lê a chave de OPENAI_API_KEY
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request

# ---------------- Configuração ----------------
MOTOR = os.environ.get("NARRACAO_MOTOR", "edge")
VOZ_EDGE = os.environ.get("NARRACAO_VOZ", "pt-BR-AntonioNeural")
VOZ_ELEVENLABS = os.environ.get("ELEVENLABS_VOZ", "")      # id da voz na ElevenLabs
MODELO_ELEVENLABS = "eleven_multilingual_v2"
VOZ_OPENAI = os.environ.get("OPENAI_VOZ", "onyx")
MODELO_OPENAI = "gpt-4o-mini-tts"

EMOCOES = ("neutro", "empolgado", "misterioso", "urgente", "calmo", "engraçado", "dramático")

# O edge-tts não tem emoção: cada emoção vira velocidade, tom e volume.
PROSODIA = {
    "neutro":     {"rate": "+0%",  "pitch": "+0Hz", "volume": "+0%"},
    "empolgado":  {"rate": "+10%", "pitch": "+8Hz", "volume": "+5%"},
    "misterioso": {"rate": "-10%", "pitch": "-6Hz", "volume": "-10%"},
    "urgente":    {"rate": "+15%", "pitch": "+4Hz", "volume": "+5%"},
    "calmo":      {"rate": "-5%",  "pitch": "-2Hz", "volume": "+0%"},
    "engraçado":  {"rate": "+5%",  "pitch": "+10Hz", "volume": "+0%"},
    "dramático":  {"rate": "-8%",  "pitch": "-4Hz", "volume": "+5%"},
}

# Para motores que entendem instruções (OpenAI) ou estilo (ElevenLabs)
DESCRICAO = {
    "neutro": "tom natural e amigável",
    "empolgado": "bem empolgado, animado, sorrindo",
    "misterioso": "misterioso, mais baixo, criando suspense",
    "urgente": "urgente, rápido, como um alerta",
    "calmo": "calmo e tranquilo",
    "engraçado": "engraçado, brincalhão",
    "dramático": "dramático, exagerado, como trailer de filme",
}
ESTILO_ELEVENLABS = {  # (stability, style)
    "neutro": (0.5, 0.2), "empolgado": (0.3, 0.7), "misterioso": (0.6, 0.5), "urgente": (0.3, 0.6),
    "calmo": (0.7, 0.1), "engraçado": (0.3, 0.8), "dramático": (0.35, 0.8),
}
VELOCIDADE_OPENAI = {"neutro": 1.0, "empolgado": 1.1, "misterioso": 0.9, "urgente": 1.15,
                     "calmo": 0.95, "engraçado": 1.05, "dramático": 0.92}


def _emocao(e):
    e = (e or "neutro").strip().lower()
    return e if e in EMOCOES else "neutro"


def _edge(texto, emocao, saida):
    import edge_tts  # pip install edge-tts
    p = PROSODIA[emocao]
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy") or None
    com = edge_tts.Communicate(texto, VOZ_EDGE, rate=p["rate"], pitch=p["pitch"], volume=p["volume"], proxy=proxy)
    asyncio.run(com.save(saida))


def _post(url, cabecalhos, corpo, saida):
    req = urllib.request.Request(url, data=json.dumps(corpo).encode(), headers=cabecalhos, method="POST")
    with urllib.request.urlopen(req, timeout=60) as r, open(saida, "wb") as f:
        f.write(r.read())


def _elevenlabs(texto, emocao, saida):
    chave = os.environ["ELEVENLABS_API_KEY"]
    if not VOZ_ELEVENLABS:
        raise RuntimeError("defina ELEVENLABS_VOZ com o id da voz")
    estab, estilo = ESTILO_ELEVENLABS[emocao]
    _post(f"https://api.elevenlabs.io/v1/text-to-speech/{VOZ_ELEVENLABS}",
          {"xi-api-key": chave, "Content-Type": "application/json", "Accept": "audio/mpeg"},
          {"text": texto, "model_id": MODELO_ELEVENLABS,
           "voice_settings": {"stability": estab, "similarity_boost": 0.75, "style": estilo}}, saida)


def _openai(texto, emocao, saida):
    chave = os.environ["OPENAI_API_KEY"]
    _post("https://api.openai.com/v1/audio/speech",
          {"Authorization": f"Bearer {chave}", "Content-Type": "application/json"},
          {"model": MODELO_OPENAI, "voice": VOZ_OPENAI, "input": texto, "speed": VELOCIDADE_OPENAI[emocao],
           "instructions": f"Fale em português do Brasil, {DESCRICAO[emocao]}.", "response_format": "mp3"}, saida)


MOTORES = {"edge": _edge, "elevenlabs": _elevenlabs, "openai": _openai}


def gerar_voz(texto, emocao="neutro", saida=None):
    """Gera a fala em um arquivo mp3 e devolve o caminho. Levanta exceção se o motor falhar."""
    emocao = _emocao(emocao)
    if saida is None:
        saida = tempfile.mktemp(suffix=".mp3")
    MOTORES[MOTOR](texto, emocao, saida)
    if not os.path.exists(saida) or os.path.getsize(saida) == 0:
        raise RuntimeError("o motor de voz não gerou áudio")
    return saida


def aparar(caminho):
    """Tira o silêncio que o motor deixa no começo e no fim da fala (chegava a 1 s e deixava o vídeo arrastado)."""
    corte = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05"
    novo = caminho + ".aparado.mp3"
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", caminho, "-af", f"{corte},areverse,{corte},areverse",
                        "-b:a", "96k", novo], capture_output=True)
    if r.returncode == 0 and os.path.getsize(novo) > 0:
        os.replace(novo, caminho)


def duracao(caminho):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", caminho],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def estimar(texto):
    """Duração aproximada quando não há voz (para o vídeo mudo manter o ritmo de leitura)."""
    return max(1.2, len(texto.split()) * 0.38)


def gerar_roteiro(roteiro_json, pasta):
    """Gera um mp3 por fala e grava pasta/duracoes.json: {id: segundos}. Nunca trava:
    se a voz falhar, avisa e usa durações estimadas (com "sem_audio": true)."""
    os.makedirs(pasta, exist_ok=True)
    roteiro = json.load(open(roteiro_json, encoding="utf-8"))
    duracoes, sem_audio, erro = {}, False, None
    for f in roteiro["falas"]:
        arq = os.path.join(pasta, f"{f['id']}.mp3")
        if not sem_audio:
            try:
                for tentativa in range(4):  # o serviço às vezes fecha a conexão: espera e tenta de novo
                    try:
                        gerar_voz(f["fala"], f.get("emocao"), arq)
                        break
                    except Exception:
                        if tentativa == 3:
                            raise
                        time.sleep(3 * (tentativa + 1))
                aparar(arq)
                duracoes[f["id"]] = round(duracao(arq), 3)
                continue
            except Exception as e:  # voz indisponível, sem rede, sem chave...
                sem_audio, erro = True, f"{type(e).__name__}: {e}"
                print(f"AVISO: narração indisponível ({erro}). O vídeo sai sem áudio.", file=sys.stderr)
        duracoes[f["id"]] = estimar(f["fala"])
    resultado = {"motor": MOTOR, "sem_audio": sem_audio, "erro": erro, "duracoes": duracoes}
    json.dump(resultado, open(os.path.join(pasta, "duracoes.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return resultado


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("uso: python3 narracao.py roteiro.json pasta_saida")
    r = gerar_roteiro(sys.argv[1], sys.argv[2])
    print(json.dumps(r, ensure_ascii=False))
