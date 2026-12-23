"""Sube los audios grabados (`audio/*.mp3`) a un cubo público de Cloudflare R2 y apunta allí el índice de la web.

    CLOUDFLARE_API_TOKEN=… python -m tools.audio.subir_r2 --cuenta <id de cuenta> --cubo mentefria-audio --base https://pub-….r2.dev/

El token necesita el permiso «Workers R2 Storage: Edit». Solo sube lo que falta o ha cambiado (compara la huella MD5 con
la etiqueta del cubo: dos grabaciones distintas pueden pesar lo mismo). Al terminar escribe `base` en `datos/audios.json`: desde ese momento la app pide los audios al
cubo y la carpeta `audio/` del repositorio deja de hacer falta.
"""

from __future__ import annotations

import argparse
import hashlib
import os
import sys
import time

import requests

from tools.audio import generar_audiolibro as G

API = "https://api.cloudflare.com/client/v4"


def _cabeceras() -> dict[str, str]:
    # En una sesión en la nube el token lo pone el proxy de red: basta un marcador.
    return {"Authorization": f"Bearer {os.getenv('CLOUDFLARE_API_TOKEN') or 'proxy-injected'}"}


def en_cubo(cuenta: str, cubo: str) -> dict[str, str]:
    """Lo que ya hay en el cubo: nombre → etiqueta (el MD5 del archivo, al subirse de una vez)."""
    hay: dict[str, str] = {}
    cursor = ""
    while True:
        r = requests.get(f"{API}/accounts/{cuenta}/r2/buckets/{cubo}/objects", headers=_cabeceras(), params={"per_page": 1000, **({"cursor": cursor} if cursor else {})}, timeout=60)
        r.raise_for_status()
        d = r.json()
        for o in d.get("result") or []:
            hay[str(o.get("key"))] = str(o.get("etag") or "").strip('"').lower()
        info = d.get("result_info") or {}
        cursor = str(info.get("cursor") or "")
        if not cursor or not info.get("is_truncated"):
            return hay


def subir(cuenta: str, cubo: str, nombre: str, datos: bytes, intentos: int = 4) -> None:
    for n in range(intentos):
        try:
            r = requests.put(f"{API}/accounts/{cuenta}/r2/buckets/{cubo}/objects/{nombre}", headers={**_cabeceras(), "Content-Type": "audio/mpeg"}, data=datos, timeout=120)
            if r.ok:
                return
            if r.status_code < 500 and r.status_code != 429:
                raise RuntimeError(f"{r.status_code}: {r.text[:200]}")
        except requests.RequestException:
            if n == intentos - 1:
                raise
        time.sleep(2 * (n + 1))
    raise RuntimeError(f"no se pudo subir {nombre}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.audio.subir_r2", description=__doc__.split("\n")[0])
    ap.add_argument("--cuenta", required=True, help="Id de la cuenta de Cloudflare.")
    ap.add_argument("--cubo", required=True)
    ap.add_argument("--base", required=True, help="Dirección pública del cubo, acabada en «/» (https://pub-….r2.dev/).")
    args = ap.parse_args(argv)
    indice = G.leer_indice()
    hay = en_cubo(args.cuenta, args.cubo)
    subidos = fallidos = 0
    espera = indice.get("por_subir") or {}
    ids = sorted({*indice["lecciones"], *espera})
    for leccion_id in ids:
        mp3 = G.SALIDA / f"{leccion_id}.mp3"
        if not mp3.is_file():
            if f"{leccion_id}.mp3" not in hay:
                print(f"  ✗ {leccion_id}: no está ni en audio/ ni en el cubo", flush=True)
                fallidos += 1
            continue
        datos = mp3.read_bytes()
        if hay.get(mp3.name) == hashlib.md5(datos).hexdigest():
            if leccion_id in espera:
                G.anotar(leccion_id, espera[leccion_id])  # se subió en otra ocasión y no llegó a apuntarse
            continue
        try:
            subir(args.cuenta, args.cubo, mp3.name, datos)
            subidos += 1
            if leccion_id in espera:
                G.anotar(leccion_id, espera[leccion_id])  # ya está arriba: ahora sí, la app puede usarla
        except Exception as exc:  # noqa: BLE001 (un archivo que falla no detiene la subida)
            print(f"  ✗ {mp3.name}: {exc}", flush=True)
            fallidos += 1
    print(f"Subidos {subidos}, ya estaban {len(ids) - subidos - fallidos}, fallidos {fallidos}.", flush=True)
    if fallidos:
        print("El índice no se toca hasta que todo esté arriba: vuelve a lanzar la orden.", flush=True)
        return 1
    G.anotar(None, None, base=args.base)  # solo la base, y con cerrojo: puede haber una grabación en marcha apuntando lecciones
    print(f"datos/audios.json apunta a {args.base}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
