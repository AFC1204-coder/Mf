"""Una página para revisar de un vistazo lo que se ha renderizado, antes de publicarlo.

    python -m tools.video.revision_lote                       # todo lo que hay en tools/video/output
    python -m tools.video.revision_lote drive fluir           # solo esos libros (carpeta de cada uno)

Escribe `tools/video/output/revision.html` (y sus imágenes en `output/_revision/`). Por cada pieza: miniatura, hoja de
fotogramas, vídeo, duración, si pasó la escucha, si su texto es el que pasó la revisión de hechos, y los avisos del
control de calidad. Arriba, las que no se pueden publicar y por qué. Solo lee; no publica ni cambia nada.
"""

from __future__ import annotations

import argparse
import html
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from tools.audio.verificar import voz_al_dia

from . import revision_hechos as H
from .subir_youtube import OUTPUT

FOTOGRAMAS = 12  # por hoja, repartidos por todo el vídeo
LETRA_MIN = 30


def piezas(output: Path, libros: list[str]) -> list[dict[str, Any]]:
    """Las piezas con vídeo de los manifiestos, con lo que cada una tiene anotado a su lado."""
    salida = []
    for mf in sorted(output.glob("*/compartir/*/manifiesto.json")):
        slug = mf.parent.parent.parent.name
        if libros and slug not in libros:
            continue
        datos = json.loads(mf.read_text(encoding="utf-8"))
        for x in datos.get("piezas") or []:
            base = mf.parent / x["clave"]
            fila = {"slug": slug, "libro": datos.get("titulo") or slug, "libro_id": datos.get("libro_id"), "aspecto": datos.get("aspecto"), "clave": x["clave"], "titulo": x.get("titulo") or x["clave"], "base": base, "error": x.get("detalle") if x.get("estado") == "error" else ""}
            if not x.get("video") or not (base / "video.mp4").is_file():
                if fila["error"]:
                    salida.append(fila | {"video": None})
                continue
            estado = json.loads((base / "pieza.json").read_text(encoding="utf-8"))
            salida.append(fila | {"video": base / "video.mp4", "duracion_s": estado.get("duracion_s") or 0.0, "avisos": estado.get("avisos") or [], "letra_min": estado.get("letra_min")})
    return salida


def hoja(video: Path, duracion_s: float, destino: Path, columnas: int = 6) -> Path:
    """La hoja de fotogramas del vídeo ya montado (no de las capturas: es lo que verá la gente). Se reutiliza si está al día."""
    if destino.is_file() and destino.stat().st_mtime >= video.stat().st_mtime:
        return destino
    destino.parent.mkdir(parents=True, exist_ok=True)
    paso = max(duracion_s, 1.0) / FOTOGRAMAS
    # Un fotograma del centro de cada tramo, saltando directamente a él: decodificar el vídeo entero costaba más que todo lo demás.
    entradas: list[str] = []
    for i in range(FOTOGRAMAS):
        entradas += ["-ss", f"{paso * (i + 0.5):.2f}", "-i", str(video)]
    filtros = "".join(f"[{i}:v]trim=end_frame=1,scale=-2:360,setsar=1[f{i}];" for i in range(FOTOGRAMAS))
    sitios = "|".join(f"{'+'.join(['w0'] * (i % columnas)) or '0'}_{'+'.join(['h0'] * (i // columnas)) or '0'}" for i in range(FOTOGRAMAS))
    filtros += "".join(f"[f{i}]" for i in range(FOTOGRAMAS)) + f"xstack=inputs={FOTOGRAMAS}:layout={sitios}"
    subprocess.run(["ffmpeg", "-y", "-v", "error", *entradas, "-filter_complex", filtros, "-frames:v", "1", "-q:v", "4", str(destino)], check=True, capture_output=True)
    return destino


def problemas(p: dict[str, Any], hechos: tuple[str, list[str]]) -> tuple[list[str], list[str]]:
    """(lo que impide publicarla, lo que conviene mirar)."""
    if not p["video"]:
        return [f"no se ha renderizado: {p['error']}"], []
    impide = [] if hechos[0] == H.VIGENTE else [H.MOTIVOS[hechos[0]] + (f": «{hechos[1][0]}»" + (f" y {len(hechos[1]) - 1} más" if len(hechos[1]) > 1 else "") if hechos[1] else "")]
    if p["error"]:
        impide.append(f"el último intento falló y el vídeo es anterior: {p['error']}")
    voz = voz_al_dia(p["video"])
    mirar = [a.removeprefix("[aviso] ").removeprefix(f"{p['clave']} · ") for a in p["avisos"]]  # ya se ve de qué pieza son
    if voz is None:
        impide.append("nadie ha escuchado este vídeo (o ha cambiado después)")
    else:
        if not voz.get("ok"):
            impide.append(f"la escucha falló: {'; '.join(voz.get('no_se_oye') or []) or 'no se parece al guion'}")
        mirar += [f"escucha: {a}" for a in voz.get("avisos") or []]
    if p["letra_min"] and p["letra_min"] < LETRA_MIN:
        mirar.append(f"hay texto de {p['letra_min']:g} px (mínimo recomendado: {LETRA_MIN})")
    return impide, mirar


