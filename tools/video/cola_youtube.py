"""Qué falta por subir a YouTube, sin renderizar nada: de los libros de `cola_youtube.txt`, las piezas elegidas sin enlace.

    python -m tools.video.cola_youtube --max 2     # los libros (y sus piezas) que cubren las próximas 2 subidas

El flujo de GitHub Actions usa esto para renderizar solo esos libros y subir las piezas de ahí.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

from . import cli as C
from . import compartir as K
from . import publicados as P
from . import revision_hechos as H
from .corpus import load_book

RAIZ = Path(__file__).resolve().parent
COLA = RAIZ / "cola_youtube.txt"
CSV = RAIZ / "publicados.csv"


def libros_en_cola(ruta: Path = COLA) -> list[str]:
    if not ruta.is_file():
        return []
    return [l.strip() for l in ruta.read_text(encoding="utf-8").splitlines() if l.strip() and not l.lstrip().startswith("#")]


AUDITORIA = RAIZ.parent.parent / "docs" / "auditoria"


def _clave(texto: str) -> str:
    import re
    import unicodedata

    return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKD", texto.lower()).encode("ascii", "ignore").decode()).strip()


def sin_revision(cola: list[str] | None = None, auditoria: Path = AUDITORIA) -> list[str]:
    """Libros de la cola sin informe de la revisión de hechos (`REVISION-HECHOS.md`): no deberían estar en ella.

    El informe se reconoce por el nombre del fichero (`<título>.informe.json`, que puede ir recortado).
    """
    informes = [_clave(f.name.split(".")[0]) for f in auditoria.glob("*/*.informe.json")] if auditoria.is_dir() else []
    faltan = []
    for titulo in libros_en_cola() if cola is None else cola:
        k = _clave(titulo)
        if not any(i and (k == i or (len(i) >= 12 and k.startswith(i)) or i.startswith(k + " ")) for i in informes):
            faltan.append(titulo)
    return faltan


RETENIDAS = RAIZ / "retenidas.csv"  # piezas que fallaron la escucha: no se vuelven a generar ni a intentar hasta que alguien quite su línea


def leer_retenidas(ruta: Path | None = None) -> dict[tuple[str, str], str]:
    """{(libro, pieza): motivo} de las piezas apartadas de la cola."""
    import csv

    ruta = RETENIDAS if ruta is None else ruta
    if not ruta.is_file():
        return {}
    with ruta.open(encoding="utf-8", newline="") as fh:
        return {(f["libro"], f["pieza"]): f.get("motivo", "") for f in csv.DictReader(fh) if f.get("libro") and f.get("pieza")}


def escribir_retenidas(retenidas: dict[tuple[str, str], str], ruta: Path | None = None) -> None:
    import csv

    ruta = RETENIDAS if ruta is None else ruta
    with ruta.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(["libro", "pieza", "motivo"])
        for (libro, pieza), motivo in sorted(retenidas.items()):
            w.writerow([libro, pieza, motivo])


def pendientes(max_piezas: int, consulta=load_book, cola: list[str] | None = None, filas: list[dict[str, str]] | None = None, retenidas: dict[tuple[str, str], str] | None = None, hechos: Any = None) -> list[tuple[str, list[str]]]:
    """[(título del libro, [claves de pieza pendientes])] hasta cubrir `max_piezas`. Pendiente = elegida, sin enlace en el registro y no retenida.

    `hechos(libro, piezas)` → {clave: (estado, …)} (`revision_hechos.de_libro`): si se da, solo cuentan las piezas cuyo
    texto actual es el que se revisó. Las demás se saltan sin ocupar el sitio de las que vienen detrás."""
    ya = {(f["libro"], f["pieza"]) for f in (P.leer_csv(CSV) if filas is None else filas) if f["youtube"]}
    ya |= set(leer_retenidas() if retenidas is None else retenidas)  # una pieza retenida no bloquea las que vienen detrás
    salida: list[tuple[str, list[str]]] = []
    falta = max_piezas
    for titulo in libros_en_cola() if cola is None else cola:
        if falta <= 0:
            break
        book = consulta(titulo)
        plan = K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(",")))
        piezas = [p for p in C.piezas_seleccionadas(book, plan.piezas) if (book.slug, p.key) not in ya]
        if hechos is not None:
            estados = hechos(book, piezas)
            for p in piezas:
                if estados[p.key][0] != H.VIGENTE:
                    print(f"  retenida {book.slug}/{p.key}: {H.MOTIVOS[estados[p.key][0]]}", file=sys.stderr)
            piezas = [p for p in piezas if estados[p.key][0] == H.VIGENTE]
        claves = [p.key for p in piezas]
        if claves:
            salida.append((book.titulo, claves[:falta]))
            falta -= len(claves[:falta])
    return salida


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.cola_youtube", description=__doc__.split("\n")[0])
    ap.add_argument("--max", type=int, default=2, help="Cuántas piezas como mucho (por defecto 2).")
    ap.add_argument("--solo-libros", action="store_true", help="Imprime solo el título de cada libro, una línea por libro.")
    ap.add_argument("--plan", action="store_true", help="Una línea por libro, «título<TAB>vertical<TAB>fondo» con 1 o 0 según haya que generar esa clase de pieza.")
    ap.add_argument("--sin-revision", action="store_true", help="Lista los libros de la cola sin informe de revisión de hechos y termina (código 1 si hay alguno).")
    args = ap.parse_args(argv)
    if args.sin_revision:
        faltan = sin_revision()
        print("\n".join(faltan) if faltan else "Todos los libros de la cola tienen su informe de revisión de hechos.")
        return 1 if faltan else 0
    for titulo, claves in pendientes(args.max, hechos=H.de_libro):
        if args.plan:
            print(f"{titulo}\t{int(any(not c.startswith('fondo') for c in claves))}\t{int(any(c.startswith('fondo') for c in claves))}")
        else:
            print(titulo if args.solo_libros else f"{titulo}: {', '.join(claves)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
