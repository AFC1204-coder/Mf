"""Fotogramas de las piezas compartibles: cada estado de cada escena, en HTML, para capturar con Chrome.

Comparte con `frames.py` la captura y la caché; no comparte el aspecto. Aquí no hay cabecera de
aplicación, índice de secciones ni contador de lecciones: arriba la marca y el tipo de pieza, en el
centro una sola cosa en grande y abajo, siempre, de qué libro sale.
"""

from __future__ import annotations

import html
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable

from . import compartir as K
from . import text as T
from .frames import ASSETS, REPO_ROOT, State, scene_states
from .scriptwriter import Scene

_CIFRA = re.compile(r"\d")
# Un dato que merece verse en grande: una cifra de dos dígitos o más, o un porcentaje. No una enumeración «(1)» ni «1.».
_DATO = re.compile(r"^[¿¡«\"“(]*(\d[\d.,]*\d\s?[%€$]?|\d\s?%)[.,;:!?»\"”)…]*$")

# Un número que señala (una década, un año, un capítulo) no es un dato que destacar.
_NO_MIDE = {"años", "año", "capítulo", "capítulos", "cap", "lección", "lecciones", "libro", "libros", "siglo", "página", "páginas", "volumen", "vol", "parte", "número", "nº", "hábito", "ley", "regla", "paso"}
_SOLO_ANIO = re.compile(r"^[(¿¡«\"“]*((?:1\d|20)\d\d)[.,;:!?»\"”)…]*$")
_ANIO = re.compile(r"^(1\d|20)\d\d$")


def dato_de_pagina(palabras: list[str], a: int, b: int) -> tuple[int, str] | None:
    """(posición, cifra) si la página da una sola cifra destacable; None si no da ninguna o da varias.

    La cifra es literal (la palabra del texto sin su puntuación): solo cambia su tamaño."""
    hay = []
    for i in range(a, b):
        w = palabras[i]
        m = _DATO.match(w)
        if m and not (w.startswith("(") and w.rstrip(".,;:").endswith(")")):
            antes = palabras[i - 1].lower().strip("¿¡«\"“(.,;:") if i > a else ""
            if antes in _NO_MIDE or _ANIO.match(m.group(1)):
                continue  # «los años 90», «capítulo 25», «en 1988»: una referencia, no una medida
            if antes and palabras[i - 1][:1].isupper() and re.search(r"[.,]0$", m.group(1)):
                continue  # «Motivación 3.0»: un nombre, no una medida
            unidad = palabras[i + 1].rstrip(".,;:)»") if i + 1 < b else ""
            hay.append((i, m.group(1) + (f" {unidad}" if unidad in ("%", "€", "$") else "")))  # «40 %»: el signo va con su número
    return hay[0] if len(hay) == 1 else None

DEPENDENCIAS = [ASSETS / "compartir.css", ASSETS / "compartir.js", ASSETS / "iconos-lucide.js", ASSETS / "escena.js"]


def _e(v: Any) -> str:
    return html.escape(str(v if v is not None else ""), quote=True)


def _rotulo(v: Any) -> str:
    """Un rótulo escapado que puede partirse tras una barra («Autoridad/Subversión»): si no cabe entero, salta ahí y no a media palabra."""
    return re.sub(r"(?<=\w{3}/)(?=\w{3})", "<wbr>", _e(v))


def _largo(texto: str, long_at: int, xlong_at: int) -> str:
    n = len(texto or "")
    return " xlong" if n > xlong_at else " long" if n > long_at else ""


def acento_eje(eje: str) -> str:
    """El color del eje, leído de `lib/mapa.js` (para lo que se pinta fuera del navegador)."""
    try:
        fuente = (REPO_ROOT / "lib" / "mapa.js").read_text(encoding="utf-8")
        bloque = re.search(r"ACENTOS\s*=\s*\{(.*?)\}", fuente, re.S)
        colores = dict(re.findall(r"'([^']+)'\s*:\s*'(#[0-9a-fA-F]{6})'", bloque.group(1))) if bloque else {}
    except OSError:
        colores = {}
    return colores.get(eje, "#c9a84c")


# ───────────────────────── escenas ─────────────────────────

def _kicker(texto: str, tema: bool = False, icono: str = "") -> str:
    """El rótulo de la escena, con el icono que dice qué tipo de momento es (ver `compartir.ICONOS`)."""
    if not texto:
        return ""
    marca = f'<span class="cs-kic" data-icon="{_e(K.ICONOS.get(icono, ""))}"></span>' if K.ICONOS.get(icono) else ""
    return f'<div class="cs-kicker{" tema" if tema else ""}{" con-ic" if marca else ""}">{marca}<span>{_e(texto)}</span></div>'


def _foto(v: dict[str, Any], clase: str = "") -> str:
    """La imagen libre de la escena, con su crédito a la vista (ver `imagenes_libres`). Vacío si no hay."""
    f = v.get("foto")
    if not isinstance(f, dict) or not f.get("src"):
        return ""
    ruta = K.IM.ARCHIVOS / str(f["src"])
    if not ruta.is_file():
        return ""
    return f'<figure class="cs-foto {clase}"><img src="{ruta.as_uri()}" alt=""><figcaption>{_e(f.get("credito"))}</figcaption></figure>'


def _unir(palabras: list[str]) -> str:
    """Las palabras de una línea; una raya o un «%» sueltos no saltan solos a la siguiente."""
    return re.sub(r" (<span[^>]*>(?:[—–]|%[.,;:)»]*)</span>)", "\u00a0\\1", " ".join(palabras))


