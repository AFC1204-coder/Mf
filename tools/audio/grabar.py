"""Graba con Edge TTS las lecciones exportadas por `node tools/audio/estado.js --exportar f.json`.

    python tools/audio/grabar.py f.json carpeta

Deja <id>.mp3 (24 kHz, mono, 48 kbps) y <id>.h con la huella del texto grabado. Se puede relanzar: lo ya grabado con el
mismo texto no se repite. Requiere `edge-tts` (tools/video/requirements.txt).
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

VOZ, VELOCIDAD = "en-AU-WilliamMultilingualNeural", "-12%"
MINIMO = 20_000


async def grabar(lec, carpeta, sem):
    mp3, h = carpeta / f"{lec['id'].lower()}.mp3", carpeta / f"{lec['id'].lower()}.h"
    if mp3.exists() and h.exists() and h.read_text().strip() == lec["h"]:
        return True
    async with sem:
        for intento in range(5):
            try:
                tmp = mp3.with_suffix(".part")
                await edge_tts.Communicate(lec["texto"], voice=VOZ, rate=VELOCIDAD).save(str(tmp))
                if tmp.stat().st_size < MINIMO:
                    raise RuntimeError("audio vacío")
                tmp.replace(mp3)
                h.write_text(lec["h"])
                print("ok", lec["id"], flush=True)
                return True
            except Exception as e:  # red intermitente: se reintenta con espera creciente
                print("reintento", lec["id"], intento, repr(e)[:120], flush=True)
                await asyncio.sleep(3 * (intento + 1))
    print("FALLO", lec["id"], flush=True)
    return False


async def main():
    lecs, carpeta = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
    carpeta.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(6)
    r = await asyncio.gather(*(grabar(l, carpeta, sem) for l in lecs))
    print(f"FIN {sum(r)}/{len(r)}", flush=True)
    sys.exit(0 if all(r) else 1)


if __name__ == "__main__":
    asyncio.run(main())
