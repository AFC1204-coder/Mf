"""Qué falta por subir a YouTube, sin renderizar nada: de los libros de `cola_youtube.txt`, las piezas elegidas sin enlace
y con la revisión de hechos al día para su texto actual (`revision.py`).

    python -m tools.video.cola_youtube --max 2     # los libros (y sus piezas) que cubren las próximas 2 subidas

El flujo de GitHub Actions usa esto para renderizar solo esos libros y subir las piezas de ahí.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import cli as C
from . import compartir as K
from . import publicados as P
from . import revision as R
from .corpus import load_book

RAIZ = Path(__file__).resolve().parent
COLA = RAIZ / "cola_youtube.txt"
CSV = RAIZ / "publicados.csv"


def libros_en_cola(ruta: Path = COLA) -> list[str]:
    if not ruta.is_file():
        return []
    return [l.strip() for l in ruta.read_text(encoding="utf-8").splitlines() if l.strip() and not l.lstrip().startswith("#")]


AUDITORIA = RAIZ.parent.parent / "docs" / "auditoria"


def sin_revision(cola: list[str] | None = None, auditoria: Path = AUDITORIA) -> list[str]:
    """Libros de la cola sin ningún informe **válido** de la revisión de hechos (`REVISION-HECHOS.md`): no deberían estar en ella.

    Un informe vale si dice qué se comprobó y está atado al guion que se leyó (`revision.leer_revisiones`). Que un libro
    lo tenga no basta para subir una pieza: cada una se compara además frase a frase (`pendientes`)."""
    revisados = {f"{k} " for k in R.leer_revisiones(auditoria)}
    # En la cola el título puede ir sin su subtítulo («Attached»): vale si es el principio, por palabras enteras, del revisado.
    return [t for t in (libros_en_cola() if cola is None else cola) if not any(k.startswith(f"{R.clave_libro(t)} ") for k in revisados)]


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


def piezas_elegidas(book) -> list[K.Pieza]:
    """Las piezas de un libro que se publican: la del libro y las de sus lecciones elegidas."""
    return C.piezas_seleccionadas(book, K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(","))).piezas)


def revisor(auditoria: Path = AUDITORIA):
    """Función (pieza, libro) → Veredicto con los informes leídos una sola vez."""
    revisiones, decisiones = R.leer_revisiones(auditoria), R.leer_decisiones()
    return lambda pieza, book: R.veredicto(pieza, book, revisiones, decisiones)


def pendientes(max_piezas: int, consulta=load_book, cola: list[str] | None = None, filas: list[dict[str, str]] | None = None, retenidas: dict[tuple[str, str], str] | None = None, revisa=None, apartadas: list[tuple[str, str, str]] | None = None) -> list[tuple[str, list[str]]]:
    """[(título del libro, [claves de pieza pendientes])] hasta cubrir `max_piezas`.

    Pendiente = elegida, sin enlace en el registro, no retenida y con la revisión de hechos **al día** para el texto que
    saldría hoy. Lo que no lo está se salta sin bloquear lo que viene detrás y, si se pasa `apartadas`, se anota ahí
    con su motivo: (libro, pieza, motivo)."""
    ya = {(f["libro"], f["pieza"]) for f in (P.leer_csv(CSV) if filas is None else filas) if f["youtube"]}
    ya |= set(leer_retenidas() if retenidas is None else retenidas)  # una pieza retenida no bloquea las que vienen detrás
    revisa = revisa or revisor()
    salida: list[tuple[str, list[str]]] = []
    falta = max_piezas
    for titulo in libros_en_cola() if cola is None else cola:
        if falta <= 0:
            break
        book = consulta(titulo)
        claves = []
        for p in piezas_elegidas(book):
            if (book.slug, p.key) in ya or len(claves) >= falta:
                continue
            v = revisa(p, book)
            if v.ok:
                claves.append(p.key)
            elif apartadas is not None:
                apartadas.append((book.titulo, p.key, f"{v.estado}: {v.motivo}"))
        if claves:
            salida.append((book.titulo, claves))
            falta -= len(claves)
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
    apartadas: list[tuple[str, str, str]] = []
    cola = pendientes(args.max, apartadas=apartadas)
    for libro, pieza, motivo in apartadas:
        print(f"  apartada {libro}/{pieza}: {motivo}", file=sys.stderr)
    for titulo, claves in cola:
        if args.plan:
            print(f"{titulo}\t{int(any(not c.startswith('fondo') for c in claves))}\t{int(any(c.startswith('fondo') for c in claves))}")
        else:
            print(titulo if args.solo_libros else f"{titulo}: {', '.join(claves)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
