"""Verifica el fichero y el guion exactos. Nunca concede permiso de publicación."""

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from .monty import CUES, FPS, SECONDS, SOURCES, resultados, stamp


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def validate(directory):
    hashes = json.loads((directory / "huellas.json").read_text())
    for name in ("video.mp4", "script.json", "video.srt"):
        check(
            hashlib.sha256((directory / name).read_bytes()).hexdigest() == hashes[name],
            "Ha cambiado " + name,
        )
    doc = json.loads((directory / "script.json").read_text())
    check(
        doc.get("sources") == SOURCES and doc["mode"] == "ensayo", "Fuentes distintas"
    )
    check(
        [(x["start"], x["end"], x["narration"], x["source"]) for x in doc["scenes"]]
        == CUES,
        "Guion inesperado",
    )
    check(
        all(
            0 <= a < b <= SECONDS and k in SOURCES and (not i or a >= CUES[i - 1][1])
            for i, (a, b, _, k) in enumerate(CUES)
        ),
        "Marcas o procedencia incorrectas",
    )
    sub = (directory / "video.srt").read_text().strip().split("\n\n")
    check(len(sub) == len(CUES), "Faltan subtítulos")
    for line, (a, b, s, _) in zip(sub, CUES):
        check(
            line.splitlines()[1:] == [stamp(a) + " --> " + stamp(b), s],
            "SRT distinto del guion",
        )
    # Prueba independiente por enumeración de puertas cerradas.
    informed = []
    random = []
    for prize in (1, 2, 3):
        for coin in (2, 3):
            opened = coin if coin != prize else 5 - coin
            informed.append(prize == 5 - opened)
            if coin == prize:
                expected = "fuera"
            else:
                win = 5 - coin == prize
                random.append(win)
                expected = "cambiar" if win else "quedarse"
            check(resultados()[prize, coin] == expected, "Caso visual erróneo")
    check(
        (sum(informed), len(informed), sum(random), len(random)) == (4, 6, 2, 4),
        "Recuento erróneo",
    )
    streams = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_streams",
                "-of",
                "json",
                directory / "video.mp4",
            ],
            timeout=20,
        )
    )["streams"]
    check({s["codec_type"] for s in streams} == {"audio", "video"}, "Falta una pista")
    video = next(x for x in streams if x["codec_type"] == "video")
    check(
        (video["width"], video["height"], int(video["nb_frames"]))
        == (1080, 1920, round(FPS * SECONDS)),
        "Dimensiones o fotogramas incorrectos",
    )
    check(
        all(abs(float(x["duration"]) - SECONDS) < 0.06 for x in streams),
        "Desfase de duración",
    )
    return hashes


def review(directory, model):
    before = validate(directory)
    mark = directory / "voz.json"
    # Ejecutar la escucha completa, sin --pendientes ni la caché por tamaño.
    check(len(list(directory.rglob("script.json"))) == 1, "Aísla el piloto")
    subprocess.run(
        [
            sys.executable,
            "-m",
            "tools.audio.verificar",
            "--piezas",
            str(directory),
            "--marcar",
            "--modelo",
            model,
        ],
        check=True,
        timeout=240,
    )
    check(validate(directory) == before, "Los archivos cambiaron durante la escucha")
    voice = json.loads(mark.read_text())
    check(
        voice["ok"]
        and voice["idioma"] == "es"
        and not voice["avisos"]
        and not voice["no_se_oye"],
        "Escucha pendiente",
    )
    report = {
        "huellas": before,
        "escucha": voice,
        "modelo": Path(model).name,
        "publicar": False,
        "estado": "revisión editorial",
        "informado": "4/6",
        "azar_condicionado": "2/4",
    }
    (directory / "revision-tecnica.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2)
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("directorio", type=Path)
    p.add_argument("--modelo", required=True)
    args = p.parse_args()
    review(args.directorio, args.modelo)
