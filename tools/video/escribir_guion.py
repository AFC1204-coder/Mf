"""Escribir guiones de dibujos deprisa: una línea por dibujo, y aquí se encuentra dónde empieza cada uno.

  python -m tools.video.escribir_guion "Hábitos Atómicos" habitos.txt     → guiones_visuales/habitos-atomicos.json

El texto lleva «# 3» delante de cada lección y luego, en el orden de la locución, líneas como estas:
  k: la felicidad futura /mute | el presente                 contraste (k/b bifurcación, k/p balanza)
  v: mejorar un 1% cada día /ok,dispara                       curva, con su tono y su forma
  m: un propósito /ok,n=78:78,de=100:78 | dinero /mute,n=16:16   cantidades, cada una con cómo la dice la voz
  g: lo que dices /mute <<no en lo que dices | el contexto    «<<» da las palabras que encienden la pieza, si no son las suyas
  e: un reloj /i=clock | un motor /i=settings | …            icono de Lucide: o lo llevan todas las piezas o ninguna
Un «+» al final alarga el dibujo a las páginas siguientes. Las páginas sin línea van en texto solo, y los autores, en Conexiones."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

from .guion_visual import CARPETA, SIN_GUION, GuionInvalido, _busca, _limpias

LETRAS = {"c": "causa", "k": "contraste", "g": "giro", "v": "curvas", "m": "medida", "d": "deriva", "x": "extremos", "j": "junta",
          "e": "enumera", "n": "dato", "s": "desvio", "o": "ciclo", "q": "cola", "f": "frase", "D": "deja"}  # fmt: skip
ESPERA = 8  # palabras que puede tardar en decirse la primera pieza
FORMAS = {"b": "bifurcacion", "p": "balanza"}


def _pieza(texto: str) -> dict[str, Any]:
    texto, _, en = (x.strip() for x in texto.partition("<<"))
    m = re.search(r"\s/([\w,=:%.-]+)$", texto)
    p: dict[str, Any] = {"t": texto[: m.start()].strip() if m else texto, "tono": "x"}
    for o in m[1].split(",") if m else []:
        if "=" in o:
            clave, _, valor = o.partition("=")
            if clave == "i":
                p["icon"] = f"lu-{valor}"
                continue
            num, _, dicho = valor.partition(":")
            p |= {clave: float(num) if "." in num else int(num), {"n": "dicho", "de": "de_dicho"}[clave]: dicho}
        elif o in ("x", "a", "ok", "mal", "mute"):
            p["tono"] = o
        elif o == "duda":
            p["duda"] = True
        else:
            p["va" if o in ("lado", "reparte") else "curva"] = o
    return p | ({"en": en} if en else {})


def tramos(escenas: list[Any], lineas: list[str]) -> list[dict[str, Any]]:
    """Los tramos de una lección: cada dibujo empieza con su página, o con su cláusula si en la página ya había otro."""
    limpias = [_limpias(s.view["words"]) for s in escenas]
    sucesos: list[tuple[int, int, int, dict[str, Any], bool]] = []  # (escena, palabra inicial, última palabra, tramo, sigue)
    e = i = 0
    for linea in lineas:
        sigue = linea.endswith(" +")
        cab, _, resto = linea.removesuffix(" +").partition(":")
        letra, _, forma = cab.strip().partition("/")
        piezas = [_pieza(x) for x in resto.split(" | ")]
        for k in range(e, len(escenas)):
            pos = [_busca(p.get("en") or p["t"], limpias[k], i if k == e else 0) for p in piezas]
            if None not in pos:
                break
        else:
            raise GuionInvalido(f"no está (o no en ese orden): {linea}")
        largo = [len(_limpias(p["t"])) for p in piezas]
        primera, ultima = min(pos), max(a + n for a, n in zip(pos, largo))
        palabras, paginas = escenas[k].view["words"], escenas[k].view["pages"]
        ini = next(a for a, b in paginas if a <= primera < b)
        if k == e and ini < i:  # la página ya tenía dibujo: desde la cláusula
            ini = next((w for w in range(primera, i, -1) if palabras[w - 1][-1] in ",;:.—?)" or palabras[w - 1] in "—"), primera)
        if primera - ini > ESPERA:  # se diría media frase con el dibujo vacío: hasta entonces, la frase
            ini = next((w for w in range(primera, primera - 4, -1) if palabras[w - 1][-1] in ",;:.—?)" or palabras[w - 1] in "—"), primera - 1)
        tramo = {"desde": "", "dibujo": LETRAS[letra], "piezas": piezas} | ({"forma": FORMAS[forma]} if forma else {})
        sucesos.append((k, ini, ultima, tramo, sigue))
        e, i = k, ultima
    # Las páginas sin dibujo: texto solo (o los autores, en Conexiones).
    todos = [(k, ini, t) for k, ini, _, t, _ in sucesos]
    for k, s in enumerate(escenas):
        vacio = "deja" if s.section == "Conexiones" else "frase"
        antes: str | None = None
        for a, b in s.view["pages"]:
            aqui = [x for x in sucesos if x[0] == k and a <= x[1] < b]
            previo = next((x for x in reversed(sucesos) if x[0] == k and x[1] < a), None)
            if aqui:
                if min(x[1] for x in aqui) - a >= 3 and not (previo and (previo[2] > a or previo[4])) and antes != vacio:
                    todos.append((k, a, {"desde": "", "dibujo": vacio}))
                antes = aqui[-1][3]["dibujo"]
            elif previo and (previo[2] > a or previo[4]):  # el dibujo de antes aún tiene piezas aquí
                continue
            elif antes != vacio or vacio == "frase":
                if antes != vacio:
                    todos.append((k, a, {"desde": "", "dibujo": vacio}))
                antes = vacio
    todos.sort(key=lambda x: x[:2])
    # Las palabras que lo sitúan: las justas para que, buscando hacia delante, no haya otras iguales antes.
    e = i = 0
    for k, ini, t in todos:
        for n in range(2, 16):
            desde = " ".join(w for w in escenas[k].view["words"][ini : ini + n] if w.strip("—–"))
            hallada = next(((q, h) for q in range(e, k + 1) if (h := _busca(desde, limpias[q], i if q == e else 0)) is not None), None)
            if hallada == (k, ini):
                break
        else:
            raise GuionInvalido(f"no sé situar {escenas[k].view['words'][ini : ini + 6]}")
        t["desde"] = desde
        e, i = k, ini + 1
    return [t for _, _, t in todos]


def escribe(libro: Any, texto: str) -> Path:
    from . import text as T
    from .compartir import pieza_fondo

    salida: dict[str, Any] = {}
    fallos = []
    destino = CARPETA / f"{T.slugify(libro.titulo)}.json"
    SIN_GUION.add(destino.stem)
    for bloque in re.split(r"(?m)^# ", texto)[1:]:
        cab, *lineas = [x.strip() for x in bloque.splitlines() if x.strip()]
        pieza = pieza_fondo(libro, int(cab) - 1)
        escenas = [s for s in pieza.scenes if s.kind == "c-frase" and s.view.get("style") != "pregunta"]
        try:
            salida[f"fondo-{int(cab):02}"] = tramos(escenas, lineas)
        except GuionInvalido as error:
            fallos.append(f"{libro.titulo} {cab}: {error}")
    SIN_GUION.discard(destino.stem)
    if fallos:
        raise GuionInvalido("\n".join(fallos))
    filas = [f' "{k}": [\n' + ",\n".join("  " + json.dumps(t, ensure_ascii=False) for t in ts) + "\n ]" for k, ts in salida.items()]
    destino.write_text("{\n" + ",\n".join(filas) + "\n}\n", encoding="utf-8")
    return destino


if __name__ == "__main__":
    from .corpus import load_book

    print(escribe(load_book(sys.argv[1]), Path(sys.argv[2]).read_text(encoding="utf-8")))
