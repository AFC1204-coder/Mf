"""Página de revisión de un lote: todo lo que hay que mirar antes de decidir si se publica, en un solo archivo local.

La escribe `cli lote` al terminar, en `tools/video/output/lotes/<nombre>/index.html`. Se abre con doble clic, sin servidor ni
red: los vídeos y las imágenes se enlazan con rutas relativas. No decide nada: enseña el estado que ya calculó el lote.
"""

from __future__ import annotations

import os
from concurrent.futures import ThreadPoolExecutor
from html import escape
from pathlib import Path
from typing import Any
from urllib.parse import quote

from . import referencia as REF
from . import vigencia as V

ORDEN = ("espera una decisión", "retenida", "fallo", "espera revisión", "pendiente", "lista")  # lo que pide algo de ti, primero
TIPOS = {"presentacion": "Presentación", "libro": "El libro", "recorrido": "Recorrido", "caso": "Caso", "fondo": "A fondo"}

CSS = """
:root{color-scheme:dark;--f:#0f1012;--t:#17191c;--l:#2a2d31;--x:#ece8df;--s:#a5a197;--ok:#7fbf8e;--mal:#e58b7b;--esp:#e0b95e}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--x);font:16px/1.5 system-ui,sans-serif}
main{max-width:1180px;margin:auto;padding:28px 20px 80px}h1{font-size:28px;margin:0 0 4px}h2{font-size:21px;margin:44px 0 2px}
p{margin:6px 0}.s{color:var(--s)}nav{position:sticky;top:0;background:var(--f);padding:12px 0;display:flex;gap:8px;flex-wrap:wrap;z-index:2}
nav button{font:inherit;color:inherit;background:var(--t);border:1px solid var(--l);border-radius:99px;padding:6px 14px;cursor:pointer}
nav button[aria-pressed=true]{border-color:var(--x)}
article{background:var(--t);border:1px solid var(--l);border-radius:12px;padding:16px;margin:14px 0;display:grid;grid-template-columns:260px 1fr;gap:18px}
article video,article .hueco{width:100%;border-radius:8px;background:#000;max-height:420px}.hueco{display:grid;place-items:center;min-height:120px;color:var(--s)}
h3{margin:0;font-size:18px}.e{font-weight:600}.e.lista{color:var(--ok)}.e.fallo,.e.retenida{color:var(--mal)}.e.espera{color:var(--esp)}
ul{margin:6px 0;padding-left:20px}.hoja{width:100%;border-radius:8px;margin-top:10px;display:block}
details{margin-top:8px}summary{cursor:pointer;color:var(--s)}pre{white-space:pre-wrap;font:15px/1.55 system-ui,sans-serif;background:var(--f);border-radius:8px;padding:14px}
a{color:inherit}@media(max-width:720px){article{grid-template-columns:1fr}}
"""

JS = """
const b=[...document.querySelectorAll('nav button')];
b.forEach(x=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-pressed',y===x));
document.querySelectorAll('article').forEach(a=>a.hidden=!!x.dataset.e&&a.dataset.e!==x.dataset.e);
document.querySelectorAll('section').forEach(s=>s.hidden=!!x.dataset.e&&!s.querySelector('article:not([hidden])'))});
"""


def _minutos(s: float) -> str:
    return f"{int(round(s)) // 60}:{int(round(s)) % 60:02d}"


def _ruta(archivo: Path, desde: Path) -> str:
    return quote(os.path.relpath(archivo, desde).replace(os.sep, "/"))


def _lista(cosas: list[str]) -> str:
    return "<ul>" + "".join(f"<li>{escape(c)}</li>" for c in cosas) + "</ul>" if cosas else ""


def _escucha(voz: dict[str, Any] | None, estado: str) -> str:
    if voz is None:
        return '<p class="s">Escucha: ' + ("sin hacer con este vídeo" if estado != "espera revisión" else "aún no hay vídeo") + "</p>"
    fuera = [f"no se oye: «{f}»" for f in voz.get("no_se_oye") or []]
    dicho = "se oye todo el guion" if voz.get("ok") else "no coincide con el guion"
    return f"<p>Escucha: {dicho} · parecido {float(voz.get('parecido') or 0):.0%} · idioma {escape(str(voz.get('idioma') or '?'))}</p>" + _lista(fuera)


