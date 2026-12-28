"""Escribe el guion que va a salir de cada libro para dárselo a un revisor de hechos independiente.

    python -m tools.video.guion_para_revision --salida docs/auditoria/2027-01-10-lote "Decisive" "Range"
    python -m tools.video.guion_para_revision --salida CARPETA --pendientes        # solo lo que no está al día, de toda la cola

Sale de la biblioteca de hoy, sin renderizar nada: las mismas piezas y frases que irían al vídeo. Por cada libro deja

  - `<libro>.md`: lo que lee el revisor. Lo que se oye y, aparte, lo que solo se ve en pantalla. Con `--pendientes`, las
    frases que faltan por revisar van marcadas con «▶».
  - `<libro>.guion.json`: las mismas frases con su huella. El informe copia esa huella (`huella_guion`) y los dos se
    guardan juntos en `docs/auditoria/<lote>/`: así se sabe siempre qué texto exacto se revisó (`revision.py`).

El encargo para el revisor está en `tools/video/REVISION-HECHOS.md`.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from . import cola_youtube as Q
from . import revision as R
from .corpus import Book, load_book


def nombre_de(libro: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in libro.lower())[:60].strip("-")


def guion_de(book: Book, piezas: list[Any], marcadas: dict[str, list[str]] | None = None, quitadas: dict[str, list[str]] | None = None) -> tuple[str, dict[str, Any]]:
    """(el .md, el contenido de `.guion.json`) de esas piezas. `marcadas` y `quitadas`: por pieza, las frases que hay que
    revisar y las que se leyeron la última vez y ya no están."""
    datos: dict[str, dict[str, Any]] = {}
    partes: list[str] = []
    for p in piezas:
        todas = R.material(p, book)
        dichas = {f for s in p.scenes for f in R.frases(s.narration)}
        nuevas = set((marcadas or {}).get(p.key) or [])
        datos[p.key] = {"titulo": p.title, "lesson_id": p.lesson_id, "frases": todas}

        def linea(f: str) -> str:
            return ("▶ " if f in nuevas else "") + f

        texto = "\n".join(linea(f) for f in todas if f in dichas)
        vistas = [linea(f) for f in todas if f not in dichas]
        partes.append(f"## {p.key} — {p.title} (lesson_id {p.lesson_id})\n\n{texto}\n" + ("\nSolo en pantalla (no se oye):\n" + "\n".join(vistas) + "\n" if vistas else ""))
        fuera = (quitadas or {}).get(p.key) or []
        if fuera:
            partes[-1] += "\nEstaba en la última revisión y ya no aparece (¿cambia el sentido de lo que queda?):\n" + "\n".join(f"− {f}" for f in fuera) + "\n"
    huella = R.huella_guion(datos)
    cab = f"# {book.titulo}\n\nAutor: {book.autor or '—'}\nhuella_guion: {huella}\n\n"
    return cab + "\n".join(partes), {"libro": book.titulo, "huella_guion": huella, "piezas": datos}


def escribir(book: Book, destino: Path, solo_pendientes: bool = False, revisa: Any = None) -> int:
    """Escribe los dos archivos de un libro y devuelve cuántas piezas llevan (0: no hay nada que revisar y no escribe)."""
    piezas, marcadas, quitadas = Q.piezas_elegidas(book), None, None
    if solo_pendientes:
        revisa = revisa or Q.revisor()
        # Lo que espera una decisión del dueño (un hallazgo abierto) no se arregla con otra revisión.
        vs = {p.key: revisa(p, book) for p in piezas}
        piezas = [p for p in piezas if vs[p.key].estado in (R.SIN_REVISION, R.TEXTO_CAMBIADO)]
        marcadas = {p.key: vs[p.key].nuevas or (R.material(p, book) if vs[p.key].estado == R.SIN_REVISION else []) for p in piezas}
        quitadas = {p.key: vs[p.key].perdidas for p in piezas}
    if not piezas:
        return 0
    md, datos = guion_de(book, piezas, marcadas, quitadas)
    destino.mkdir(parents=True, exist_ok=True)
    (destino / f"{nombre_de(book.titulo)}.md").write_text(md, encoding="utf-8")
    (destino / f"{nombre_de(book.titulo)}.guion.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return len(piezas)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.guion_para_revision", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos tal como están en cola_youtube.txt (por defecto, toda la cola).")
    ap.add_argument("--salida", required=True, help="Carpeta donde dejar los archivos de cada libro.")
    ap.add_argument("--pendientes", action="store_true", help="Solo las piezas cuyo texto no está al día con un informe, con las frases nuevas marcadas.")
    args = ap.parse_args(argv)
    revisa = Q.revisor() if args.pendientes else None
    for titulo in args.libros or Q.libros_en_cola():
        book = load_book(titulo)
        n = escribir(book, Path(args.salida), args.pendientes, revisa)
        print(f"{book.titulo[:50]:50}  {f'{n} piezas' if n else 'nada que revisar'}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
