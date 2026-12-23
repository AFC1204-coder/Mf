"""Referencia de unos vídeos: congelar cómo eran y comprobar, tras un cambio técnico, que dicen y enseñan lo mismo.

    python -m tools.video.referencia congelar output/drive/compartir/16x9/fondo-03-…      guarda su ficha en referencia/
    python -m tools.video.referencia comparar output/drive/compartir/16x9/fondo-03-…      0 si es igual, 1 si no

De cada pieza se guarda el guion, los subtítulos, la huella del sonido, los tiempos de montaje y una hoja con 24 fotogramas
repartidos por el vídeo. Un cambio que solo hace el montaje más rápido no puede mover nada de eso.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageStat

from .vigencia import escribir_json, sha256_archivo

REFERENCIA = Path(__file__).resolve().parent / "referencia"
TEXTOS = ("script.json", "guion.md", "video.srt")
FOTOGRAMAS, COLUMNAS = 24, 8
# Diferencia media por celda (0-255) que se admite: lo que mueve volver a comprimir. Otra frase en pantalla la multiplica.
TOLERANCIA = 3.0


def huella_sonido(video: Path) -> str:
    """Huella del audio tal como va en el vídeo (voz, pausas y efectos), sin contar la imagen."""
    res = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-map", "0:a", "-c", "copy", "-f", "hash", "-hash", "sha256", "-"], capture_output=True, text=True, check=True)
    return res.stdout.strip().split("=", 1)[-1]


def instantes(srt: Path, duracion_s: float) -> list[float]:
    """24 momentos repartidos por el vídeo, cada uno al final de un subtítulo: el texto ya ha entrado y no hay transición."""
    finales = []
    for linea in srt.read_text(encoding="utf-8").splitlines():
        if " --> " in linea:
            h, m, s = linea.split(" --> ")[1].replace(",", ".").split(":")
            finales.append(int(h) * 3600 + int(m) * 60 + float(s))
    if not finales:
        return [round(duracion_s * (i + 0.5) / FOTOGRAMAS, 2) for i in range(FOTOGRAMAS)]
    return [round(max(0.0, finales[int(i * len(finales) / FOTOGRAMAS)] - 0.1), 2) for i in range(FOTOGRAMAS)]


def hoja(video: Path, momentos: list[float], destino: Path) -> Path:
    """Los fotogramas de esos instantes, en una sola imagen."""
    with tempfile.TemporaryDirectory() as tmp:

        def uno(i: int) -> Image.Image:
            png = Path(tmp) / f"{i}.png"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{momentos[i]:.2f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-2:flags=area", str(png)], check=True)
            with Image.open(png) as im:
                return im.convert("RGB")

        with ThreadPoolExecutor(max_workers=3) as grupo:
            celdas = list(grupo.map(uno, range(len(momentos))))
    w, h = celdas[0].size
    lienzo = Image.new("RGB", (w * COLUMNAS, h * -(-len(celdas) // COLUMNAS)))
    for i, c in enumerate(celdas):
        lienzo.paste(c, (w * (i % COLUMNAS), h * (i // COLUMNAS)))
    destino.parent.mkdir(parents=True, exist_ok=True)
    lienzo.save(destino, quality=82)
    return destino


def lugar(pieza: Path) -> Path:
    """`…/<libro>/compartir/<aspecto>/<pieza>` → su sitio en `referencia/`."""
    return REFERENCIA / pieza.parents[2].name / pieza.name


def congelar(pieza: Path, destino: Path | None = None) -> Path:
    destino = destino or lugar(pieza)
    destino.mkdir(parents=True, exist_ok=True)
    estado = json.loads((pieza / "pieza.json").read_text(encoding="utf-8"))
    for n in TEXTOS:
        shutil.copyfile(pieza / n, destino / n)
    momentos = instantes(pieza / "video.srt", estado["duracion_s"])
    hoja(pieza / "video.mp4", momentos, destino / "hoja.jpg")
    ficha = {"titulo": estado["titulo"], "duracion_s": estado["duracion_s"], "capitulos": estado["capitulos"], "voces": estado["voces"], "tiempos": estado.get("tiempos") or {}, "sonido": huella_sonido(pieza / "video.mp4"), "miniatura": _pixeles(pieza / "miniatura.png"), "video": sha256_archivo(pieza / "video.mp4"), "instantes": momentos}
    escribir_json(destino / "ficha.json", ficha)
    return destino


def _pixeles(png: Path) -> str:
    """Huella de los píxeles: el mismo dibujo guardado con otra compresión es la misma imagen."""
    import hashlib

    with Image.open(png) as im:
        return hashlib.sha256(im.convert("RGB").tobytes()).hexdigest()


def comparar(pieza: Path, contra: Path | None = None) -> list[str]:
    """En qué se distingue una pieza de su referencia. Vacía: dice, suena y se ve igual."""
    ref = contra or lugar(pieza)
    ficha: dict[str, Any] = json.loads((ref / "ficha.json").read_text(encoding="utf-8"))
    estado = json.loads((pieza / "pieza.json").read_text(encoding="utf-8"))
    fuera = [f"{n} ha cambiado" for n in TEXTOS if (pieza / n).read_bytes() != (ref / n).read_bytes()]
    fuera += [f"{que}: {estado[que]!r} en vez de {ficha[que]!r}" for que in ("duracion_s", "capitulos", "voces") if estado[que] != ficha[que]]
    if huella_sonido(pieza / "video.mp4") != ficha["sonido"]:
        fuera.append("el sonido ha cambiado")
    if _pixeles(pieza / "miniatura.png") != ficha["miniatura"]:
        fuera.append("la miniatura ha cambiado")
    with tempfile.TemporaryDirectory() as tmp:
        with Image.open(hoja(pieza / "video.mp4", ficha["instantes"], Path(tmp) / "hoja.jpg")) as a, Image.open(ref / "hoja.jpg") as b:
            if a.size != b.size:
                return [*fuera, "los fotogramas tienen otro tamaño"]
            w, h = a.width // COLUMNAS, a.height // -(-len(ficha["instantes"]) // COLUMNAS)
            for i, t in enumerate(ficha["instantes"]):
                caja = (w * (i % COLUMNAS), h * (i // COLUMNAS), w * (i % COLUMNAS + 1), h * (i // COLUMNAS + 1))
                dif = max(ImageStat.Stat(ImageChops.difference(a.crop(caja), b.crop(caja))).mean)
                if dif > TOLERANCIA:
                    fuera.append(f"el fotograma del segundo {t} es distinto ({dif:.1f})")
    return fuera


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[0] not in ("congelar", "comparar"):
        print(__doc__)
        return 2
    mal = 0
    for ruta in map(Path, argv[1:]):
        pieza = ruta.resolve()
        if argv[0] == "congelar":
            print(f"✓ {congelar(pieza).relative_to(REFERENCIA)}")
        elif fuera := comparar(pieza):
            mal += 1
            print(f"✗ {pieza.name}: " + "; ".join(fuera))
        else:
            print(f"✓ {pieza.name}: igual que la referencia")
    return 1 if mal else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
