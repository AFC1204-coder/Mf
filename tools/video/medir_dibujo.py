"""Cuánto cuenta el dibujo y cuánto el texto, en las piezas elegidas (goals 11 y 13 de GOALS.md). No renderiza nada.

    python -m tools.video.medir_dibujo ["Título" …]      (sin títulos: los libros con vídeo registrado)

Por tipo de pieza, el porcentaje de palabras dichas con: un esquema, una lista o una cifra en grande; una ruta; el emblema del
momento; o sin dibujo. Y cuántas empiezan con el esquema a la vista desde el primer segundo y lo llevan en la miniatura.
"""

from __future__ import annotations

import sys
from collections import Counter

from . import cli as C
from . import compartir as K
from . import compartir_frames as CF
from . import text as T
from .frames import scene_states


def clase(kind: str, vista: dict) -> str:
    """Qué dibujo lleva una vista: «esquema», «ruta», «emblema», «panel» (el repaso entero) o «sin dibujo»."""
    d = CF.datos_escena(kind, vista)
    if not d:
        return "panel" if kind == "c-figura" else "sin dibujo"
    return d["patron"] if d["patron"] in ("ruta", "emblema", "vineta") else "esquema"


def medir(piezas: list[K.Pieza]) -> dict[str, Counter]:
    out: dict[str, Counter] = {}
    for p in piezas:
        c = out.setdefault(p.tipo, Counter())
        c["piezas"] += 1
        c["abre con esquema"] += clase(p.scenes[0].kind, p.scenes[0].view) == "esquema"
        c["miniatura con esquema"] += bool(p.portada.get("fig"))
        for i, s in enumerate(p.scenes):
            total = T.n_words(s.narration)
            if not total:
                continue
            estados = scene_states(s, i)
            # Cada estado dura desde su palabra hasta la del siguiente.
            desde = [st.at_word or 0 for st in estados] + [total]
            for st, a, b in zip(estados, desde, desde[1:]):
                c[clase(s.kind, st.view)] += max(0, b - a)
    return out


def main(titulos: list[str]) -> int:
    from . import publicados as P
    from .corpus import list_book_rows, load_book, load_book_by_row

    if titulos:
        libros = [load_book(t) for t in titulos]
    else:
        slugs = {f["libro"] for f in P.leer_csv(C.VIDEO_DIR / "publicados.csv")}
        libros = [load_book_by_row(f) for f in list_book_rows() if T.slugify(T.clean(f.get("titulo"))) in slugs]
    piezas: list[K.Pieza] = []
    for book in libros:
        piezas += C.piezas_seleccionadas(book, K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(","))).piezas)
    for tipo, c in medir(piezas).items():
        total = sum(c[k] for k in ("esquema", "vineta", "ruta", "emblema", "panel", "sin dibujo")) or 1
        print(f"{tipo}: {c['piezas']} piezas · abren con el esquema {c['abre con esquema']} · miniatura con esquema {c['miniatura con esquema']}")
        print("   palabras dichas con " + " · ".join(f"{k} {c[k] / total:.0%}" for k in ("esquema", "vineta", "ruta", "emblema", "panel", "sin dibujo")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
