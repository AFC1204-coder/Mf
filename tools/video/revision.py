"""¿El texto que va a salir en un vídeo es el que leyó el revisor de hechos? Ata cada informe al contenido exacto.

Antes bastaba con que existiera un informe con el nombre del libro. Ahora cada pieza se compara **frase a frase** con
el guion que se revisó, y solo pasa si:

  1. todas sus frases (lo que se oye y lo que se ve) estaban en un guion revisado de ese libro, o son un cambio que el
     dueño aprobó después del informe (`correcciones-aplicadas.json`), o una fórmula fija declarada en el código;
  2. ninguna frase revisada de esa pieza ha desaparecido de la biblioteca (quitar un «no» también es cambiar), y
  3. ningún hallazgo del informe sigue tal cual en el guion sin una decisión anotada (`decisiones-hechos.csv`).

Un informe nuevo vale si lleva la huella del guion que se le dio (`huella_guion`), que se archiva a su lado
(`<libro>.guion.json`, lo escribe `guion_para_revision`). Los informes anteriores a diciembre de 2026 no llevan huella:
valen solo los de la lista cerrada `docs/auditoria/huellas-antiguas.json`, y con las mismas tres condiciones.

    python -m tools.video.revision "Drive" "Range"     # qué está al día y qué no, con sus frases
    python -m tools.video.revision                      # toda la cola
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterable

from . import compartir as K
from . import text as T
from .corpus import Book

RAIZ = Path(__file__).resolve().parent
REPO = RAIZ.parent.parent
AUDITORIA = REPO / "docs" / "auditoria"
ANTIGUAS = "huellas-antiguas.json"  # dentro de AUDITORIA: los informes sin huella que se admiten, y con qué archivos
DECISIONES = RAIZ / "decisiones-hechos.csv"
COLUMNAS_DECISION = ["libro", "frase", "decision", "motivo", "fecha"]
SE_QUEDA = "se queda"  # la única decisión que deja pasar una frase señalada por un informe

AL_DIA, SIN_REVISION, TEXTO_CAMBIADO, HALLAZGO = "al día", "sin revisión", "texto cambiado", "hallazgo abierto"


def sha256_archivo(ruta: Path) -> str:
    h = hashlib.sha256()
    with ruta.open("rb") as fh:
        for trozo in iter(lambda: fh.read(1 << 20), b""):
            h.update(trozo)
    return h.hexdigest()


# ───────────────────────── las frases de una pieza ─────────────────────────


def _plano(texto: str) -> str:
    """Espacios unificados, nada más: una coma o un «no» de diferencia es otra frase."""
    return " ".join((texto or "").split())


def _suelto(texto: str) -> str:
    """Solo palabras, para saber si algo que se ve ya se dice (la pantalla quita puntos y dos puntos)."""
    return re.sub(r"\W+", " ", T.norm(texto or "")).strip()


def _igual(frase: str) -> str:
    """Con qué se compara una frase: tal cual, sin su signo final (una tarjeta enseña la frase sin el punto)."""
    return _plano(frase).rstrip(".:…").rstrip()


def frases(texto: str) -> list[str]:
    """Las frases de un texto, línea a línea (cada línea de un guion archivado es una locución)."""
    return [_plano(f) for linea in (texto or "").split("\n") for f in T.split_sentences(linea) if _plano(f)]


def _fijas() -> set[str]:
    """Fórmulas y rótulos sin huecos: los declara el código y no dicen nada del libro."""
    return {_plano(v) for v in [*K.FORMULAS.values(), *K.ROTULOS.values()] if "{" not in v}


def material(pieza: K.Pieza, book: Book | None = None) -> list[str]:
    """Todo lo que la pieza afirma, sin repetir y en orden: lo que se oye y, si algo se ve sin decirse, también
    (el pie de un esquema, por ejemplo). Fuera quedan los rótulos fijos, el tema (el título recortado de la lección)
    y las etiquetas de tema («gestión»), que no afirman nada."""
    from .lint import _CLAVES_ROTULO, _textos_de_vista

    salida = [f for s in pieza.scenes for f in frases(s.narration)]
    dicho = f" {_suelto(' '.join(salida))} "
    vistas = [s.view for s in pieza.scenes] + [b.patch for s in pieza.scenes for b in s.beats] + [pieza.portada]
    vistos = [t for v in vistas for clave, t in _textos_de_vista(v) if clave not in _CLAVES_ROTULO and clave not in ("said", "eje", "tema")]
    etiquetas = {_suelto(e) for le in (book.lessons if book else []) for e in le.etiquetas}
    for t in vistos:
        for f in frases(t.rstrip("…")):
            s = _suelto(f)
            if s and s not in dicho and s not in etiquetas:
                salida.append(f)
                dicho += f"{s} "
    return list(dict.fromkeys(salida))


def huella_guion(piezas: dict[str, dict[str, Any]]) -> str:
    """Huella de un guion para revisar: la de sus piezas y sus frases, en orden."""
    raw = json.dumps({k: v["frases"] for k, v in sorted(piezas.items())}, ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]


# ───────────────────────── lo revisado ─────────────────────────


@dataclass
class Revision:
    """Un informe válido con el guion que leyó el revisor."""

    libro: str
    lote: str
    piezas: dict[str, list[str]]  # pieza → frases revisadas
    hallazgos: list[dict[str, Any]] = field(default_factory=list)
    aprobadas: set[str] = field(default_factory=set)  # frases nuevas de los cambios que aprobó el dueño
    retiradas: set[str] = field(default_factory=set)  # frases que esos cambios quitaron
    base: str = "huella"  # huella · guion archivado · guion reconstruido


@dataclass
class Veredicto:
    estado: str
    motivo: str = ""
    nuevas: list[str] = field(default_factory=list)
    perdidas: list[str] = field(default_factory=list)
    base: str = ""

    @property
    def ok(self) -> bool:
        return self.estado == AL_DIA


def clave_libro(texto: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", T.norm(texto)).strip()


def _json(ruta: Path) -> Any:
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def informe_valido(d: Any) -> bool:
    """Un informe de verdad dice de qué libro es, qué se comprobó y trae su lista de hallazgos (aunque esté vacía)."""
    return (
        isinstance(d, dict) and bool(str(d.get("libro") or "").strip()) and bool(str(d.get("comprobado") or "").strip())
        and isinstance(d.get("hallazgos"), list)
        and all(isinstance(h, dict) and str(h.get("frase") or "").strip() and h.get("severidad") in ("ERROR", "DUDA") for h in d["hallazgos"])
    )


def leer_md(texto: str) -> dict[str, list[str]]:
    """Un guion archivado en .md («## pieza — título (lesson_id …)» y sus locuciones) → pieza → frases."""
    piezas: dict[str, list[str]] = {}
    for bloque in re.split(r"(?m)^## ", texto)[1:]:
        cabecera, _, cuerpo = bloque.partition("\n")
        clave, _, titulo = cabecera.partition(" — ")
        piezas[clave.strip()] = list(dict.fromkeys([*frases(cuerpo), *frases(re.sub(r"\s*\(lesson_id .*\)\s*$", "", titulo))]))
    return piezas


def _sin_comillas(v: Any) -> str:
    t = str(v)
    return t[1:-1] if len(t) > 1 and t[0] == t[-1] == '"' else t


def aplicar_correcciones(piezas: dict[str, list[str]], correcciones: Iterable[dict[str, Any]]) -> tuple[set[str], set[str]]:
    """(frases aprobadas, frases retiradas) que resultan de los cambios que aprobó el dueño tras el informe.

    Solo cuentan las frases que el cambio toca: el resto del campo no se da por revisado por venir en el registro."""
    aprobadas: set[str] = set()
    retiradas: set[str] = set()
    trozos: list[tuple[str, str]] = []
    for c in correcciones:
        if c.get("cambios") or c.get("sustituciones"):
            trozos += [(_sin_comillas(a), _sin_comillas(b)) for a, b in c.get("cambios") or []]
            trozos += [(str(x.get("antes") or ""), str(x.get("despues") or "")) for x in c.get("sustituciones") or []]
            continue
        antes, despues = c.get("antes"), c.get("despues", c.get("ahora")) or ""  # sin «después»: el campo se vació
        if isinstance(antes, list) and isinstance(despues, list):  # detalles: [{"titulo", "cuerpo"}]
            antes, despues = ("\n".join(str(v) for x in o if isinstance(x, dict) for v in (x.get("titulo"), x.get("cuerpo")) if v) for o in (antes, despues))
        if not isinstance(antes, str) or not isinstance(despues, str):
            continue
        a, d = set(frases(antes.replace("\n\n", "\n"))), set(frases(despues.replace("\n\n", "\n")))
        aprobadas |= d - a
        retiradas |= a - d
    # Cambios anotados por trozos: se rehacen sobre el guion revisado de cada pieza (un trozo puede abarcar dos frases).
    for fs in piezas.values():
        antes_t = despues_t = " ".join(fs)
        for a, b in trozos:
            if a:
                despues_t = despues_t.replace(_plano(a), _plano(b))
        if despues_t != antes_t:
            v, n = set(frases(antes_t)), set(frases(despues_t))
            aprobadas |= n - v
            retiradas |= v - n
    return aprobadas, retiradas


def leer_revisiones(auditoria: Path = AUDITORIA) -> dict[str, list[Revision]]:
    """Todos los informes que valen, por libro y del más antiguo al más nuevo. Lo que no cuadra no entra."""
    out: dict[str, list[Revision]] = {}
    if not auditoria.is_dir():
        return out
    antiguas = _json(auditoria / ANTIGUAS)
    antiguas = antiguas if isinstance(antiguas, dict) else {}
    for ruta in sorted(auditoria.glob("*/*.informe.json")):
        d = _json(ruta)
        if not informe_valido(d):
            continue
        lote = ruta.parent.name
        rel = ruta.relative_to(auditoria).as_posix()
        guion = ruta.with_name(ruta.name.replace(".informe.json", ".guion.json"))
        g = _json(guion)
        if d.get("huella_guion"):
            # Informe nuevo: lleva la huella del guion que leyó, y el guion archivado a su lado da esa misma huella.
            piezas = g.get("piezas") if isinstance(g, dict) else None
            if not isinstance(piezas, dict) or huella_guion(piezas) != d["huella_guion"]:
                continue
            rev = Revision(str(g.get("libro") or d["libro"]), lote, {k: list(v["frases"]) for k, v in piezas.items()}, d["hallazgos"])
        else:
            a = antiguas.get(rel)
            if not isinstance(a, dict) or any(not (auditoria / r).is_file() or sha256_archivo(auditoria / r) != h for r, h in (a.get("archivos") or {"-": ""}).items()):
                continue
            fuente = auditoria / str(a.get("guion") or "")
            if fuente.suffix == ".md":
                piezas_l, base = leer_md(fuente.read_text(encoding="utf-8")), "guion archivado"
            else:
                g = _json(fuente) or {}
                piezas_l, base = {k: list(v["frases"]) for k, v in (g.get("piezas") or {}).items()}, "guion reconstruido"
            rev = Revision(str(a.get("libro") or d["libro"]), lote, piezas_l, d["hallazgos"], base=base)
            if a.get("correcciones"):
                rev.aprobadas, rev.retiradas = aplicar_correcciones(rev.piezas, _json(auditoria / a["correcciones"]) or [])
        out.setdefault(clave_libro(rev.libro), []).append(rev)
    return out


def leer_decisiones(ruta: Path | None = None) -> dict[tuple[str, str], str]:
    """{(libro, frase): decisión} sobre frases que un informe señaló y que el dueño decidió dejar (o no)."""
    ruta = DECISIONES if ruta is None else ruta
    if not ruta.is_file():
        return {}
    with ruta.open(encoding="utf-8", newline="") as fh:
        return {(clave_libro(f["libro"]), _suelto(f["frase"])): (f.get("decision") or "").strip().lower() for f in csv.DictReader(fh) if f.get("libro") and f.get("frase")}


# ───────────────────────── el veredicto ─────────────────────────


def _texto_del_libro(book: Book) -> str:
    """Todo el texto vigente del libro, para saber si una frase revisada sigue existiendo."""
    trozos: list[str] = [book.titulo, book.autor, book.descripcion]

    def anda(o: Any) -> None:
        if isinstance(o, str):
            trozos.append(o)
        elif isinstance(o, dict):
            for v in o.values():
                anda(v)
        elif isinstance(o, list):
            for v in o:
                anda(v)

    for le in book.lessons:
        anda([le.titulo, le.cuerpo, le.idea_clave, le.cita_memorable, le.autocorreccion, le.aplicacion_practica, le.conexion_cruzada, le.autores_relacionados, le.detalles, le.diagramas])
        for q in le.preguntas:
            anda([q.texto, q.opciones, q.explicacion])
    anda(book.mapa)
    return " ".join(_suelto(t) for t in trozos)


def _senalada(hallazgo: str, guion: str) -> bool:
    """¿Sigue en el guion la frase que señaló el informe? Basta con que quede entero uno de sus tramos largos."""
    tramos = [_suelto(t) for t in re.split(r"…|\.\.\.|\[|\]| / ", hallazgo)]
    return any(t and (len(t.split()) >= 4 or len(tramos) == 1) and f" {t} " in guion for t in tramos)


def veredicto(pieza: K.Pieza, book: Book, revisiones: dict[str, list[Revision]], decisiones: dict[tuple[str, str], str] | None = None) -> Veredicto:
    """¿Se puede dar por revisada esta pieza tal como va a salir?"""
    libro = clave_libro(book.titulo)
    revs = revisiones.get(libro) or []
    if not revs:
        return Veredicto(SIN_REVISION, "no hay ningún informe válido de este libro")
    hay = material(pieza, book)
    fijas = _fijas()
    revisado = {_igual(f) for r in revs for f in [*(x for fs in r.piezas.values() for x in fs), *r.aprobadas]}
    revisado |= {_igual(f) for f in frases(book.titulo)}  # el título del libro es lo que identifica al informe
    nuevas = [f for f in hay if _igual(f) not in revisado and f not in fijas]
    ultima = next((r for r in reversed(revs) if pieza.key in r.piezas), None)
    perdidas: list[str] = []
    if ultima is not None:
        vigente = f" {_texto_del_libro(book)} "
        dicho = f" {_suelto(' '.join(hay))} "
        aprobado = set().union(*(r.retiradas for r in revs))
        # Las fórmulas con huecos («Del libro X, de Y.») no están en la biblioteca: si faltan, es que cambió el formato.
        perdidas = [f for f in ultima.piezas[pieza.key] if f not in aprobado and f not in fijas and not _es_formula(f) and f" {_suelto(f)} " not in vigente and f" {_suelto(f)} " not in dicho]
    base = " y ".join(dict.fromkeys(r.base for r in revs))
    if nuevas or perdidas:
        partes = ([f"{len(nuevas)} frases sin revisar"] if nuevas else []) + ([f"{len(perdidas)} frases revisadas que ya no están"] if perdidas else [])
        return Veredicto(TEXTO_CAMBIADO, "; ".join(partes), nuevas, perdidas, base)
    guion = f" {_suelto(' '.join(hay))} "
    decisiones = leer_decisiones() if decisiones is None else decisiones
    abiertos = [h for r in revs for h in r.hallazgos if _senalada(str(h["frase"]), guion) and decisiones.get((libro, _suelto(str(h["frase"])))) != SE_QUEDA]
    if abiertos:
        n_err = sum(h["severidad"] == "ERROR" for h in abiertos)
        return Veredicto(HALLAZGO, f"{len(abiertos)} hallazgos del informe siguen en el guion ({n_err} de tipo ERROR)", [str(h["frase"]) for h in abiertos], [], base)
    return Veredicto(AL_DIA, base=base)


def _es_formula(frase: str) -> bool:
    """¿Es una fórmula fija con sus huecos rellenos («En una imagen: …», «Del libro …, de …»)?"""
    for v in K.FORMULAS.values():
        if "{" in v and re.fullmatch(re.sub(r"\\\{\w+\\\}", ".+", re.escape(v)), frase):
            return True
    return False


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.revision", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Títulos (por defecto, toda la cola de YouTube).")
    ap.add_argument("--frases", action="store_true", help="Enseña las frases que impiden dar cada pieza por revisada.")
    ap.add_argument("--json", help="Guarda además el resultado en este archivo.")
    args = ap.parse_args(argv)
    from . import cola_youtube as Q
    from .corpus import load_book

    revs, decisiones = leer_revisiones(), leer_decisiones()
    cuenta: dict[str, int] = {}
    todo: list[dict[str, Any]] = []
    for titulo in args.libros or Q.libros_en_cola():
        book = load_book(titulo)
        print(f"\n{book.titulo}")
        for p in Q.piezas_elegidas(book):
            v = veredicto(p, book, revs, decisiones)
            cuenta[v.estado] = cuenta.get(v.estado, 0) + 1
            todo.append({"libro": book.titulo, "pieza": p.key, "estado": v.estado, "motivo": v.motivo, "base": v.base, "nuevas": v.nuevas, "perdidas": v.perdidas})
            print(f"  {'✓' if v.ok else '✗'} {p.key[:52]:52} {v.estado}{': ' + v.motivo if v.motivo else ''}")
            if args.frases:
                for signo, fs in (("+", v.nuevas), ("-", v.perdidas)):
                    for f in fs:
                        print(f"        {signo} {f[:200]}")
    if args.json:
        Path(args.json).write_text(json.dumps(todo, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("\n" + " · ".join(f"{n} {e}" for e, n in sorted(cuenta.items())))
    return 0 if set(cuenta) <= {AL_DIA} else 1


if __name__ == "__main__":
    sys.exit(main())
