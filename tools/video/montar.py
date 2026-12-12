"""Junta o vídeo mudo com as falas, cada uma no seu momento.

Uso: python3 montar.py pasta [musica.mp3]
A pasta precisa ter: video-mudo.mp4, tempos.json ({id: segundo}), duracoes.json e os <id>.mp3.
Gera pasta/video.mp4 (1080x1920, 30 fps). Música de fundo opcional, a ~15% do volume,
só com música de direitos livres. Se não houver narração, o vídeo sai mudo.
"""
import json
import os
import shutil
import subprocess
import sys

VOLUME_MUSICA = 0.15
# Velocidade final do vídeo (imagem e voz juntas; a voz acelera sem ficar fina).
# 1.25 é o padrão combinado para o TikTok. Mude aqui ou com VIDEO_VELOCIDADE=1.0
VELOCIDADE = float(os.environ.get("VIDEO_VELOCIDADE", "1.25"))


def montar(pasta, musica=None):
    mudo = os.path.join(pasta, "video-mudo.mp4")
    final = os.path.join(pasta, "video.mp4")
    if not shutil.which("ffmpeg"):
        print("AVISO: ffmpeg não encontrado; entregando o vídeo mudo, sem acelerar.", file=sys.stderr)
        shutil.copy(mudo, final)
        return final
    tempos = json.load(open(os.path.join(pasta, "tempos.json")))
    info = json.load(open(os.path.join(pasta, "duracoes.json")))
    falas = [] if info.get("sem_audio") else [(i, t) for i, t in tempos.items() if os.path.exists(os.path.join(pasta, f"{i}.mp3"))]
    entradas, filtros, rotulos = ["-i", mudo], [], []
    for n, (i, t) in enumerate(falas, start=1):
        entradas += ["-i", os.path.join(pasta, f"{i}.mp3")]
        ms = int(round(t * 1000))
        filtros.append(f"[{n}:a]aresample=48000,adelay={ms}|{ms}[a{n}]")
        rotulos.append(f"[a{n}]")
    video = ["-map", "0:v", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30",
             "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x1f3b2d"]
    if not falas and not musica:
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", mudo] + video + ["-an", "-movflags", "+faststart", final]
    else:
        if falas:
            filtros.append("".join(rotulos) + f"amix=inputs={len(falas)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[voz]")
        if musica:
            k = len(falas) + 1
            entradas += ["-stream_loop", "-1", "-i", musica]
            filtros.append(f"[{k}:a]aresample=48000,volume={VOLUME_MUSICA}[mus]")
            filtros.append("[voz][mus]amix=inputs=2:normalize=0:duration=first[aud]" if falas else "[mus]anull[aud]")
        saida_audio = "[aud]" if musica else "[voz]"
        # áudio do tamanho exato do vídeo
        filtros.append(f"{saida_audio}apad[fim]")
        cmd = ["ffmpeg", "-y", "-loglevel", "error"] + entradas + ["-filter_complex", ";".join(filtros)] + video + \
              ["-map", "[fim]", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final]
    subprocess.run(cmd, check=True)
    if abs(VELOCIDADE - 1) > 1e-3:
        acelerar(final, VELOCIDADE)
    return final


def tem_audio(caminho):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                          "-of", "csv=p=0", caminho], capture_output=True, text=True).stdout.strip()
    return bool(out)


def acelerar(caminho, vel):
    """Acelera imagem e som juntos (atempo mantém o tom da voz)."""
    tmp = caminho + ".tmp.mp4"
    if tem_audio(caminho):
        filtro = ["-filter_complex", f"[0:v]setpts=PTS/{vel},fps=30[v];[0:a]atempo={vel}[a]", "-map", "[v]", "-map", "[a]",
                  "-c:a", "aac", "-b:a", "192k"]
    else:
        filtro = ["-vf", f"setpts=PTS/{vel},fps=30", "-an"]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", caminho] + filtro +
                   ["-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, caminho)


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit("uso: python3 montar.py pasta [musica.mp3]")
    print(montar(sys.argv[1], sys.argv[2] if len(sys.argv) == 3 else None))
