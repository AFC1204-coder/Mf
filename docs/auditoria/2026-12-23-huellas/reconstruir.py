"""Reconstruye el guion que leyó el revisor el 4 y el 5 de diciembre de 2026, cuando aún no se archivaba.

Se ejecuta el generador **tal como estaba en ese commit** (con sus esquemas y mapas) sobre las lecciones de hoy, y se
quitan las frases de toda lección o pregunta cuya fila cambió después (`modificadas.json`): lo que queda es texto que
estaba igual el día del informe. Uso, desde la raíz de una copia del repositorio en ese commit:

    git worktree add /tmp/wt 339ab27 && cd /tmp/wt && python RUTA/reconstruir.py SALIDA.json "Título" …
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from tools.video import cli as C  # noqa: E402
from tools.video import compartir as K  # noqa: E402
from tools.video import text as T  # noqa: E402
from tools.video.corpus import load_book  # noqa: E402

mod = json.loads((Path(__file__).parent / "modificadas.json").read_text(encoding="utf-8"))
ids = {x.split(":")[0] for k in ("lecciones", "preguntas") for x in mod[k].split()}
suelto = lambda t: re.sub(r"\W+", " ", T.norm(t or "")).strip()  # noqa: E731


def textos(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from textos(v)
    elif isinstance(o, (list, tuple)):
        for v in o:
            yield from textos(v)


def de(le, preguntas):
    return " | ".join(suelto(t) for t in textos([le.titulo, le.cuerpo, le.idea_clave, le.cita_memorable, le.autocorreccion, le.aplicacion_practica, le.conexion_cruzada, le.detalles, [[q.texto, q.opciones, q.explicacion] for q in preguntas]]))


salida = {}
for titulo in sys.argv[2:]:
    book = load_book(titulo)
    seguro = " | ".join(de(le, [q for q in le.preguntas if q.id not in ids]) for le in book.lessons if le.id not in ids)
    dudoso = " | ".join(de(le, le.preguntas) if le.id in ids else de(le, [q for q in le.preguntas if q.id in ids]) for le in book.lessons)
    piezas = {}
    for p in C.piezas_seleccionadas(book, K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(","))).piezas):
        lineas = [f for s in p.scenes for f in T.split_sentences(s.narration)]
        piezas[p.key] = {"leccion_id": p.lesson_id, "frases": [f for f in dict.fromkeys(lineas) if suelto(f) not in dudoso or suelto(f) in seguro]}
    salida[book.titulo] = {"libro": book.titulo, "libro_id": book.id, "base": "reconstruido", "piezas": piezas}
    print(book.titulo, len(piezas))
Path(sys.argv[1]).write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
