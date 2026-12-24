"""Un lote de principio a fin con una orden: renderiza, escucha, prepara lo que falta revisar y monta la página de revisión.

    python -m tools.video.lote "Drive" "Range"
    python -m tools.video.lote --lista libros.txt        # un título por línea; «#» para comentar

Se puede cortar y volver a lanzar igual: cada paso salta lo que ya está hecho. Un libro que falla no detiene a los demás.
Al terminar quedan en `tools/video/output/`:
    revision.html      la página para decidir, con lo que impide publicar cada pieza
    _hechos/           un .md por libro con piezas sin revisar, listo para el encargo de REVISION-HECHOS.md
No publica, no sube nada y no cambia la biblioteca.
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
from typing import Any, Callable

from tools.audio import verificar

from . import cli as C
from . import guion_para_revision as G
from . import publicados as P
from . import revision_hechos as H
from . import revision_lote as R
from .corpus import load_book

OUTPUT = C.OUTPUT


def leer_lista(ruta: Path) -> list[str]:
    """Los títulos de un fichero, uno por línea; se ignoran los comentarios y las líneas vacías."""
    lineas = (l.split("#", 1)[0].strip() for l in ruta.read_text(encoding="utf-8").splitlines())
    return [l for l in lineas if l]


def ordenes(titulo: str, motor: str | None = None) -> list[list[str]]:
    """Las dos órdenes de render de un libro: las piezas cortas en vertical y las largas en horizontal."""
    tipos = C.SELECCION_TIPOS.split(",")
    comun = ["libro", titulo, "--format", "compartir", "--seleccionadas", *(["--engine", motor] if motor else [])]
    return [
        [*comun, "--piezas", ",".join(t for t in tipos if t not in P.HORIZONTALES)],
        [*comun, "--piezas", ",".join(t for t in tipos if t in P.HORIZONTALES), "--aspecto", "16:9"],
    ]


def por_revisar(filas: list[dict[str, Any]], hechos: dict[Path, tuple[str, list[str]]], destino: Path) -> list[Path]:
    """Un .md por libro con el guion de las piezas cuyo texto no consta como revisado."""
    libros: dict[tuple[str, str], list[str]] = {}
    for p in filas:
        if p["video"] and hechos[p["base"]][0] != H.VIGENTE:
            libros.setdefault((p["slug"], p["libro"]), []).append(p["clave"])
    escritos = []
    for (slug, titulo), claves in libros.items():
        destino.mkdir(parents=True, exist_ok=True)
        escritos.append(destino / f"{slug}.md")
        escritos[-1].write_text(G.guion_de(titulo, claves)[0], encoding="utf-8")
    return escritos


def _paso(nombre: str, hacer: Callable[[], int]) -> bool:
    """Lanza un paso y dice si salió bien. Lo que falle se cuenta al final, no corta el lote."""
    t0 = time.time()
    try:
        bien = not hacer()
    except Exception as exc:  # noqa: BLE001
        print(f"✗ {nombre}: {type(exc).__name__}: {exc}", flush=True)
        return False
    print(f"{'✓' if bien else '✗'} {nombre} · {time.time() - t0:.0f} s", flush=True)
    return bien


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.lote", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos.")
    ap.add_argument("--lista", type=Path, help="Fichero con un título por línea.")
    ap.add_argument("--engine", help="Motor de voz (por defecto, el gratuito). «mudo» para ver el aspecto sin voz.")
    ap.add_argument("--sin-escucha", action="store_true", help="No escucha los vídeos: quedarán retenidos hasta que se haga.")
    args = ap.parse_args(argv)
    titulos = list(dict.fromkeys([*args.libros, *(leer_lista(args.lista) if args.lista else [])]))
    if not titulos:
        ap.error("indica algún libro o --lista")

    fallos: list[str] = []
    slugs: list[str] = []
    for i, titulo in enumerate(titulos, start=1):
        print(f"\n[{i}/{len(titulos)}] {titulo}", flush=True)
        try:
            slugs.append(load_book(titulo).slug)
        except Exception as exc:  # noqa: BLE001
            print(f"✗ no se encuentra: {exc}", flush=True)
            fallos.append(f"{titulo}: no se encuentra")
            continue
        for orden in ordenes(titulo, args.engine):
            if not _paso(f"render {orden[orden.index('--piezas') + 1]}", lambda o=orden: C.main(o)):
                fallos.append(f"{titulo}: alguna pieza no se ha renderizado")
    if not args.sin_escucha:
        for slug in slugs:
            if not _paso(f"escucha {slug}", lambda s=slug: verificar.main(["--piezas", str(OUTPUT / s), "--marcar", "--pendientes"])):
                fallos.append(f"{slug}: la escucha no ha pasado en alguna pieza")
    filas = R.piezas(OUTPUT, slugs) if slugs else []
    if filas:
        hechos = R.estado_hechos(filas)
        if not _paso("página de revisión", lambda: R.main(slugs)):
            fallos.append("no se ha podido montar la página de revisión")
        for f in por_revisar(filas, hechos, OUTPUT / "_hechos"):
            print(f"  por revisar los hechos: {f}")
    print("\n" + ("Lote completo." if not fallos else "Con avisos:\n" + "\n".join(f"  · {f}" for f in dict.fromkeys(fallos))))
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
