"""Vuelca en un .md por libro el guion que la voz va a leer, para dárselo a un revisor de hechos independiente.

    python -m tools.video.guion_para_revision --salida /tmp/hechos "Decisive" "Range"
    python -m tools.video.guion_para_revision --salida /tmp/hechos            # todos los libros de la cola

Solo entran las piezas que la cola subiría (las de `cola_youtube.pendientes`) y que ya están renderizadas.
El encargo para el revisor está en `tools/video/REVISION-HECHOS.md`.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from tools.video import cola_youtube as C

SALIDA = Path(__file__).resolve().parent / "output"


def guion_de(libro: str, piezas: list[str]) -> tuple[str, int]:
    """El .md de un libro y cuántas piezas lleva."""
    partes = []
    for p in piezas:
        for g in sorted(SALIDA.glob(f"*/compartir/*/{p}/script.json")):
            d = json.loads(g.read_text(encoding="utf-8"))
            if d.get("book_title") != libro:
                continue
            texto = "\n".join(str(e["narration"]) for e in d.get("scenes") or [] if e.get("narration"))
            partes.append(f"## {p} — {d.get('title') or ''} (lesson_id {d.get('lesson_id') or ''})\n\n{texto}\n")
            break
    return f"# {libro}\n\n" + "\n".join(partes), len(partes)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.guion_para_revision", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos tal como están en cola_youtube.txt (por defecto, toda la cola).")
    ap.add_argument("--salida", required=True, help="Carpeta donde dejar un .md por libro.")
    args = ap.parse_args(argv)
    destino = Path(args.salida)
    destino.mkdir(parents=True, exist_ok=True)
    for libro, piezas in C.pendientes(10**6, cola=args.libros or C.libros_en_cola(), filas=[], retenidas={}):
        texto, n = guion_de(libro, piezas)
        nombre = "".join(c if c.isalnum() else "-" for c in libro.lower())[:60].strip("-")
        (destino / f"{nombre}.md").write_text(texto, encoding="utf-8")
        print(f"{libro[:50]:50}  {n} de {len(piezas)} piezas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
