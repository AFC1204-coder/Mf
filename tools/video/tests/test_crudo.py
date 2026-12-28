"""La tubería de fotogramas sin comprimir hacia ffmpeg: cada imagen sale en su instante, con su color, y un fallo no deja nada."""

from __future__ import annotations

import shutil
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

from PIL import Image

from tools.video import crudo

TAM = (64, 36)
COLORES = [(250, 10, 10), (10, 250, 10), (10, 10, 250), (240, 240, 240)]


def cuadros(duraciones):
    return [(Image.new("RGB", TAM, COLORES[i % 4]), d) for i, d in enumerate(duraciones)]


@unittest.skipUnless(shutil.which("ffmpeg"), "hace falta ffmpeg")
class TuberiaTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)

    def montar(self, entradas, total, extra=()):
        out = self.dir / "v.rgb"
        crudo.montar(["ffmpeg", "-y", "-v", "error", "-f", "matroska", "-i", "pipe:0", "-vf", "fps=30", "-t", f"{total:.3f}", *extra, "-f", "rawvideo", "-pix_fmt", "rgb24", str(out)], entradas, TAM, out)
        datos, n = out.read_bytes(), TAM[0] * TAM[1] * 3
        self.assertEqual(len(datos) % n, 0)
        return [tuple(datos[i : i + 3]) for i in range(0, len(datos), n)]

    def test_cada_imagen_ocupa_sus_fotogramas_y_conserva_su_color(self):
        salen = self.montar(cuadros([1.0, 1 / 30, 1 / 30, 0.5]), 1.0 + 2 / 30 + 0.5)
        self.assertEqual(salen, [COLORES[0]] * 30 + [COLORES[1], COLORES[2]] + [COLORES[3]] * 15)

    def test_una_imagen_fija_larga_viaja_una_sola_vez(self):
        class Cuenta:
            total = 0

            def write(self, b):
                Cuenta.total += len(b)

        crudo.escribir(Cuenta(), cuadros([600.0]), TAM)
        self.assertLess(Cuenta.total, 3 * TAM[0] * TAM[1] * 3)

    def test_si_ffmpeg_falla_se_dice_por_que(self):
        with self.assertRaisesRegex(RuntimeError, "ffmpeg falló al montar x.mp4: .*noexiste"):
            crudo.montar(["ffmpeg", "-v", "error", "-f", "matroska", "-i", "pipe:0", "-vf", "noexiste", "-f", "null", "-"], cuadros([1.0] * 400), TAM, Path("x.mp4"))

    def test_si_falla_un_fotograma_no_queda_ningun_ffmpeg_ni_hilo(self):
        def malos():
            yield from cuadros([1.0, 1.0])
            raise ValueError("captura rota")

        antes = threading.active_count()
        with self.assertRaisesRegex(ValueError, "captura rota"):
            crudo.montar(["ffmpeg", "-y", "-v", "error", "-f", "matroska", "-i", "pipe:0", "-f", "null", "-"], malos(), TAM, Path("x.mp4"))
        self.assertEqual(threading.active_count(), antes)
        self.assertEqual(subprocess.run(["pgrep", "-P", str(__import__("os").getpid()), "ffmpeg"], capture_output=True).stdout, b"")

    def test_un_tamano_equivocado_no_se_cuela(self):
        with self.assertRaises(ValueError):
            crudo.montar(["ffmpeg", "-v", "error", "-f", "matroska", "-i", "pipe:0", "-f", "null", "-"], [(Image.new("RGB", (10, 10)), 1.0)], TAM, Path("x.mp4"))


if __name__ == "__main__":
    unittest.main()
