"""Captura de fotogramas por el protocolo DevTools (CDP), con unos pocos Chrome a la vez.

`chrome --screenshot` arranca un navegador por fotograma y en algunos entornos (contenedores, CI)
se queda colgado. Aquí se abren **unos pocos** Chrome sin cabeza (uno por núcleo, hasta cuatro) y se les piden todas
las capturas por su puerto de depuración local: es más rápido y no depende de que el proceso termine solo. Varias
pestañas de un mismo Chrome no sirven: dibujan por turnos.

Solo usa `aiohttp` (ya viene con `edge-tts`). Si no está o algo falla, `frames.py` vuelve a la vía
clásica de un proceso por fotograma.
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from queue import Empty, Queue
from typing import Any, Callable, Coroutine

LISTO_JS = (
    "(async () => { try { await document.fonts.ready; } catch (e) {} "
    "return document.readyState === 'complete' && document.documentElement.dataset.listo === '1'; })()"
)

REVISION_JS = "document.documentElement.dataset.revision || ''"  # lo que la página ha medido de sí misma (compartir.js)


TROZO_VIVA = 60  # fotogramas seguidos de una escena viva que hace cada pestaña


class CDPError(RuntimeError):
    pass


@dataclass
class Viva:
    """Una escena que se filma: su página (con `__pinta(t)`), los instantes, dónde se guarda y el recorte
    (x, y, ancho, alto), que lo dice la propia página (`__recorte()`)."""

    html: Path
    tiempos: list[float]
    carpeta: Path
    rect: tuple[int, ...] = (0, 0, 0, 0)


def _launch(chrome: str, profile: Path, width: int, height: int) -> subprocess.Popen:
    cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--mute-audio",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-component-update",
        "--allow-file-access-from-files",
        "--force-device-scale-factor=1",
        "--remote-debugging-port=0",
        f"--window-size={width},{height}",
        f"--user-data-dir={profile}",
        "about:blank",
    ]
    if sys.platform.startswith("linux"):
        cmd.insert(1, "--no-sandbox")
    return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def _wait_port(profile: Path, proc: subprocess.Popen, timeout_s: float = 30.0) -> int:
    marca = profile / "DevToolsActivePort"
    limite = time.monotonic() + timeout_s
    while time.monotonic() < limite:
        if proc.poll() is not None:
            raise CDPError("Chrome se cerró antes de abrir el puerto de depuración.")
        try:
            return int(marca.read_text().splitlines()[0])
        except (OSError, ValueError, IndexError):
            time.sleep(0.1)
    raise CDPError("Chrome no abrió el puerto de depuración a tiempo.")


class _Tab:
    def __init__(self, ws) -> None:
        self.ws = ws
        self._id = 0

    async def call(self, method: str, **params):
        self._id += 1
        mi_id = self._id
        await self.ws.send_str(json.dumps({"id": mi_id, "method": method, "params": params}))
        while True:
            msg = await self.ws.receive(timeout=60)
            if msg.type.name != "TEXT":
                raise CDPError(f"Conexión con Chrome interrumpida ({msg.type.name}).")
            data = json.loads(msg.data)
            if data.get("id") == mi_id:
                if "error" in data:
                    raise CDPError(f"{method}: {data['error'].get('message')}")
                return data.get("result", {})


async def _capture_all(ports: list[int], jobs: list[tuple[Path, Path | None]], width: int, height: int) -> dict[Path, dict]:
    import aiohttp

    revisiones: dict[Path, dict] = {}
    cola: asyncio.Queue[tuple[Path, Path | None]] = asyncio.Queue()
    for j in jobs:
        cola.put_nowait(j)

    async with aiohttp.ClientSession() as session:

        async def trabajador(port: int) -> None:
            async with session.put(f"http://127.0.0.1:{port}/json/new?about:blank") as r:
                info = await r.json(content_type=None)
            async with session.ws_connect(info["webSocketDebuggerUrl"], max_msg_size=0) as ws:
                tab = _Tab(ws)
                await tab.call("Page.enable")
                await tab.call(
                    "Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=False
                )
                while True:
                    try:
                        html_path, out_png = cola.get_nowait()
                    except asyncio.QueueEmpty:
                        break
                    await tab.call("Page.navigate", url=html_path.resolve().as_uri())
                    limite = time.monotonic() + 45
                    while True:
                        res = await tab.call("Runtime.evaluate", expression=LISTO_JS, awaitPromise=True, returnByValue=True)
                        if res.get("result", {}).get("value") is True:
                            break
                        if time.monotonic() > limite:
                            raise CDPError(f"El fotograma {html_path.name} no terminó de dibujarse.")
                        await asyncio.sleep(0.05)
                    rev = (await tab.call("Runtime.evaluate", expression=REVISION_JS, returnByValue=True)).get("result", {}).get("value")
                    if rev:
                        revisiones[html_path] = json.loads(rev)
                    if out_png is None:  # solo se quería la revisión
                        continue
                    shot = await tab.call(
                        "Page.captureScreenshot",
                        format="png",
                        clip={"x": 0, "y": 0, "width": width, "height": height, "scale": 1},
                        captureBeyondViewport=False,
                        optimizeForSpeed=True,  # misma imagen, PNG menos comprimido: comprimir costaba más que dibujar
                    )
                    out_png.write_bytes(base64.b64decode(shot["data"]))
            try:
                async with session.get(f"http://127.0.0.1:{port}/json/close/{info['id']}"):
                    pass
            except Exception:
                pass

        await asyncio.gather(*(trabajador(p) for p in ports))
    return revisiones


async def _filmar(port: int, cola: Queue[tuple[Viva, int, int]], width: int, height: int) -> None:
    import aiohttp

    async with aiohttp.ClientSession() as session:
        async with session.get(f"http://127.0.0.1:{port}/json/list") as r:
            info = next(p for p in await r.json(content_type=None) if p.get("type") == "page")
        async with session.ws_connect(info["webSocketDebuggerUrl"], max_msg_size=0) as ws:
            tab = _Tab(ws)
            await tab.call("Page.enable")
            await tab.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=False)
            abierta: Viva | None = None
            while True:
                try:
                    v, a, b = cola.get_nowait()
                except Empty:
                    return
                if v is not abierta:
                    await tab.call("Page.navigate", url=v.html.resolve().as_uri())
                    limite = time.monotonic() + 45
                    while (await tab.call("Runtime.evaluate", expression=LISTO_JS, awaitPromise=True, returnByValue=True)).get("result", {}).get("value") is not True:
                        if time.monotonic() > limite:
                            raise CDPError(f"La escena {v.html.name} no terminó de dibujarse.")
                        await asyncio.sleep(0.05)
                    v.rect = tuple((await tab.call("Runtime.evaluate", expression="window.__recorte()", returnByValue=True))["result"]["value"])
                    abierta = v
                x, y, w, h = v.rect
                for k in range(a, b):
                    await tab.call("Runtime.evaluate", expression=f"window.__pinta({v.tiempos[k]:.4f})")
                    shot = await tab.call(
                        "Page.captureScreenshot", format="jpeg", quality=95, optimizeForSpeed=True, captureBeyondViewport=False,
                        clip={"x": x, "y": y, "width": w, "height": h, "scale": 1},
                    )
                    (v.carpeta / f"{k:05d}.jpg").write_bytes(base64.b64decode(shot["data"]))


def capture_vivas(chrome: str, trabajos: list[Viva], width: int, height: int, workers: int = 4) -> None:
    """Filma cada escena viva: su página se pinta en cada instante pedido y se guarda solo su recorte.

    Cada trabajador es un Chrome con una sola pestaña: una pestaña de fondo deja de pintar y su captura no llega nunca."""
    cola: Queue[tuple[Viva, int, int]] = Queue()
    for v in trabajos:
        for a in range(0, len(v.tiempos), TROZO_VIVA):
            cola.put((v, a, min(len(v.tiempos), a + TROZO_VIVA)))
    n = min(workers, cola.qsize())
    if not n:
        return

    async def filmar(ports: list[int]) -> None:
        await asyncio.gather(*(_filmar(p, cola, width, height) for p in ports))

    _con_chromes(chrome, n, width, height, filmar)


def capture_pages(chrome: str, jobs: list[tuple[Path, Path | None]], width: int, height: int, workers: int = 4) -> dict[Path, dict]:
    """Captura cada (html, png) con hasta `workers` Chrome a la vez. Lanza CDPError si no se puede.

    Devuelve lo que cada página dice de sí misma ({html: {"graves": […], "letra": px}}). Con `png` a None no hay captura."""
    if not jobs:
        return {}
    n = max(1, min(workers, os.cpu_count() or 1, -(-len(jobs) // 4)))  # por menos de cuatro capturas no compensa abrir otro
    return _con_chromes(chrome, n, width, height, lambda ports: _capture_all(ports, jobs, width, height))


def _con_chromes(chrome: str, n: int, width: int, height: int, tarea: Callable[[list[int]], Coroutine[Any, Any, Any]]) -> Any:
    """Abre `n` Chrome, ejecuta `tarea` con sus puertos y los cierra pase lo que pase."""
    try:
        import aiohttp  # noqa: F401
    except ImportError as exc:
        raise CDPError("Falta aiohttp (se instala con edge-tts).") from exc
    abiertos: list[tuple[Path, subprocess.Popen]] = []
    try:
        for _ in range(n):
            profile = Path(tempfile.mkdtemp(prefix="vf-cdp-"))
            abiertos.append((profile, _launch(chrome, profile, width, height)))
        return asyncio.run(tarea([_wait_port(*x) for x in abiertos]))
    except CDPError:
        raise
    except Exception as exc:  # red local, tiempo agotado, protocolo…
        raise CDPError(f"Captura por DevTools fallida: {exc}") from exc
    finally:
        for _, proc in abiertos:
            proc.terminate()
        for profile, proc in abiertos:
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()
            shutil.rmtree(profile, ignore_errors=True)