def _stage_frase(v: dict[str, Any], tag: str) -> tuple[str, str]:
    palabras = v.get("words") or []
    paginas = v.get("pages") or [[0, len(palabras)]]
    pi = min(int(v.get("page") or 0), len(paginas) - 1)
    a, b = paginas[pi]
    visto = int(v.get("shown") or 0)
    h0, h1 = (v.get("hot") or [0, 0])[:2]
    afi = v.get("afi") or [-1, -1]
    # Cada frase en su bloque y cada cláusula en su línea: se ve de un golpe qué va con qué.
    nuevas = {i for i in v.get("frases") or [] if a < i < b}
    lineas = {i for i in v.get("lineas") or [] if a < i < b} | nuevas
    partes: list[tuple[str, list[str]]] = [("", [])]
    for i in range(a, b):
        if i in lineas:
            partes.append((" fr" if i in nuevas else "", []))
        cls = "w off" if i >= visto else ("w hot" if h0 <= i < h1 else "w")
        # «no X, sino Y»: lo afirmado se queda en color una vez dicho. Lo negado no se toca (ver `compartir.no_sino`).
        if i < visto and afi[0] <= i < afi[1]:
            cls += " afi"
        if _CIFRA.search(palabras[i]):
            cls += " num"  # una cifra que el texto da se ve como dato: es literal, solo cambia su peso
        partes[-1][1].append(f'<span class="{cls}">{_e(palabras[i])}</span>')
    trozos = " ".join(f'<span class="ln{c}">{_unir(ws)}</span>' for c, ws in partes) if len(partes) > 1 else _unir(partes[0][1])
    n = b - a
    talla = " xxl" if n > 21 else " xl" if n > 16 else " l" if n > 11 else " m" if n > 7 else ""
    # El rótulo de la escena: el tema (título de la lección) si lo hay; si no, el suyo cuando no repite el de arriba.
    rotulo = v.get("tema") or (v.get("kicker") if v.get("kicker") != tag else "")
    puntos = ""
    # Una marca por frase (o grupo de frases): las páginas de una misma frase larga comparten la suya.
    marcas = [k for k, (x, _) in enumerate(paginas) if x == 0 or "frases" not in v or x in v["frases"]]
    if len(marcas) > 1:
        esta = max(j for j, k in enumerate(marcas) if k <= pi)
        puntos = '<div class="cs-pages">' + "".join(f'<i class="{"on" if j == esta else "done" if j < esta else ""}"></i>' for j in range(len(marcas))) + "</div>"
    # El dato puntual: la cifra que la frase acaba de dar, en grande sobre el texto (aparece cuando la voz la dice).
    dibujado = (v.get("fig") or {}).get("patron") == "porciento"  # ya está en el dibujo, más grande
    dato = dato_de_pagina(palabras, a, b) if v.get("style") != "pregunta" and not dibujado else None
    # Su hueco está desde el principio de la página: si no, al aparecer movería el texto que se está leyendo.
    grande = f'<div class="cs-dato{"" if dato[0] < visto else " aun-no"}">{_e(dato[1])}</div>' if dato else ""
    hist = v.get("historia") or []
    if v.get("visual"):
        return _stage_visual(v, rotulo)
    if hist:
        # El hilo de la historia: una ruta con una parada por momento (el año, si ese momento lo dice). La voz lleva la cámara.
        hilo = f'<div class="cs-ruta">{_kicker(rotulo, icono=str(v.get("style") or ""))}<div class="esc"></div></div>'
        return hilo + grande + f'<p class="cs-kin {"xxl" if n > 21 else "xl"}">{trozos}</p>' + puntos, "con-ruta con-hist" + (" con-dato" if grande else "")
    comp = _companero(v)
    if comp:
        # Con el esquema delante, el texto baja un cuerpo y el rótulo del tema sobra: el esquema ya dice de qué va.
        talla = " xxl" if n > 21 else " xl" if n > 11 else " l"
        if not (v.get("fig") or {}).get("title"):  # unos nombres sueltos no dicen qué momento es: lo dice el rótulo
            comp = _kicker(rotulo, icono=str(v.get("style") or "")) + comp
        return comp + f'<div class="cs-voz">{grande}<p class="cs-kin{talla}">{trozos}</p></div>' + puntos, "con-comp con-esc" + (" con-dato" if grande else "")
    foto = _foto(v)
    if not foto and K.ICONOS.get(str(v.get("style") or "")):
        texto = f'<div class="cs-lado">{_kicker(rotulo, tema=bool(v.get("tema")))}{grande}<p class="cs-kin{talla}">{trozos}</p>{puntos}</div>'
        return f'<div class="cs-emb"><div class="esc"></div></div>{texto}', "con-emb" + (" con-dato" if grande else "")
    cuerpo = foto + _kicker(rotulo, tema=bool(v.get("tema")), icono=str(v.get("style") or "")) + grande + f'<p class="cs-kin{talla}">{trozos}</p>' + puntos
    return cuerpo, ("con-foto" if foto else "solo" if visto == 0 else "") + (" con-dato" if grande else "")


def pagina_de(v: dict[str, Any]) -> tuple[int, int]:
    paginas = v.get("pages") or [[0, len(v.get("words") or [])]]
    a, b = paginas[min(int(v.get("page") or 0), len(paginas) - 1)]
    return a, b


def subtitulo(v: dict[str, Any]) -> tuple[int, int]:
    """Qué palabras lleva el subtítulo de una escena visual: solo la cláusula que suena. (a, a): ninguna, entre frase y frase."""
    paginas = v.get("pages") or [[0, len(v.get("words") or [])]]
    a = paginas[min(int(v.get("page") or 0), len(paginas) - 1)][0]
    h0, h1 = (v.get("hot") or [0, 0])[:2]
    visto = int(v.get("shown") or 0)
    return (h0, h1) if h1 > h0 else (a, max(a, visto))


def _stage_visual(v: dict[str, Any], rotulo: str) -> tuple[str, str]:
    """La explicación la lleva el dibujo, a todo el escenario; debajo, como un subtítulo, solo la cláusula que suena.
    El texto entero ya está en la lección de la web."""
    palabras, (a, b) = v.get("words") or [], subtitulo(v)
    trozos = _unir([f'<span class="w{" num" if _CIFRA.search(w) else ""}">{_e(w)}</span>' for w in palabras[a:b]])
    sub = f'<div class="cs-voz"><p class="cs-kin cs-sub">{trozos}</p></div>'
    if v.get("historia"):
        return f'<div class="cs-ruta">{_kicker(rotulo, icono=str(v.get("style") or ""))}<div class="esc"></div></div>{sub}', "con-ruta con-hist visual"
    if v.get("limpia"):  # una frase sin relación que dibujar: se oye y se lee, sin adorno
        pa, pb = pagina_de(v)
        visto = int(v.get("shown") or 0)
        frase = _unir([f'<span class="w{" off" if i >= visto else ""}">{_e(palabras[i])}</span>' for i in range(pa, pb)])
        return f'{_kicker(rotulo, icono=str(v.get("style") or ""))}<div class="cs-voz"><p class="cs-kin">{frase}</p></div>', "con-esc visual limpia"
    comp = _companero(v) or '<div class="cs-comp cs-esc cp-emblema"><div class="esc"></div></div>'
    if not (v.get("fig") or {}).get("title"):  # sin el título del esquema, el rótulo dice qué momento es
        comp = _kicker(rotulo, icono=str(v.get("style") or "")) + comp
    return comp + sub, "con-comp con-esc visual"


def _companero(v: dict[str, Any]) -> str:
    """El esquema de la lección en grande, sobre la explicación: ocupa el escenario y la frase va debajo. Aquí solo va su
    título y su hueco; el dibujo lo hace `assets/escena.js` con lo que da `datos_escena`."""
    fig = v.get("fig") or {}
    if not fig.get("pieces"):
        return ""
    patron = str(fig.get("patron") or "")
    marca = f'<span class="cs-kic" data-icon="{_e(K.ICONOS.get(patron, ""))}"></span>' if K.ICONOS.get(patron) else ""
    cabecera = fig.get("title") or fig.get("kicker")  # el título del esquema o, en una lista sin esquema, su rótulo fijo
    titulo = f'<div class="cs-comp-t{" con-ic" if marca else ""}">{marca}<span>{_rotulo(cabecera)}</span></div>' if cabecera else ""
    return f'<div class="cs-comp cs-esc cp-{_e(patron)}">{titulo}<div class="esc"></div></div>'