def estado_hechos(filas: list[dict[str, Any]]) -> dict[Path, tuple[str, list[str]]]:
    """El guion renderizado de cada pieza contra la revisión de hechos de su libro."""
    from .corpus import load_book

    salida: dict[Path, tuple[str, list[str]]] = {}
    for ident in dict.fromkeys(p["libro_id"] for p in filas if p["video"]):
        b = load_book(ident)
        r = H.revisado(b.titulo, [l.id for l in b.lessons], preguntas={q.id: l.id for l in b.lessons for q in l.preguntas})
        for p in filas:
            if p["libro_id"] == ident and p["video"]:
                salida[p["base"]] = H.estado(json.loads((p["base"] / "script.json").read_text(encoding="utf-8")), r)
    return salida


CSS = """
:root{--f:#f6f4ef;--t:#1d1c1a;--s:#6b675f;--c:#fff;--l:#ddd8cd;--mal:#a3301f;--ok:#28704a;--ojo:#8a6410}
@media (prefers-color-scheme:dark){:root{--f:#141413;--t:#ece8df;--s:#a09a8d;--c:#1e1d1b;--l:#37342e;--mal:#f08a78;--ok:#7fcaa0;--ojo:#e0b65a}}
body{margin:0 auto;max-width:1180px;padding:28px 20px 60px;background:var(--f);color:var(--t);font:16px/1.5 system-ui,sans-serif}
h1{font-size:1.6rem;margin:0 0 4px}h2{font-size:1.2rem;margin:36px 0 10px}.r{color:var(--s);margin:0 0 20px}
article{background:var(--c);border:1px solid var(--l);border-radius:8px;padding:16px;margin:0 0 16px}
h3{font-size:1rem;margin:0}.d{color:var(--s);font-size:.875rem;margin:2px 0 10px}
.m{display:flex;gap:12px;align-items:flex-start}.m>img{height:150px;border-radius:4px}.m>a{flex:1;min-width:0}.m>a img{width:100%;border-radius:4px;display:block}
ul{margin:10px 0 0;padding-left:20px;font-size:.9rem;overflow-wrap:anywhere}.mal{color:var(--mal)}.ok{color:var(--ok)}.ojo{color:var(--ojo)}
video{max-height:420px;max-width:100%;margin-top:10px}summary{cursor:pointer;font-size:.9rem;margin-top:10px}
@media (max-width:640px){.m{flex-direction:column}}
"""


def pagina(filas: list[dict[str, Any]], hechos: dict[Path, tuple[str, list[str]]], output: Path) -> str:
    e = html.escape
    rel = lambda r: e(str(r.relative_to(output)))  # noqa: E731
    bloques: dict[str, list[str]] = {}
    listas = 0
    for p in sorted(filas, key=lambda p: p["libro"]):
        impide, mirar = problemas(p, hechos.get(p["base"], (H.SIN_INFORME, [])))
        listas += not impide
        titulo = f'<h3>{e(p["titulo"])}</h3>'
        cuerpo = ""
        if p["video"]:
            s = int(p["duracion_s"])
            titulo += f'<p class="d">{s // 60}:{s % 60:02d} min · {e(p["aspecto"] or "")} · {e(p["clave"])}</p>'
            cuerpo = f'<div class="m"><img src="{rel(p["base"] / "miniatura.png")}" alt="Miniatura" loading="lazy"><a href="{rel(p["hoja"])}"><img src="{rel(p["hoja"])}" alt="Fotogramas del vídeo" loading="lazy"></a></div><details><summary>Ver el vídeo</summary><video controls preload="none" src="{rel(p["video"])}"></video></details>'
        notas = "".join(f'<li class="mal">{e(x)}</li>' for x in impide) + "".join(f'<li class="ojo">{e(x)}</li>' for x in mirar)
        bloques.setdefault(p["libro"], []).append(f'<article>{titulo}{cuerpo}<ul>{notas or "<li class=ok>Lista: texto revisado, voz comprobada y nada tapado.</li>"}</ul></article>')
    cuerpo = "".join(f"<h2>{e(l)}</h2>{''.join(b)}" for l, b in bloques.items())
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revisión de vídeos</title><style>{CSS}</style></head><body><h1>Revisión de vídeos</h1><p class="r">{len(filas)} piezas · {listas} listas para publicar · {len(filas) - listas} retenidas. En rojo, lo que impide publicar; en ocre, lo que conviene mirar.</p>{cuerpo}</body></html>\n'


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.revision_lote", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*", help="Carpetas de libro dentro de output (por defecto, todas).")
    args = ap.parse_args(argv)
    filas = piezas(OUTPUT, args.libros)
    if not filas:
        print("No hay piezas renderizadas.")
        return 1

    def con_hoja(p: dict[str, Any]) -> None:
        if p["video"]:
            p["hoja"] = hoja(p["video"], p["duracion_s"], OUTPUT / "_revision" / f"{p['slug']}-{p['base'].parent.name}-{p['clave']}.jpg", columnas=4 if p["aspecto"] == "16:9" else 6)

    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(con_hoja, filas))
    destino = OUTPUT / "revision.html"
    destino.write_text(pagina(filas, estado_hechos(filas), OUTPUT), encoding="utf-8")
    print(f"{len(filas)} piezas → {destino}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
