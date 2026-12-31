"""Revisa cómo quedan los fotogramas de un libro sin generar voz ni vídeo: texto tapado, recortado, desbordado o pequeño.

    python -m tools.video.revisar_visual "Drive" "Fluir"        # esos libros
    python -m tools.video.revisar_visual --registrados          # todos los que tienen piezas en publicados.csv

Abre cada fotograma en Chrome y lee lo que la propia página mide de sí misma (`revisar` en assets/compartir.js), en el
formato en que se publica cada pieza: las largas en 16:9 y el resto en 9:16. Son unas 40 páginas por segundo, así que
sirve para comprobar un cambio de diseño en decenas de libros antes de renderizar uno solo.
Sale con error si alguna pieza tiene un defecto grave. El render aplica la misma medida y no saca esas piezas.
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from . import cli as C
from . import compartir as K
from . import compartir_frames as CF
from . import publicados as P
from . import text as T
from .cdp import capture_pages
from .corpus import Book, list_book_rows, load_book, load_book_by_row
from .frames import find_chrome


def aspecto_de(pieza: K.Pieza) -> str:
    """El formato en que se publica: las largas, en horizontal (ver `publicados.HORIZONTALES`)."""
    return "16:9" if pieza.tipo in P.HORIZONTALES else "9:16"


def resumir(revisiones: list[dict[str, Any]]) -> dict[str, Any]:
    """De las medidas de cada fotograma al resumen de una pieza."""
    malas = [r for r in revisiones if r.get("graves")]
    letras = [r["letra"] for r in revisiones if r.get("letra")]
    ejemplos: list[str] = []
    for r in malas:
        ejemplos += [g for g in r["graves"] if g not in ejemplos]
    con = [r["reparto"] for r in revisiones if r.get("reparto")]
    return {
        "con_esquema": len(con), "descompensados": sum(1 for x in con if 1 - x["abajo"] - x["arriba"] > 0.3), "vacio_medio": round(sum(1 - x["abajo"] + x["arriba"] for x in con) / len(con), 3) if con else None,
        "fotogramas": len(revisiones), "defectuosos": len(malas), "ejemplos": ejemplos[:3],
        "letra_min": round(min(letras), 1) if letras else None,
        "letra_en": min((r for r in revisiones if r.get("letra")), key=lambda r: r["letra"], default={}).get("letraEn"),
        "letra_pequena": sum(1 for r in revisiones if r.get("letra") and r["letra"] < r.get("minimo", 30) - 0.05),
    }


def paginas_de(p: K.Pieza, aspecto: str, motivo: int, rapida: bool = False) -> dict[str, int]:
    """Los fotogramas distintos de una pieza y su miniatura, cada uno con el número de su dibujo (el mismo mientras una escena enseña el mismo; -1, la miniatura). `rapida`: de cada página de texto, solo cuando ya está entera."""
    estados, docs = CF.pieza_pages(p, aspecto, motivo)
    numeros: dict[str, int] = {}
    dibujo = []  # cambiar de un dibujo a otro no es que un dibujo salte
    for e in estados:
        datos = CF.datos_escena(p.scenes[e.scene_index].kind, e.view) or {}
        clave = json.dumps([e.scene_index, {k: v for k, v in datos.items() if k != "ev"}], ensure_ascii=False, sort_keys=True)
        dibujo.append(numeros.setdefault(clave, len(numeros)))
    if rapida:
        pares = [(d, dibujo[i]) for i, d in enumerate(docs) if p.scenes[estados[i].scene_index].kind != "c-frase" or i + 1 == len(docs)
                or (estados[i + 1].scene_index, estados[i + 1].view.get("page")) != (estados[i].scene_index, estados[i].view.get("page"))]
    else:
        pares = list(zip(docs, dibujo))
    salida: dict[str, int] = {}
    for d, n in [*pares, (CF.portada_html(p, aspecto, motivo), -1)]:
        salida.setdefault(d, n)
    return salida


def saltos(escenas: list[int], revisiones: list[dict[str, Any]], minimo: int = 12) -> int:
    """Cuántas veces el dibujo se mueve de sitio entre dos fotogramas seguidos con el mismo dibujo.

    Los que se filman (`dibujo`) se graban una vez por escena, siempre en el mismo recorte: un salto ahí se vería doble."""
    donde = lambda r: r["dibujo"] if r.get("dibujo") is not None else (r.get("reparto") or {}).get("esquema")  # noqa: E731
    pares = zip(zip(escenas, revisiones), zip(escenas[1:], revisiones[1:]))
    return sum(1 for (e1, a), (e2, b) in pares if e1 == e2 and donde(a) is not None and donde(b) is not None and abs(donde(a) - donde(b)) > minimo)


def revisar_libro(book: Book, chrome: str, workers: int = 4, rapida: bool = False) -> list[dict[str, Any]]:
    """Una fila por pieza elegida del libro, con su resumen."""
    piezas = C.piezas_seleccionadas(book, K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(","))).piezas)
    motivo = K.motivo_libro(book)
    filas: list[dict[str, Any]] = []
    with tempfile.TemporaryDirectory(prefix="vf-revision-") as tmp:
        for aspecto in dict.fromkeys(aspecto_de(p) for p in piezas):
            trabajos: list[tuple[Path, Path | None]] = []
            de: dict[str, list[Path]] = {}
            escenas: dict[str, list[int]] = {}
            for p in (x for x in piezas if aspecto_de(x) == aspecto):
                for i, (doc, escena) in enumerate(paginas_de(p, aspecto, motivo, rapida).items()):
                    f = Path(tmp) / f"{aspecto.replace(':', 'x')}-{p.key}-{i}.html"
                    f.write_text(doc, encoding="utf-8")
                    trabajos.append((f, None))
                    de.setdefault(p.key, []).append(f)
                    escenas.setdefault(p.key, []).append(escena)
            medidas = capture_pages(chrome, trabajos, *K.ASPECTOS[aspecto], workers=workers)
            for clave, ficheros in de.items():
                revs = [medidas.get(f, {"graves": ["sin medir"]}) for f in ficheros]
                filas.append({"libro": book.slug, "pieza": clave, "aspecto": aspecto, **resumir(revs), "saltos": saltos(escenas[clave], revs)})
    return filas


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.revisar_visual", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos o ids.")
    ap.add_argument("--registrados", action="store_true", help="Todos los libros con piezas en publicados.csv.")
    ap.add_argument("--json", help="Guarda además el detalle por pieza en este fichero.")
    ap.add_argument("--rapida", action="store_true", help="De cada página de texto, solo el fotograma con el texto entero (la cuarta parte de páginas).")
    args = ap.parse_args(argv)
    if args.registrados:
        slugs = {f["libro"] for f in P.leer_csv(C.VIDEO_DIR / "publicados.csv")}
        filas_libro = [f for f in list_book_rows() if T.slugify(T.clean(f.get("titulo"))) in slugs]
        carga = lambda f: load_book_by_row(f)  # noqa: E731
    elif args.libros:
        filas_libro, carga = args.libros, load_book
    else:
        ap.error("indica algún libro o --registrados")
    chrome = find_chrome()
    todo: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=4) as pool:  # la red, por delante de Chrome
        for book in pool.map(carga, filas_libro):
            filas = revisar_libro(book, chrome, rapida=args.rapida)
            todo += filas
            malas = [f for f in filas if f["defectuosos"]]
            print(f"{'✗' if malas else '✓'} {book.titulo[:50]:50} {len(filas)} piezas · {sum(f['fotogramas'] for f in filas)} fotogramas · {sum(f['defectuosos'] for f in filas)} con defecto", flush=True)
            for f in malas:
                print(f"      {f['pieza'][:40]} ({f['aspecto']}): {f['defectuosos']} · {f['ejemplos'][0]}", flush=True)
    if args.json:
        Path(args.json).write_text(json.dumps(todo, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    con = sum(1 for f in todo if f["defectuosos"])
    n = sum(f["fotogramas"] for f in todo)
    print(f"\n{len(todo)} piezas, {con} con algún defecto grave · {n} fotogramas, {sum(f['defectuosos'] for f in todo)} defectuosos, {sum(f['letra_pequena'] for f in todo)} con letra por debajo de 30 px")
    largos = [f for f in todo if f["aspecto"] == "16:9"]
    print(f"Horizontal con esquema al lado: {sum(f['con_esquema'] for f in largos)} fotogramas, {sum(f['descompensados'] for f in largos)} descompensados (el hueco de abajo pasa al de arriba en un 30 % del alto)")
    print(f"El dibujo cambia de sitio dentro de una escena {sum(f['saltos'] for f in todo)} veces" + "".join(f"\n      {f['libro'][:40]} · {f['pieza'][:40]} ({f['aspecto']}): {f['saltos']}" for f in todo if f["saltos"]))
    return 1 if con else 0


if __name__ == "__main__":
    sys.exit(main())