def _suceso(kind: str, v: dict[str, Any]) -> dict[str, Any]:
    """Qué está encendido en el dibujo en un estado: las piezas ya dichas (`on`) y la que se está diciendo (`act`)."""
    if kind == "c-figura":
        n = len(v.get("pieces") or [])
        if v.get("mode") == "pieza":
            j = int(v.get("active") if v.get("active") is not None else -1)
            return {"on": list(range(j + 1)), "act": j}
        visto = n if v.get("mode") == "pie" or v.get("shown") is None else int(v["shown"])
        return {"on": list(range(visto)), "act": visto - 1 if visto < n else -1}
    if v.get("fig"):
        act = v.get("fig_act")
        return {"on": sorted(v.get("fig_on") or []), "act": int(act) if act is not None else -1}
    if kind == "c-nodo":
        i = int(v.get("index") or 0)
        return {"on": list(range(i + 1)), "act": i}
    if v.get("historia"):
        i = max((j for j, h in enumerate(v["historia"]) if int(h.get("i") or 0) < max(int(v.get("shown") or 0), 1)), default=0)
        return {"on": list(range(i + 1)), "act": i}
    # El emblema marca el paso: su anillo se completa frase a frase.
    paginas = v.get("pages") or [[0, 0]]
    pi = min(int(v.get("page") or 0), len(paginas) - 1)
    return {"on": list(range(pi + 1)), "act": pi, **({"ico": v.get("cosa")} if v.get("cosas") else {})}


def datos_escena(kind: str, v: dict[str, Any]) -> dict[str, Any] | None:
    """Lo que `escena.js` necesita para dibujar la escena: sus rótulos literales y qué pieza está encendida. None si no lleva dibujo.

    Tal cual es una imagen quieta: el estado de `v`, ya asentado. `pieza_vivas` le pone los sucesos con su segundo y se filma."""
    ruta = None
    if kind == "c-nodo":
        ruta = [{"t": "", "tone": "x", "icon": x} if x else {"t": "", "tone": "x"} for x in v.get("ruta") or [None] * int(v.get("n") or 1)]
    elif kind == "c-frase" and v.get("historia"):
        inicios = [int(h.get("i") or 0) for h in v["historia"]] + [len(v.get("words") or [])]
        # En cada parada, el año que ese momento dice; si no dice ninguno (o dice varios), su número.
        anios = [{m.group(1) for w in (v.get("words") or [])[a:b] for m in [_SOLO_ANIO.match(w)] if m} for a, b in zip(inicios, inicios[1:])]
        ruta = [{"t": "", "tone": "x", **({"ini": next(iter(x))} if len(x) == 1 else {})} for x in anios]
    if ruta:
        return {"patron": "ruta", "pieces": ruta, "ev": [{"t": 0, **_suceso(kind, v)}]}
    if kind == "c-figura":
        if not en_escena(v):
            return None
        marco = v.get("marco") or {}
        fig = {"pieces": v.get("pieces"), "patron": v.get("patron"), **{k: marco.get(k) for k in ("centro", "centro_sub", "polos", "pos")}, "forma": v.get("forma")}
    elif kind in ("c-frase", "c-portada"):
        fig = v.get("fig") or {}
        if v.get("limpia"):
            return None
        icono = K.ICONOS.get(str(v.get("style") or ""))
        if not fig.get("pieces") and icono and not _foto(v):
            return {"patron": "emblema", "pieces": [], "icono": icono, "pasos": len(v.get("pages") or [0]), **({"iconos": v["cosas"], "nombres": v.get("cosas_t") or {}} if v.get("cosas") else {}), "ev": [{"t": 0, **_suceso(kind, v)}], **({"forma": v["forma"]} if v.get("forma") else {})}
    else:
        return None
    if not fig.get("pieces"):
        return None
    patron = str(fig.get("patron") or "")
    piezas = []
    for p in fig["pieces"]:
        q = {k: p[k] for k in ("t", "tone", "icon", "n", "de", "curva", "va", "duda") if p.get(k)}
        if patron == "nombres":
            q.pop("icon", None)
            q["ini"] = "".join(iniciales(str(p.get("t")))[:1])
        piezas.append(q)
    return {"patron": patron, "pieces": piezas, "ev": [{"t": 0, **_suceso(kind, v)}], **{k: fig[k] for k in ("centro", "centro_sub", "polos", "pos", "forma") if fig.get(k)}}


SIN_ESCENA = ("piramide", "embudo", "iceberg", "matriz")  # su forma (niveles, línea de flotación, ejes) dice algo que la escena no dibuja


def en_escena(v: dict[str, Any]) -> bool:
    """¿El recorrido de este esquema se dibuja como escena? Si no, va en sus paneles: los que la escena no sabe dibujar y el
    repaso final, que enseña el esquema entero con todos sus textos, como en la web."""
    if v.get("mode") == "pie" and K.figura_entera(v):
        return False
    plantilla = str((v.get("spec") or {}).get("plantilla") or "")
    return v.get("patron") in ("contraste", "cadena", "ciclo", "radial", "espectro", "cifra") and plantilla not in SIN_ESCENA and 2 <= len(v.get("pieces") or []) <= 7


def _stage_pausa(v: dict[str, Any], tag: str) -> tuple[str, str]:
    cd = int(v.get("countdown") or 0)
    return (
        f'<p class="cs-q-small">{_e(v.get("question"))}</p>'
        + (f'<div class="cs-think"><b>{cd}</b><span>{_e(v.get("kicker"))}</span><span class="cs-kic" data-icon="{_e(K.ICONOS["pensar"])}"></span></div>' if cd else _kicker(str(v.get("kicker") or ""))),
        "",
    )


def _tarjeta(v: dict[str, Any]) -> str:
    pz = v.get("pieces") or []
    j = int(v.get("active") if v.get("active") is not None else -1)
    if not (0 <= j < len(pz)):
        return ""
    p = pz[j]
    desc = f'<span>{_e(p.get("d"))}</span>' if p.get("d") else ""
    items = "".join(f"<li>{_e(x)}</li>" for x in p.get("items") or [])
    return (
        f'<div class="cs-card tn-{_e(p.get("tone") or "a")}"><small>{j + 1} / {len(pz)}</small>'
        f'<b>{_rotulo(p.get("t"))}</b>{desc}{f"<ul>{items}</ul>" if items else ""}</div>'
    )


