"""El guion de dibujos de una lección: qué **relación** enseña cada frase, con sus propias palabras.

Dibujar lo que la voz nombra llenaba la pantalla de objetos sueltos («libro», «capítulo», «escribe») que no ayudaban a entender
nada. Aquí, cada tramo de la locución dice qué dibujo lo explica: una causa y su efecto, dos cantidades, hacia dónde se inclinan
los errores, lo que dura frente a lo que se rompe… Y si una frase no tiene relación que enseñar, no lleva dibujo («frase»).

`guiones_visuales/<libro>.json`: {"fondo-01": [tramo, …]}, en el orden de la locución. Un tramo empieza en unas palabras literales
(`desde`) y dura hasta el siguiente o hasta que cambia la sección:
  {"desde": "el amor se rompe", "dibujo": "curvas", "piezas": [{"t": "el amor se rompe cuando…", "tono": "mal", "curva": "rompe"}, …]}
Cada pieza sale cuando la voz llega a su texto (o a `en`, si se da), y `luego` vuelve a señalar una: [["es la última", 2]].
Ningún texto se escribe aquí: todo tiene que estar tal cual en la escena, y una cantidad, en la locución. Si no, es un error."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

CARPETA = Path(__file__).with_name("guiones_visuales")
# dibujo → (piezas mínimas, máximas). «frase»: el texto solo. «deja»: lo que ya hubiera (el esquema de la lección, los autores).
DIBUJOS = {
    "causa": (2, 3), "medida": (1, 3), "deriva": (1, 2), "curvas": (1, 3), "desvio": (3, 3), "extremos": (2, 3), "junta": (3, 3),
    "contraste": (2, 2), "giro": (2, 2), "enumera": (2, 5), "ciclo": (3, 4), "cola": (2, 2), "dato": (1, 1), "frase": (0, 0), "deja": (0, 0),
}
CURVAS = {"pico", "constante", "rompe", "sube", "cortes", "apaga", "dobla", "mitad", "meseta", "poco", "dispara", "campana", "recupera"}
SIN_GUION: set[str] = set()  # libros cuyo guion se está escribiendo: sus piezas, como si aún no lo tuvieran
TONOS = {"x", "a", "ok", "mal", "mute"}
_BORDES = "«»\"“”'(){}[]¿?¡!.,;:…—–"


class GuionInvalido(ValueError):
    pass


def _limpias(texto: str | list[str]) -> list[str]:
    return [w.strip(_BORDES).lower() for w in (texto.split() if isinstance(texto, str) else texto)]


def _busca(que: str, donde: list[str], desde: int = 0) -> int | None:
    q = [w for w in _limpias(que) if w]
    return next((i for i in range(desde, len(donde) - len(q) + 1) if donde[i : i + len(q)] == q), None) if q else None


def es_literal(texto: str, palabras: list[str]) -> bool:
    """¿Está tal cual, palabras y signos? Solo se perdona lo que abre la primera («¿Se rompe (frágil)» → «Se rompe (frágil)»)."""
    n = len(texto.split())
    trozos = (" ".join(palabras[i : i + n]).lstrip("«\"“(¿¡—") for i in range(len(palabras) - n + 1))
    return any(x.startswith(texto) and not x[len(texto) : len(texto) + 1].isalnum() for x in trozos)


def de_pieza(libro: str, clave: str) -> list[dict[str, Any]]:
    """El guion de una pieza («fondo-01-…»), o [] si no tiene."""
    ruta = CARPETA / f"{libro}.json"
    if libro in SIN_GUION or not ruta.is_file():
        return []
    guiones = json.loads(ruta.read_text(encoding="utf-8"))
    return next((g for k, g in guiones.items() if clave == k or clave.startswith(k + "-")), [])


def _figura(tramo: dict[str, Any]) -> dict[str, Any] | None:
    if tramo["dibujo"] == "frase":
        return None
    piezas = [
        {"t": p["t"], "tone": p.get("tono", "x"), **{k: p[k] for k in ("n", "de", "curva", "va", "duda", "icon") if k in p}} for p in tramo["piezas"]
    ]
    return {"patron": tramo["dibujo"], "pieces": piezas, "guion": True, "forma": tramo.get("forma", "")}


def _manda(tramo: dict[str, Any], dichas: list[int]) -> int:
    """La pieza que se señala: la última dicha. En un contraste, lo que se descarta (mudo) no le quita el sitio a lo que se defiende."""
    if tramo["dibujo"] == "contraste" and len(dichas) > 1:
        dichas = [j for j in dichas if tramo["piezas"][j].get("tono") != "mute"] or dichas
    return dichas[-1] if dichas else -1


def _comprueba(tramo: dict[str, Any], voz: list[str]) -> None:
    from .compartir import ICONOS_VALIDOS

    dibujo, piezas = tramo.get("dibujo"), tramo.get("piezas") or []
    if dibujo not in DIBUJOS:
        raise GuionInvalido(f"dibujo desconocido: {dibujo!r}")
    a, b = DIBUJOS[dibujo]
    if not a <= len(piezas) <= b:
        raise GuionInvalido(f"{dibujo} lleva de {a} a {b} piezas: {tramo['desde']!r}")
    for p in piezas:
        if p.get("tono", "x") not in TONOS:
            raise GuionInvalido(f"tono desconocido: {p}")
        if p.get("icon") and p["icon"] not in ICONOS_VALIDOS or bool(p.get("icon")) != bool(piezas[0].get("icon")):
            raise GuionInvalido(f"icono que no existe, o que no llevan todas: {p}")
        if dibujo == "curvas" and p.get("curva") not in CURVAS or dibujo == "deriva" and p.get("va") not in ("lado", "reparte"):
            raise GuionInvalido(f"falta cómo va la pieza: {p}")
        for n, dicho in (("n", "dicho"), ("de", "de_dicho")):
            if n in p and (not p.get(dicho) or _busca(p[dicho], voz) is None):
                raise GuionInvalido(f"una cantidad que la voz no dice: {p}")
    if dibujo == "medida" and (not all("n" in p for p in piezas) or "de" not in piezas[0]):
        raise GuionInvalido(f"medida sin cantidades: {tramo['desde']!r}")


def aplicar(pieza: Any, libro: str) -> bool:
    """Pone el guion en las escenas de la pieza. False si no lo tiene. Un guion que no casa con el texto es un error, no un aviso:
    si la lección ha cambiado, el dibujo podría estar diciendo otra cosa."""
    from .compartir import _en_su_palabra

    tramos = de_pieza(libro, pieza.key)
    if not tramos:
        return False
    escenas = [s for s in pieza.scenes if s.kind == "c-frase" and s.view.get("style") != "pregunta"]
    voz = _limpias(" ".join(s.narration for s in pieza.scenes))
    # Dónde empieza cada tramo, buscando siempre hacia delante.
    donde: list[tuple[int, int]] = []
    e = i = 0
    for tramo in tramos:
        _comprueba(tramo, voz)
        k, ini = e, i
        while k < len(escenas):
            hallada = _busca(tramo["desde"], _limpias(escenas[k].view["words"]), ini)
            if hallada is not None:
                break
            k, ini = k + 1, 0
        else:
            raise GuionInvalido(f"{pieza.key}: no está (o no en ese orden) {tramo['desde']!r}")
        donde.append((k, hallada))
        e, i = k, hallada + 1
    vigente: tuple[int, dict[int, int]] | None = None  # el tramo que sigue de la escena anterior
    for k, scene in enumerate(escenas):
        v, limpias = scene.view, _limpias(scene.view["words"])
        salto = len(scene.narration.split()) - len(limpias)
        aqui = [(n, i) for n, (x, i) in enumerate(donde) if x == k]
        if k and escenas[k - 1].section != scene.section:
            vigente = None
        # Lo que se veía en cada paso, por si un tramo lo deja como está.
        claves = ("fig", "fig_on", "fig_act")
        ahora = {"fig": v.get("fig"), "fig_on": v.get("fig_on") or [], "fig_act": v.get("fig_act", -1)}
        for paso in [v, *(b.patch for b in scene.beats)]:
            ahora = {**ahora, **{c: paso[c] for c in claves if c in paso}}
            paso.update(ahora)
        v.pop("foto", None)
        v.pop("historia", None)
        # Qué palabra enciende cada pieza.
        sucesos: list[tuple[int, int, int]] = []  # (palabra, tramo, pieza)
        for n, ini in aqui:
            fin = next((i for m, i in aqui if m > n), len(limpias))
            for j, p in enumerate(tramos[n].get("piezas") or []):
                if not es_literal(p["t"], scene.view["words"]):
                    raise GuionInvalido(f"{pieza.key}: no es literal en su escena: {p['t']!r}")
                i = _busca(p.get("en") or p["t"], limpias, ini)
                if i is None or i >= fin:
                    raise GuionInvalido(f"{pieza.key}: {p.get('en') or p['t']!r} no se dice en su tramo")
                sucesos.append((i, n, j))
            for que, j in tramos[n].get("luego") or []:
                i = _busca(que, limpias, ini)
                if i is None or i >= fin:
                    raise GuionInvalido(f"{pieza.key}: {que!r} no se dice en su tramo")
                sucesos.append((i, n, j))
        sucesos.sort()
        for i in sorted({i for _, i in aqui} | {i for i, _, _ in sucesos}):
            _en_su_palabra(scene, salto + i if i else 0, {})
        # Un paso nuevo hereda lo que hubiera (para «deja»).
        pasos = [(0, v), *((max(0, (b.at_word or 0) - salto), b.patch) for b in scene.beats)]
        for (_, previo), (_, paso) in zip(pasos, pasos[1:]):
            for c in claves:
                paso.setdefault(c, previo.get(c))
        for pos, paso in pasos:
            n = next((m for m, i in reversed(aqui) if i <= pos), None)
            if n is None:
                if vigente is None:
                    paso.update({"fig": None, "fig_on": [], "fig_act": -1, "limpia": True})
                elif tramos[vigente]["dibujo"] != "deja":
                    fig = _figura(tramos[vigente])
                    todas = list(range(len(fig["pieces"]))) if fig else []
                    paso.update({"fig": fig, "fig_on": todas, "fig_act": -1, "limpia": not fig})
                continue
            if tramos[n]["dibujo"] == "deja":
                paso["limpia"] = not paso.get("fig")
                if paso.get("fig"):
                    paso["fig"] = {k2: x for k2, x in paso["fig"].items() if k2 != "title"}  # el rótulo de arriba no cambia a cada rato
                continue
            fig = _figura(tramos[n])
            dichas = [j for i, m, j in sucesos if m == n and i <= pos]
            paso.update({"fig": fig, "fig_on": sorted(set(dichas)), "fig_act": _manda(tramos[n], dichas), "limpia": not fig})
        if aqui:
            vigente = aqui[-1][0]
    return True