def hojas(estado: dict[str, Any], carpeta: Path) -> dict[str, Path]:
    """La hoja de fotogramas de cada vídeo hecho. Va por la huella del vídeo: si no cambia, no se vuelve a sacar."""
    destino = carpeta / "hojas"
    piezas = {p["carpeta"]: Path(p["carpeta"]) for libro in estado["libros"] for p in libro["piezas"]}

    def una(dir_: Path) -> Path | None:
        datos = V._json(dir_ / "pieza.json")
        huella = (datos.get("archivos") or {}).get("video.mp4")
        if not huella or not V.archivos_intactos(dir_, datos):
            return None
        ruta = destino / f"{huella[:16]}.jpg"
        if not ruta.is_file():
            parcial = ruta.with_suffix(".parcial.jpg")
            REF.hoja(dir_ / "video.mp4", REF.instantes(dir_ / "video.srt", datos["duracion_s"]), parcial)
            os.replace(parcial, ruta)
        return ruta

    with ThreadPoolExecutor(max_workers=2) as grupo:
        return {clave: r for clave, r in zip(piezas, grupo.map(una, piezas.values())) if r}


def _pieza(p: dict[str, Any], hoja: Path | None, carpeta: Path) -> str:
    dir_ = Path(p["carpeta"])
    video = dir_ / "video.mp4"
    if hoja:  # el vídeo está y es el que dejó el montaje
        izquierda = f'<video controls preload="none" poster="{_ruta(dir_ / "miniatura.png", carpeta)}" src="{_ruta(video, carpeta)}"></video>'
        imagen = f'<img class="hoja" loading="lazy" alt="Fotogramas repartidos por el vídeo" src="{_ruta(hoja, carpeta)}">'
    else:
        izquierda, imagen = '<div class="hueco">Sin vídeo</div>', ""
    clase = "espera" if p["estado"].startswith("espera") else p["estado"]
    guion = dir_ / "guion.md"
    texto = f"<details><summary>Leer el guion</summary><pre>{escape(guion.read_text(encoding='utf-8'))}</pre></details>" if hoja and guion.is_file() else ""
    voz = V.escucha_al_dia(video) if hoja else None
    avisos = [a for a in p["avisos"] if not a.startswith("escucha:")] + list((voz or {}).get("avisos") or [])
    return (
        f'<article data-e="{escape(p["estado"])}"><div>{izquierda}</div><div>'
        f'<h3>{escape(p["titulo"])}</h3><p class="s">{escape(TIPOS.get(p["tipo"], p["tipo"]))} · {escape(p["aspecto"])}{" · " + _minutos(p["duracion_s"]) if p["duracion_s"] else ""}</p>'
        f'<p><span class="e {clase}">{escape(p["estado"].capitalize())}</span>{": " + escape(p["motivo"]) if p["motivo"] else ""}</p>'
        f'{_escucha(voz, p["estado"])}'
        + (f"<p>Avisos</p>{_lista(avisos)}" if avisos else "")
        + f"{imagen}{texto}</div></article>"
    )


def escribir(estado: dict[str, Any], carpeta: Path) -> Path:
    """`index.html` del lote, a partir de su `estado.json`."""
    imagenes = hojas(estado, carpeta)
    piezas = [p for libro in estado["libros"] for p in libro["piezas"]]
    cuenta = {e: n for e in ORDEN if (n := sum(p["estado"] == e for p in piezas))}
    botones = f'<button aria-pressed="true">Todas ({len(piezas)})</button>' + "".join(f'<button aria-pressed="false" data-e="{escape(e)}">{escape(e.capitalize())} ({n})</button>' for e, n in cuenta.items())
    cuerpo = []
    for libro in estado["libros"]:
        suyas = sorted(libro["piezas"], key=lambda p: ORDEN.index(p["estado"]))
        notas = [f"No se pudo leer: {libro['error']}"] if libro.get("error") else []
        notas += [f"{TIPOS.get(clave, clave)}: no sale, {motivo}" for clave, motivo in (libro.get("apartadas") or {}).items()]
        listas = sum(p["estado"] == "lista" for p in suyas)
        cuerpo.append(f'<section><h2>{escape(libro["titulo"])}</h2><p class="s">{escape(libro.get("autor") or "")} · {listas} de {len(suyas)} listas</p>{_lista(notas)}' + "".join(_pieza(p, imagenes.get(p["carpeta"]), carpeta) for p in suyas) + "</section>")
    revisar = f"<p>Guiones que esperan revisión de hechos:</p>{_lista([Path(p).name for p in estado['por_revisar']])}" if estado["por_revisar"] else ""
    html = (
        f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lote {escape(estado["lote"])}</title><style>{CSS}</style></head>'
        f'<body><main><h1>Lote {escape(estado["lote"])}</h1><p class="s">Actualizado el {escape(estado["actualizado"].replace("T", " a las "))}. Aquí no se publica nada.</p>{revisar}<nav>{botones}</nav>{"".join(cuerpo)}</main><script>{JS}</script></body></html>'
    )
    destino = carpeta / "index.html"
    parcial = carpeta / "index.parcial"
    parcial.write_text(html, encoding="utf-8")
    os.replace(parcial, destino)
    return destino