def _panel(p: dict[str, Any], j: int, estado: str, ancho: float = 0.0) -> str:
    """Un lado de un contraste o un eslabón de una cadena. `estado`: on (entero) · visto (solo el título) · falta."""
    cuerpo = ""
    if estado == "on":
        desc = f'<span>{_e(p.get("d"))}</span>' if p.get("d") else ""
        items = "".join(f"<li>{_e(x)}</li>" for x in p.get("items") or [])
        cuerpo = desc + (f"<ul>{items}</ul>" if items else "")
    estilo = f' style="width:{ancho:.0f}%"' if ancho else ""
    return f'<div class="cs-pan {estado} tn-{_e(p.get("tone") or "a")}"{estilo}>{_insignia(p, j)}<div><b>{_rotulo(p.get("t"))}</b>{cuerpo}</div></div>'


def _insignia(p: dict[str, Any], j: int) -> str:
    """El número de la pieza o, si una persona le ha aprobado uno, su icono (ver `compartir.iconos_de_piezas`)."""
    if p.get("icon"):
        return f'<i class="ic" data-icon="{_e(p.get("icon"))}"></i>'
    return f"<i>{j + 1}</i>"


def _ancho_nivel(plantilla: str, j: int, n: int) -> float:
    """Una pirámide se ensancha de la cima a la base y un embudo se estrecha, como en la figura de la app
    (`lib/diagram.js`): el ancho de cada nivel, en % (0 = el normal). El texto manda: nunca menos del 64 %."""
    if n < 2 or plantilla not in ("piramide", "embudo"):
        return 0.0
    f = j / (n - 1)
    return 64 + 36 * (f if plantilla == "piramide" else 1 - f)


def _recapitula(v: dict[str, Any]) -> bool:
    """¿Caben a la vez el título, los títulos de las piezas y el pie sin pasar del presupuesto de lectura?"""
    total = T.n_words(str(v.get("title") or "")) + T.n_words(str(v.get("pie") or "")) + sum(T.n_words(str(x.get("t") or "")) for x in v.get("pieces") or [])
    return total <= 30


LISTAS = ("contraste", "cadena", "ciclo", "radial", "iceberg")  # patrones que son una lista de paneles
PATRONES_PROPIOS = (*LISTAS, "matriz", "espectro", "cifra")


def _centro(v: dict[str, Any]) -> str:
    """El centro de un mapa o de un ciclo (y su apostilla): parte de la figura, siempre a la vista."""
    marco = v.get("marco") or {}
    if not marco.get("centro"):
        return ""
    sub = f'<span>{_e(marco.get("centro_sub"))}</span>' if marco.get("centro_sub") else ""
    return f'<div class="cs-hub"><b>{_e(marco.get("centro"))}</b>{sub}</div>'


def _patron(v: dict[str, Any]) -> str:
    """Una lista de paneles con los rótulos literales de la figura: contraste (dos lados enfrentados), cadena
    (eslabones), ciclo (cadena que vuelve al principio) o radial (un centro y lo que sale de él).

    Antes de explicar nada se ven todos los títulos (la estructura entera); después, la pieza de la que se
    habla se abre y las demás quedan en su título: se ve dónde estamos y qué se ha dicho ya.
    """
    pz = v.get("pieces") or []
    modo = v.get("mode") or "titulo"
    activa = int(v.get("active") if v.get("active") is not None else -1)
    filas = []
    plantilla = str((v.get("spec") or {}).get("plantilla") or "")
    for j, p in enumerate(pz):
        if modo == "pieza":
            estado = "on" if j == activa else "visto" if j < activa else "falta"
        else:
            # Al presentar la estructura, las piezas entran una a una: las que aún no han entrado guardan su sitio.
            estado = "visto" if (modo != "titulo" or v.get("shown") is None or j < int(v.get("shown"))) else "visto aun-no"
        if v.get("patron") == "iceberg":
            # La línea de flotación: arriba lo que se ve, debajo lo que lo sostiene, cada parte con su rótulo.
            marco = v.get("marco") or {}
            if j == 0 and marco.get("superficie"):
                filas.append(f'<div class="cs-ice">{_e(marco.get("superficie"))}</div>')
            if j == int(marco.get("corte") or 0):
                filas.append(f'<div class="cs-ice fondo">{_e(marco.get("fondo"))}</div>')
        filas.append(_panel(p, j, estado, _ancho_nivel(plantilla, j, len(pz))))
    pie = f'<p class="cs-pie">{_e(v.get("pie"))}</p>' if modo == "pie" and v.get("pie") else ""
    if modo == "pie" and K.figura_entera(v):
        # El esquema completo, como en la web: todas las piezas abiertas a la vez y, debajo, el pie.
        paneles = "".join(_panel(p, j, "on", _ancho_nivel(plantilla, j, len(pz))) for j, p in enumerate(pz))
        return _centro(v) + f'<div class="cs-pat entero p-{_e(v.get("patron"))} pl-{_e(plantilla)} n-{len(pz)}">{paneles}</div>{pie}'
    if modo == "pie" and not _recapitula(v):
        return _centro(v) + pie  # con el pie, la recapitulación de títulos ya sería demasiado texto a la vez
    abierto = " abierto" if (v.get("patron") == "ciclo" and v.get("vuelta") == 0) else ""  # la flecha de vuelta aún no se ha dibujado
    return _centro(v) + f'<div class="cs-pat p-{_e(v.get("patron"))} pl-{_e(plantilla)} n-{len(pz)}{abierto}">{"".join(filas)}</div>{pie}'


