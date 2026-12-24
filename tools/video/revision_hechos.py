"""¿El guion que se va a publicar es el que revisó el revisor de hechos? Lo comprueba frase a frase.

Que exista un informe con el nombre del libro no basta: si la lección cambió después, el informe habla de otro texto.
Aquí cada frase de la biblioteca que dice la voz tiene que estar en el guion que se archivó con el informe
(`docs/auditoria/<lote>/<libro>.md`) o en una corrección aplicada después con el visto bueno del dueño
(`correcciones-aplicadas.json`). Las fórmulas fijas del código no necesitan revisión.

    python -m tools.video.revision_hechos            # estado de cada libro de la cola
    python -m tools.video.revision_hechos "Drive"

Estados de una pieza: `vigente` · `cambiada` (hay frases que nadie ha revisado) · `sin-texto` (hay informe, pero no se
guardó el guion que leyó el revisor: no se puede demostrar nada) · `sin-informe` · `con-error` (todavía dice, tal cual, una frase
que el informe marcó como ERROR).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterable

RAIZ = Path(__file__).resolve().parents[2]
AUDITORIA = RAIZ / "docs" / "auditoria"
VIGENTE, CAMBIADA, SIN_TEXTO, SIN_INFORME, CON_ERROR = "vigente", "cambiada", "sin-texto", "sin-informe", "con-error"
MOTIVOS = {
    CAMBIADA: "tiene frases que han cambiado desde la revisión de hechos",
    SIN_TEXTO: "su informe de hechos no guarda el texto que se revisó",
    CON_ERROR: "aún dice una frase que el revisor marcó como ERROR",
    SIN_INFORME: "no tiene informe de revisión de hechos",
}


def clave(texto: str) -> str:
    """Para comparar títulos con nombres de fichero."""
    return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKD", texto.lower()).encode("ascii", "ignore").decode()).strip()


def normal(texto: str) -> str:
    """Solo las palabras, con sus tildes y cifras: ignora mayúsculas, puntuación y espacios, nada más.
    Las tildes cuentan («práctico» no es «practicó») y el signo y los decimales también («−3,5» no es «35»)."""
    t = unicodedata.normalize("NFC", texto.lower()).replace("−", "-")
    return " ".join(re.findall(r"(?:(?<!\w)-)?\d+(?:[.,:/]\d+)*%?|[^\W\d_]+|%", t))


def frases(texto: str) -> list[str]:
    """Una frase por elemento. Cortar de más es inocuo: cada trozo tiene que aparecer igualmente en lo revisado."""
    return [f.strip() for f in re.split(r"(?<=[.!?…])\s+|\n+", texto) if normal(f)]


def _es_de(nombre: str, titulo: str) -> bool:
    """¿El fichero (cuyo nombre puede ir recortado) es de ese libro?"""
    i, k = clave(nombre), clave(titulo)
    return bool(i) and (k == i or (len(i) >= 12 and k.startswith(i)) or i.startswith(k + " "))


def _textos(valor: Any) -> Iterable[str]:
    if isinstance(valor, str):
        yield valor
    elif isinstance(valor, dict):
        for v in valor.values():
            yield from _textos(v)
    elif isinstance(valor, list):
        for v in valor:
            yield from _textos(v)


def _pares(cambio: dict[str, Any]) -> list[tuple[str, str]]:
    """Los trozos sustituidos dentro de un campo: [(antes, ahora)]."""
    out = []
    for c in cambio.get("cambios") or []:
        par = (c.get("antes"), c.get("ahora") or c.get("despues") or "") if isinstance(c, dict) else tuple(c) if isinstance(c, list) and len(c) == 2 else ()
        if len(par) == 2 and all(isinstance(x, str) for x in par) and par[0]:
            out.append(par)
    return out


def _corregido(cambio: dict[str, Any]) -> Iterable[str]:
    """El texto nuevo de una corrección aplicada, en cualquiera de las formas en que se han ido guardando."""
    for k in ("ahora", "despues"):
        yield from _textos(cambio.get(k))
    for _, nuevo in _pares(cambio):
        yield nuevo


@dataclass
class Revisado:
    """Lo que se sabe de la revisión de un libro."""
    informes: list[Path] = field(default_factory=list)
    guiones: list[str] = field(default_factory=list)  # guion archivado, normalizado
    errores: list[str] = field(default_factory=list)  # frases marcadas como ERROR, normalizadas
    correcciones: dict[str, list[str]] = field(default_factory=dict)  # id de lección → textos nuevos, normalizados

    def cubre(self, frase: str, leccion: str = "") -> bool:
        f = f" {normal(frase)} "
        propias = self.correcciones.get(leccion, []) if leccion else [t for ts in self.correcciones.values() for t in ts]
        return any(f in t for t in self.guiones) or any(f in t for t in propias)


def revisado(titulo: str, lecciones: Iterable[str] = (), auditoria: Path = AUDITORIA, preguntas: dict[str, str] | None = None) -> Revisado:
    """`preguntas`: id de cada pregunta → id de su lección (sus correcciones se guardan con el id de la pregunta)."""
    r = Revisado()
    r.informes = [f for f in sorted(auditoria.glob("*/*.informe.json")) if _es_de(f.name.split(".")[0], titulo)]
    mias = set(lecciones)
    pares: list[tuple[str, str]] = []
    for f in sorted(auditoria.glob("*/correcciones-aplicadas.json")):
        for c in json.loads(f.read_text(encoding="utf-8")):
            leccion = (preguntas or {}).get(c.get("id"), "") if c.get("tabla") == "preguntas" else c.get("id")
            if leccion in mias:
                pares += _pares(c)
                r.correcciones.setdefault(leccion, []).extend(f" {normal(l)} " for t in _corregido(c) for l in t.splitlines() if normal(l))
    for inf in r.informes:
        hallazgos = json.loads(inf.read_text(encoding="utf-8")).get("hallazgos") or []
        r.errores += [f" {normal(h['frase'])} " for h in hallazgos if h.get("severidad") == "ERROR" and len(normal(h.get("frase") or "").split()) >= 5]
        md = inf.with_name(inf.name.removesuffix(".informe.json").removesuffix(".md") + ".md")
        if not md.is_file():
            continue
        crudo = md.read_text(encoding="utf-8")
        corregido = crudo
        for antes, ahora in pares:
            corregido = corregido.replace(antes, ahora)
        # Por líneas: una frase no puede «aparecer» a caballo entre dos párrafos distintos. Donde hubo una corrección
        # vale el texto corregido, no el que el revisor señaló.
        r.guiones += [f" {normal(l)} " for l in corregido.splitlines() if normal(l)]
    return r


def frases_de_pieza(pieza: Any) -> list[str]:
    """Las frases de la biblioteca que dice la voz (sin las fórmulas fijas, que no afirman nada del libro).
    `pieza`: la del plan o el `script.json` ya leído de una renderizada."""
    escenas = pieza["scenes"] if isinstance(pieza, dict) else pieza.scenes
    partes = [(p["text"], p["origin"]) if isinstance(p, dict) else (p.text, p.origin) for s in escenas for p in (s["parts"] if isinstance(s, dict) else s.parts)]
    return [f for texto, origen in partes if not origen.startswith("plantilla") for f in frases(texto)]


def estado(pieza: Any, r: Revisado) -> tuple[str, list[str]]:
    """(estado, frases sin revisar) de una pieza."""
    if not r.informes:
        return SIN_INFORME, []
    dicho = " " + " ".join(normal(f) for f in frases_de_pieza(pieza)) + " "
    vivos = [e.strip() for e in dict.fromkeys(r.errores) if e in dicho]
    if vivos:
        return CON_ERROR, vivos
    if not r.guiones:
        return SIN_TEXTO, []
    leccion = pieza.get("lesson_id") if isinstance(pieza, dict) else pieza.lesson_id
    nuevas = [f for f in dict.fromkeys(frases_de_pieza(pieza)) if not r.cubre(f, leccion or "")]
    return (CAMBIADA, nuevas) if nuevas else (VIGENTE, [])


def de_libro(book: Any, piezas: list[Any], auditoria: Path = AUDITORIA) -> dict[str, tuple[str, list[str]]]:
    """Clave de cada pieza → (estado, frases sin revisar)."""
    r = revisado(book.titulo, [l.id for l in book.lessons], auditoria, {q.id: l.id for l in book.lessons for q in l.preguntas})
    return {p.key: estado(p, r) for p in piezas}


def main(argv: list[str] | None = None) -> int:
    from concurrent.futures import ThreadPoolExecutor

    from . import cli as C
    from . import cola_youtube as Q
    from . import compartir as K
    from .corpus import load_book

    ap = argparse.ArgumentParser(prog="python -m tools.video.revision_hechos", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos (por defecto, los de la cola).")
    ap.add_argument("--frases", action="store_true", help="Enseña las frases sin revisar.")
    args = ap.parse_args(argv)
    cuenta: dict[str, int] = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for book in pool.map(load_book, args.libros or Q.libros_en_cola()):
            piezas = C.piezas_seleccionadas(book, K.plan_libro(book, tuple(C.SELECCION_TIPOS.split(","))).piezas)
            for k, (e, nuevas) in de_libro(book, piezas).items():
                cuenta[e] = cuenta.get(e, 0) + 1
                if e != VIGENTE:
                    print(f"✗ {book.titulo[:40]:40} {k[:40]:40} {e}{f' · {len(nuevas)} frases' if nuevas else ''}")
                    if args.frases:
                        for f in nuevas:
                            print(f"      «{f}»")
    print(" · ".join(f"{n} {e}" for e, n in sorted(cuenta.items())))
    return 0 if set(cuenta) <= {VIGENTE} else 1


if __name__ == "__main__":
    sys.exit(main())