def _matriz(v: dict[str, Any]) -> str:
    """Dos ejes y cuatro cuadrantes, con el nombre de cada extremo en su sitio; el cuadrante del que se habla, encendido."""
    pz = v.get("pieces") or []
    ejes = (v.get("marco") or {}).get("ejes") or {}
    modo = v.get("mode") or "titulo"
    activa = int(v.get("active") if v.get("active") is not None else -1)
    celdas_html: list[str] = []
    for j, p in enumerate(pz[:4]):
        estado = ("on" if j == activa else "visto" if j < activa else "falta") if modo == "pieza" else "visto"
        if modo == "titulo" and v.get("shown") is not None and j >= int(v.get("shown")):
            estado += " aun-no"
        # Los títulos de los cuadrantes se ven todos juntos al principio; después la cuadrícula solo sitúa (el texto va en la tarjeta).
        rotulo = f'<b>{_rotulo(p.get("t"))}</b>' if modo == "titulo" else ""
        celdas_html.append(f'<div class="cs-cel {estado} tn-{_e(p.get("tone") or "a")}"><i>{j + 1}</i>{rotulo}</div>')
    x, y = (ejes.get("x") or ["", ""]), (ejes.get("y") or ["", ""])
    if modo == "pie":
        return ""  # el pie se lee solo: la cuadrícula ya se ha visto y recorrido
    if modo == "pieza" and 0 <= activa < 4:
        # Recorriéndola, cada cuadrante se sitúa con sus dos coordenadas (los rótulos de los ejes) y un mini-mapa.
        mini = "".join(f'<i class="{"on" if j == activa else ""}"></i>' for j in range(4))
        return (
            f'<div class="cs-coord"><div class="cs-mini">{mini}</div>'
            f'<div><span>{_e(x[activa % 2])}</span><span>{_e(y[activa // 2])}</span></div></div>'
        )
    c = [celdas_html[j] if j < len(celdas_html) else "" for j in range(4)]
    return (
        '<div class="cs-mat">'
        # Los nombres de los dos ejes, con su flecha (→ columnas, ↓ filas), y la tabla: todo en horizontal para que quepa.
        + f'<div class="cs-mat-n"><em class="x">{_e(ejes.get("x_nombre"))}</em><em class="y">{_e(ejes.get("y_nombre"))}</em></div>'
        + f'<span></span><span class="cs-mat-h">{_e(x[0])}</span><span class="cs-mat-h">{_e(x[1])}</span>'
        + f'<span class="cs-mat-v">{_e(y[0])}</span>{c[0]}{c[1]}'
        + f'<span class="cs-mat-v">{_e(y[1])}</span>{c[2]}{c[3]}'
        + "</div>"
    )


def _espectro(v: dict[str, Any]) -> str:
    """Una recta entre dos polos con cada posición marcada donde la figura la pone; la posición de la que se habla, encendida."""
    marco = v.get("marco") or {}
    polos = marco.get("polos") or ["", ""]
    pos = marco.get("pos") or []
    modo = v.get("mode") or "titulo"
    activa = int(v.get("active") if v.get("active") is not None else -1)
    puntos = ""
    for j, p in enumerate(v.get("pieces") or []):
        estado = ("on" if j == activa else "visto" if j < activa else "falta") if modo == "pieza" else "visto"
        if modo == "titulo" and v.get("shown") is not None and j >= int(v.get("shown")):
            estado += " aun-no"
        x = 4 + 92 * float(pos[j] if j < len(pos) else 0.5)
        puntos += f'<i class="{estado} tn-{_e(p.get("tone") or "a")}" style="left:{x:.1f}%">{j + 1}</i>'
    return (
        '<div class="cs-esp">'
        + f'<div class="cs-esp-polos"><span>{_e(polos[0])}</span><span>{_e(polos[1])}</span></div>'
        + f'<div class="cs-esp-linea">{puntos}</div></div>'
    )


def _cifras(v: dict[str, Any]) -> str:
    """El número, enorme, y debajo qué mide. Antes de recorrerlas, todas las cifras juntas."""
    pz = v.get("pieces") or []
    modo = v.get("mode") or "titulo"
    activa = int(v.get("active") if v.get("active") is not None else -1)
    if modo == "pieza" and 0 <= activa < len(pz):
        p = pz[activa]
        return f'<div class="cs-cifra tn-{_e(p.get("tone") or "a")}"><b>{_rotulo(p.get("t"))}</b><span>{_e(p.get("d"))}</span></div>'
    visibles = int(v.get("shown")) if (modo == "titulo" and v.get("shown") is not None) else len(pz)
    return '<div class="cs-cifras">' + "".join(f'<b class="tn-{_e(p.get("tone") or "a")}{" aun-no" if j >= visibles else ""}">{_e(p.get("t"))}</b>' for j, p in enumerate(pz)) + "</div>"


def _stage_figura(v: dict[str, Any], tag: str) -> tuple[str, str]:
    spec = v.get("spec") or {}
    modo = v.get("mode") or "titulo"
    patron = v.get("patron")
    titulo = f'<h2 class="cs-fig-title">{_e(v.get("title"))}</h2>' if v.get("title") else ""
    pie = f'<p class="cs-pie">{_e(v.get("pie"))}</p>' if modo == "pie" else ""
    if en_escena(v):
        # El dibujo, en grande, y debajo lo que la voz está diciendo de la pieza encendida.
        pz = v.get("pieces") or []
        j = int(v.get("active") if v.get("active") is not None else -1)
        if modo == "pieza" and 0 <= j < len(pz):
            lineas = [str(x) for x in [pz[j].get("d"), *(pz[j].get("items") or [])] if x][:1]  # el resto se oye: la lista entera está en la web
        else:
            lineas = [str(v.get("pie") or "")] if modo == "pie" else [str(v.get("title") or "")]
        n = sum(T.n_words(x) for x in lineas)
        texto = "".join(f'<span class="ln">{_e(x)}</span>' for x in lineas if x)
        clase = "tit" if modo == "titulo" else "xxl" if n > 21 else "xl"
        return (
            f'<div class="cs-comp cs-esc">{_kicker(v.get("kicker"), icono=str(patron or ""))}<div class="esc"></div></div><div class="cs-voz"><p class="cs-kin {clase}">{texto}</p></div>',
            f"m-{modo} con-comp con-esc visual",
        )
    if patron in LISTAS:
        # Mientras se recorre, el título de la figura ya se ha visto: el sitio es para la pieza.
        entero = " con-entero" if modo == "pie" and K.figura_entera(v) else ""
        return _kicker(v.get("kicker"), icono=str(patron or "")) + ("" if modo == "pieza" else titulo) + _patron(v), f"m-{modo} con-patron{entero}"
    if patron in ("matriz", "espectro"):
        forma = _matriz(v) if patron == "matriz" else _espectro(v)
        return _kicker(v.get("kicker"), icono=str(patron or "")) + titulo + forma + (_tarjeta(v) if modo == "pieza" else pie), f"m-{modo} con-forma"
    if patron == "cifra":
        return _kicker(v.get("kicker"), icono=str(patron or "")) + titulo + _cifras(v) + pie, f"m-{modo} con-forma"
    silueta = f'<div class="cs-sil"><div class="dg" data-plantilla="{_e(spec.get("plantilla"))}"><div id="cs-dg"></div></div></div>'
    resto = _tarjeta(v) if modo == "pieza" else pie
    return _kicker(v.get("kicker"), icono="silueta") + titulo + f'<div class="cs-figrow">{silueta}{resto}</div>', f"m-{modo}"


def iniciales(autor: str) -> list[str]:
    """Las iniciales de cada autor del libro, para su medallón: «Chip Heath y Dan Heath» → ["CH", "DH"].
    Sale solo del nombre que ya está en pantalla; hasta tres autores, y nada si el nombre no se deja partir."""
    nombres = [n.strip() for n in re.split(r"\s+y\s+|\s+&\s+|\s+and\s+|,|;", autor or "") if n.strip()]
    out = []
    for n in nombres[:3]:
        palabras = [w for w in re.split(r"[\s.\-]+", n) if w and w[0].isalpha() and w.lower() not in ("de", "del", "la", "van", "von", "da", "di", "jr", "dr")]
        if not palabras:
            return []
        out.append((palabras[0][0] + (palabras[-1][0] if len(palabras) > 1 else "")).upper())
    return out


def _medallon(v: dict[str, Any]) -> str:
    """El autor sin foto: un medallón con sus iniciales. Cuando no hay un retrato con licencia libre (lo normal),
    el crédito no se queda en solo texto y no se usa ninguna imagen de derechos dudosos."""
    ini = iniciales(str(v.get("author") or ""))
    if not ini:
        return ""
    return '<div class="cs-medallones">' + "".join(f"<span>{_e(x)}</span>" for x in ini) + "</div>"


def _indice(v: dict[str, Any]) -> str:
    """El índice del vídeo junto al crédito: los tramos que vienen, numerados (rótulos de formato)."""
    tramos = v.get("indice") or []
    if not tramos:
        return ""
    items = "".join(f"<li><i>{j + 1}</i><b>{_e(t)}</b></li>" for j, t in enumerate(tramos))
    return f'<div class="cs-indice"><span>{_e(v.get("indice_rotulo"))}</span><ol>{items}</ol></div>'


def _stage_credito(v: dict[str, Any], tag: str) -> tuple[str, str]:
    rotulo = v.get("kicker") if v.get("kicker") != tag else K.ROTULOS["credito"]
    autor = f'<div class="cs-author">{_e(v.get("author"))}</div>' if v.get("author") else ""
    return (
        (_foto(v, "retrato") or _medallon(v))
        + _kicker(rotulo, icono="credito")
        + f'<h1 class="cs-book{_largo(v.get("title", ""), 28, 52)}">{_e(v.get("title"))}</h1>'
        + autor
        + f'<div class="cs-eje">{_e(v.get("eje"))}</div>'
        + _indice(v),
        "con-indice" if v.get("indice") else "",
    )


def _stage_nodo(v: dict[str, Any], tag: str) -> tuple[str, str]:
    i, n = int(v.get("index") or 0), int(v.get("n") or 0)
    # «espera»: el texto ocupa ya su sitio pero aún no se ve (entra cuando la voz acaba de decir el título).
    texto = f'<p class="cs-node-d{" espera" if v.get("espera") else ""}">{_e(v.get("text"))}</p>' if v.get("text") else ""
    return (
        '<div class="cs-ruta"><div class="esc"></div></div>'
        + f'<div class="cs-parada">{i + 1} / {n}</div>'
        + f'<h2 class="cs-node-t">{_e(v.get("label"))}</h2>'
        + texto,
        "con-ruta",
    )


def _stage_cierre(v: dict[str, Any], tag: str) -> tuple[str, str]:
    autor = f'<span>{_e(v.get("author"))}</span>' if v.get("author") else ""
    seguir = f'<div class="cs-seguir">{_e(v.get("cta"))}</div>' if v.get("cta") else ""
    recuerda = ""
    if v.get("recuerda"):
        antes = f'<em>{_e(v.get("recuerda_antes"))}</em>' if v.get("recuerda_antes") else ""
        largo = " largo" if T.n_words(str(v.get("recuerda"))) + T.n_words(str(v.get("recuerda_antes") or "")) > 22 else ""
        recuerda = f'<div class="cs-recuerda{largo}"><small>{_e(v.get("recuerda_rotulo"))}</small>{antes}<p>{_e(v.get("recuerda"))}</p></div>'
    return (
        recuerda
        + '<div class="cs-lockup"><div class="cs-mark">§</div><div>'
        + f'<div class="cs-wordmark">{_e(v.get("brand"))}</div>'
        + f'<div class="cs-lema">{_e(v.get("lema"))}</div></div></div>'
        + f'<div class="cs-cta">{_e(v.get("said"))}</div>'
        + seguir
        + f'<div class="cs-from"><b>{_e(v.get("title"))}</b>{autor}</div>',
        "",
    )


def _stage_portada(v: dict[str, Any], tag: str) -> tuple[str, str]:
    if v.get("fig"):
        # El tema, enorme, y el dibujo de la lección: en pequeño se reconoce la forma; una frase entera, no.
        return (
            f'<div class="cs-chip">{_e(v.get("tag"))}</div><h1 class="cs-cover{_largo(v.get("tema", ""), 18, 40)}">{_e(v.get("tema"))}</h1>'
            '<div class="cs-esc"><div class="esc"></div></div>',
            "con-port",
        )
    tema = f'<div class="cs-cover-tema">{_e(v.get("tema"))}</div>' if v.get("tema") else ""
    return (
        f'<div class="cs-chip">{_e(v.get("tag"))}</div>'
        + f'<h1 class="cs-cover{_largo(v.get("text", ""), 70, 110)}">{_e(v.get("text"))}</h1>'
        + tema,
        "",
    )


STAGES = {
    "c-frase": _stage_frase,
    "c-pausa": _stage_pausa,
    "c-figura": _stage_figura,
    "c-credito": _stage_credito,
    "c-nodo": _stage_nodo,
    "c-cierre": _stage_cierre,
    "c-portada": _stage_portada,
}

# En estas escenas el crédito ya es el contenido: el pie sobra.
_SIN_PIE = ("c-credito", "c-cierre")


def palabras_en_pantalla(kind: str, view: dict[str, Any]) -> int:
    """Palabras de contenido a la vista en un estado (sin marca, rótulos ni el crédito del pie)."""
    v = view
    if kind == "c-frase":
        paginas = v.get("pages") or [[0, 0]]
        a, b = paginas[min(int(v.get("page") or 0), len(paginas) - 1)]
        fig = v.get("fig") or {}
        rotulos = T.n_words(str(fig.get("title") or "")) + sum(T.n_words(str(p.get("t") or "")) for p in fig.get("pieces") or [])
        rotulos += T.n_words(str(fig.get("centro") or "")) + T.n_words(str(fig.get("centro_sub") or "")) + sum(T.n_words(str(x)) for x in fig.get("polos") or [])
        visto = int(v.get("shown") or 0)
        if v.get("visual") and not v.get("limpia"):
            a, b = subtitulo(v)
            return b - a + rotulos
        return max(0, min(b, visto) - a) + rotulos
    if kind == "c-pausa":
        return T.n_words(str(v.get("question") or ""))
    if kind == "c-figura":
        patron, modo = v.get("patron"), v.get("mode")
        en_lista = patron in LISTAS
        titulo = 0 if (en_lista and modo == "pieza") else T.n_words(str(v.get("title") or ""))
        pz = v.get("pieces") or []
        j = int(v.get("active") if v.get("active") is not None else -1)
        marco = v.get("marco") or {}
        ejes = marco.get("ejes") or {}
        # El marco de la figura (centro, polos, extremos de los ejes) está siempre a la vista.
        fijo = sum(T.n_words(str(x)) for x in [marco.get("centro"), marco.get("centro_sub"), marco.get("superficie"), marco.get("fondo"), *(marco.get("polos") or []), *(ejes.get("x") or []), *(ejes.get("y") or []), ejes.get("x_nombre"), ejes.get("y_nombre")] if x)
        rotulos_todos = sum(T.n_words(str(x.get("t") or "")) for x in pz)
        if modo == "pieza":
            p = pz[j] if 0 <= j < len(pz) else {}
            propia = sum(T.n_words(str(x)) for x in [p.get("t"), p.get("d"), *(p.get("items") or [])] if x)
            if patron == "cifra":
                return titulo + propia
            if patron == "matriz":
                x, y = (ejes.get("x") or ["", ""]), (ejes.get("y") or ["", ""])
                return titulo + T.n_words(str(x[j % 2])) + T.n_words(str(y[(j // 2) % 2])) + propia
            vistos = sum(T.n_words(str(x.get("t") or "")) for x in pz[:j]) if en_lista else 0
            return titulo + fijo + vistos + propia
        if patron == "cifra" or (patron == "matriz" and modo == "titulo"):
            rotulos = rotulos_todos
        elif en_lista and (modo != "pie" or _recapitula(v)):
            rotulos = rotulos_todos
        else:
            rotulos = 0
        if modo == "pie" and K.figura_entera(v):
            rotulos = sum(T.n_words(str(x)) for q in pz for x in [q.get("t"), q.get("d"), *(q.get("items") or [])] if x)
        if patron == "matriz" and modo == "pie":
            fijo = 0
        return titulo + fijo + rotulos + (T.n_words(str(v.get("pie") or "")) if modo == "pie" else 0)
    if kind == "c-nodo":
        return T.n_words(str(v.get("label") or "")) + T.n_words(str(v.get("text") or ""))
    if kind == "c-credito":
        return T.n_words(str(v.get("title") or "")) + T.n_words(str(v.get("author") or ""))
    if kind == "c-cierre":
        return T.n_words(str(v.get("said") or "")) + T.n_words(str(v.get("cta") or "")) + T.n_words(str(v.get("recuerda") or "")) + T.n_words(str(v.get("recuerda_antes") or ""))
    if kind == "c-portada":
        return T.n_words(str(v.get("text") or ""))
    return 0


CARRIL_MIN = 4  # con menos tramos, la pieza es tan corta que el mapa no orienta


def capitulos(pieza: K.Pieza) -> list[tuple[int, int, float]]:
    """Los tramos de la pieza: (primera escena, última escena, segundos estimados). Un tramo es una racha de escenas
    de la misma sección (cada párrafo de la explicación, el suyo); el crédito del libro no abre tramo y el cierre no cuenta."""
    tramos: list[list[Any]] = []
    for i, s in enumerate(pieza.scenes):
        if s.kind == "c-cierre":
            break
        seccion = s.section
        # Cada párrafo de la explicación es su tramo: en una pieza larga, es donde más se agradece ver que se avanza.
        mismo = seccion == tramos[-1][3] and seccion != "Explicación" if tramos else False
        if tramos and (s.kind == "c-credito" or mismo or (seccion == "Respuesta" and tramos[-1][3] == "Pregunta")):
            tramos[-1][1] = i
            tramos[-1][2] += s.estimated_seconds
        else:
            tramos.append([i, i, s.estimated_seconds, seccion])
    return [(a, b, float(d)) for a, b, d, _ in tramos]


def _carril(pieza: K.Pieza, escena: int) -> str:
    """El mapa de la pieza bajo la cabecera: un tramo por sección, tan ancho como dura. Hechos, en curso y por venir.
    No lleva texto: dice cuánto queda y que lo que viene es otra cosa, no qué es."""
    tramos = capitulos(pieza)
    if len(tramos) < CARRIL_MIN:
        return ""
    marcas = []
    for a, b, d in tramos:
        estado = "hecho" if escena > b else "en" if a <= escena <= b else ""
        marcas.append(f'<i class="{estado}" style="flex-grow:{max(d, 1.5):.1f}"></i>')
    return f'<div class="cs-carril">{"".join(marcas)}</div>'


def frame_html(
    pieza: K.Pieza, kind: str, view: dict[str, Any], aspecto: str = "9:16", motivo: int = 0,
    desde: dict[str, Any] | None = None, tween: float | None = None, escena: int | None = None,
    dibujo: dict[str, Any] | None = None,
) -> str:
    """HTML completo de un fotograma. Sin red: todo se carga del repositorio.

    Con `desde` y `tween` es un fotograma **intermedio**: el estado `view`, con sus paneles a medio camino entre
    donde estaban en `desde` y donde van (ver `mover` en compartir.js). El texto es siempre el de `view`.
    `dibujo` sustituye los datos de la escena dibujada (ver `pieza_vivas`)."""
    stage_fn = STAGES.get(kind)
    if stage_fn is None:
        raise ValueError(f"Plantilla de escena desconocida: {kind!r}")
    tag = K.ROTULOS.get(pieza.tipo, "").format(n=sum(1 for s in pieza.scenes if s.kind == "c-nodo"))
    cuerpo, clase_stage = stage_fn(view, tag)
    fantasma = ""
    if desde is not None and tween is not None:
        cuerpo_antes, clase_antes = stage_fn(desde, tag)
        fantasma = f'<main class="cs-stage cs-fantasma {clase_antes}">{cuerpo_antes}</main>'
    estado = {
        "tween": tween,
        "eje": pieza.eje,
        "spec": view.get("spec"),
        "order": view.get("order"),
        "n": view.get("n"),
        "active": view.get("active"),
        "shown": view.get("shown"),
        "escena": dibujo or datos_escena(kind, view),
    }
    libro = K.titulo_corto(pieza.book_title)
    pie = ""
    if kind not in _SIN_PIE:
        pie = f'<footer class="cs-foot"><b>{_e(libro)}</b>{" · " + _e(pieza.book_author) if pieza.book_author else ""}</footer>'
    estilo = view.get("style") or ""
    carril = _carril(pieza, escena) if escena is not None and kind != "c-cierre" else ""
    ar = aspecto.replace(":", "x")
    return f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="{(REPO_ROOT / 'styles.css').as_uri()}">
<link rel="stylesheet" href="{(ASSETS / 'compartir.css').as_uri()}">
</head>
<body class="cs ar-{_e(ar)} k-{_e(kind)} st-{_e(estilo)} motivo-{int(motivo) % 4}">
<div class="cs-frame">
  <div class="cs-bg"></div><div class="cs-shade"></div>
  <header class="cs-top"><span class="cs-brand"><i>§</i>{_e(K.ROTULOS["marca"])}</span><span class="cs-tag">{_e(tag if kind != "c-portada" else "")}</span></header>
  {carril}{fantasma}<main class="cs-stage {clase_stage}">{cuerpo}</main>
  {pie}
</div>
<script>window.__CS__ = {json.dumps(estado, ensure_ascii=False).replace("</", "<\\/")};</script>
<script src="{(REPO_ROOT / 'lib' / 'diagram.js').as_uri()}"></script>
<script src="{(REPO_ROOT / 'lib' / 'mapa.js').as_uri()}"></script>
<script src="{(ASSETS / 'iconos-lucide.js').as_uri()}"></script>
<script src="{(ASSETS / 'escena.js').as_uri()}"></script>
<script src="{(ASSETS / 'compartir.js').as_uri()}"></script>
</body></html>
"""


def pieza_pages(pieza: K.Pieza, aspecto: str = "9:16", motivo: int = 0) -> tuple[list[State], list[str]]:
    """Todos los estados de la pieza, en orden, con su HTML."""
    states: list[State] = []
    pages: list[str] = []
    for i, scene in enumerate(pieza.scenes):
        for st in scene_states(scene, i):
            states.append(st)
            pages.append(frame_html(pieza, scene.kind, st.view, aspecto, motivo, escena=i))
    return states, pages


PASOS_MOVIMIENTO = 8  # fotogramas intermedios por cada cambio de pieza de un esquema


def pieza_movimientos(pieza: K.Pieza, aspecto: str = "9:16", motivo: int = 0) -> dict[int, list[str]]:
    """Fotogramas intermedios para los cambios de pieza de un esquema en lista: índice del estado de llegada → sus HTML.

    Solo entre dos estados seguidos del mismo esquema, cuando el de llegada abre una pieza (o muestra el pie con la
    recapitulación) y los dos tienen los mismos paneles. Lo demás (otra figura, otra sección) entra como siempre."""
    estados: list[State] = []
    for i, scene in enumerate(pieza.scenes):
        estados += scene_states(scene, i)
    out: dict[int, list[str]] = {}
    for n in range(1, len(estados)):
        a, b = estados[n - 1], estados[n]
        ka, kb = pieza.scenes[a.scene_index].kind, pieza.scenes[b.scene_index].kind
        if en_escena(b.view) or ka != "c-figura" or kb != "c-figura" or b.view.get("patron") not in LISTAS:
            continue
        if b.view.get("mode") != "pieza" or a.view.get("title") != b.view.get("title"):
            continue
        if a.view.get("mode") == "titulo" and a.view.get("shown") not in (None, a.view.get("n")):
            continue  # la estructura aún se está construyendo
        out[n] = [frame_html(pieza, kb, b.view, aspecto, motivo, desde=a.view, tween=(k + 1) / (PASOS_MOVIMIENTO + 1), escena=b.scene_index) for k in range(PASOS_MOVIMIENTO)]
    return out


@dataclass
class EscenaViva:
    """Un dibujo que se mueve mientras dura: estados seguidos que enseñan la misma escena y solo cambian lo encendido.

    `renderer` sabe en qué segundo entra cada estado; con eso pide la página que se filma (`pagina`)."""

    estados: list[int]  # índices de los estados, en orden
    vacia: str  # el primer estado sin el dibujo: es lo que entra con la transición, y sobre ello se dibuja
    datos: dict[str, Any]
    sucesos: list[dict[str, Any]]  # uno por estado
    marcas: list[Any]  # de cada estado, su página: al cambiar, el dibujo lo acusa
    _html: Callable[[dict[str, Any], int], str]

    def pagina(self, segundos: list[float], ahora: float = 0.0, estado: int = 0) -> str:
        """La página con cada suceso en su segundo (desde que empieza a filmarse), pintada en `ahora`."""
        pasos = [round(t, 3) for a, b, t in zip(self.marcas, self.marcas[1:], segundos[1:]) if a != b]  # cada frase nueva
        ev = [{"t": -9.0, "on": [], "act": -1}]
        for t, s in zip(segundos, self.sucesos):
            if {k: ev[-1].get(k) for k in s} != s:
                ev.append({"t": round(max(t, 0.35), 3), **s})
        return self._html({**self.datos, "ev": ev, "pasos_t": pasos, "entra": 0.0, "ahora": round(ahora, 3)}, estado)


def pieza_vivas(pieza: K.Pieza, aspecto: str = "9:16", motivo: int = 0) -> list[EscenaViva]:
    """Las escenas dibujadas de la pieza, agrupando los estados seguidos que comparten dibujo (varios párrafos con el mismo esquema)."""
    estados: list[State] = []
    for i, scene in enumerate(pieza.scenes):
        estados += scene_states(scene, i)
    vivas: list[EscenaViva] = []
    clave_antes = None
    for n, st in enumerate(estados):
        scene = pieza.scenes[st.scene_index]
        datos = datos_escena(scene.kind, st.view)
        if not datos:
            clave_antes = None
            continue
        suceso = _suceso(scene.kind, st.view)
        fijo = {k: v for k, v in datos.items() if k != "ev"}
        marca = (st.scene_index, st.view.get("page"))
        # Con otro rótulo o en otra sección el fotograma entero entra empujando: es otra escena.
        clave = json.dumps([scene.section, scene.kind, st.view.get("kicker"), st.view.get("tema"), fijo], ensure_ascii=False, sort_keys=True)
        if clave == clave_antes and fijo["patron"] != "emblema" or (clave == clave_antes and vivas and estados[vivas[-1].estados[-1]].scene_index == st.scene_index):
            vivas[-1].estados.append(n)
            vivas[-1].sucesos.append(suceso)
            vivas[-1].marcas.append(marca)
            continue
        clave_antes = clave

        def pagina(d: dict[str, Any], k: int, _n: int = n) -> str:
            e = estados[_n + k]
            return frame_html(pieza, pieza.scenes[e.scene_index].kind, e.view, aspecto, motivo, escena=e.scene_index, dibujo=d)

        vivas.append(EscenaViva([n], pagina({**datos, "entra": 0.0, "ahora": -1.0}, 0), fijo, [suceso], [marca], pagina))
    return vivas


def portada_html(pieza: K.Pieza, aspecto: str = "9:16", motivo: int = 0) -> str:
    """La miniatura: el gancho, el libro y la marca en un solo fotograma pensado para verse pequeño."""
    return frame_html(pieza, "c-portada", dict(pieza.portada), aspecto, motivo)


def estados(scene: Scene) -> list[dict[str, Any]]:
    """Las vistas por las que pasa una escena (para medir cuánto texto hay a la vez)."""
    return [st.view for st in scene_states(scene, 0)]


def dependencias() -> list[Path]:
    return list(DEPENDENCIAS)
