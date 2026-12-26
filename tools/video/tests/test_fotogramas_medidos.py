"""Lo que se ve se comprueba: la página mide si algo queda tapado o no cabe, y el render lo respeta."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from PIL import Image

from tools.video import compartir as K
from tools.video import compartir_frames as CF
from tools.video import frames as F
from tools.video import renderer as R
from tools.video import revisar_visual as V
from tools.video.cdp import CDPError, capture_pages
from tools.video.tests import fixtures


class MedidasTest(unittest.TestCase):
    def test_un_defecto_guardado_para_el_montaje(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b, c = (Path(tmp) / f"{n}.png" for n in "abc")
            a.with_suffix(".json").write_text(json.dumps({"graves": [], "letra": 34.2}), encoding="utf-8")
            self.assertEqual(F.comprobar_fotogramas([a, c]), 34.2)  # «c» no trae medida: es de otro formato
            b.with_suffix(".json").write_text(json.dumps({"graves": ["tapado: «x» con «y»"], "letra": 40}), encoding="utf-8")
            with self.assertRaisesRegex(F.FotogramaDefectuoso, "tapado"):
                F.comprobar_fotogramas([a, b, b])

    def test_chrome_ve_lo_tapado_y_no_se_queja_de_lo_que_esta_bien(self):
        try:
            chrome = F.find_chrome()
        except Exception:  # noqa: BLE001
            self.skipTest("sin Chrome")
        pieza = next(p for p in K.plan_libro(fixtures.libro()).piezas if p.tipo == "idea")
        bien = CF.pieza_pages(pieza, "16:9")[1]
        i = next(i for i, d in enumerate(bien) if "cs-kin" in d and "w off" not in d)
        mal = bien[i].replace("</main>", '<p style="position:absolute;top:0;left:0;right:0;bottom:0;font-size:90px">un texto que pisa al de la lección y sigue y sigue y sigue y sigue hasta cubrirlo todo de lado a lado</p></main>')
        fuera = bien[i].replace("</main>", '<p style="position:absolute;left:1500px;white-space:nowrap;font-size:90px">se sale por la derecha</p></main>')
        # Un rótulo que nace pequeño se sube al mínimo, y la página sigue sin defectos.
        chico = bien[i].replace("</main>", '<p style="font-size:12px">rótulo</p></main>')
        partida = bien[i].replace("</main>", '<p style="font:60px monospace;width:9ch;overflow-wrap:anywhere;hyphens:none">Subversión</p></main>')
        with tempfile.TemporaryDirectory() as tmp:
            sola = Path(tmp) / "partida.html"
            sola.write_text(partida, encoding="utf-8")
            rutas = []
            for n, doc in enumerate([*dict.fromkeys(bien), chico, mal, fuera]):
                rutas.append(Path(tmp) / f"{n}.html")
                rutas[-1].write_text(doc, encoding="utf-8")
            try:
                medidas = capture_pages(chrome, [(r, None) for r in [*rutas, sola]], 1920, 1080)
            except CDPError as exc:
                self.skipTest(str(exc))
        self.assertGreaterEqual(min(medidas[r]["letra"] for r in rutas[:-2]), 30)
        self.assertEqual([medidas[r]["graves"] for r in rutas[:-2] if medidas[r]["graves"]], [])
        self.assertTrue(any(g.startswith("tapado") for g in medidas[rutas[-2]]["graves"]))
        self.assertTrue(any(g.startswith(("recortado", "desbordado")) for g in medidas[rutas[-1]]["graves"]))
        self.assertTrue(any(g.startswith("partida") for g in medidas[sola]["graves"]), medidas[sola]["graves"])

    def test_un_rotulo_con_barra_se_parte_por_la_barra(self):
        self.assertEqual(CF._rotulo("Autoridad/Subversión"), "Autoridad/<wbr>Subversión")
        self.assertEqual(CF._rotulo("37 y/o <b>"), "37 y/o &lt;b&gt;")


class RespirarTest(unittest.TestCase):
    def test_alarga_solo_el_silencio_tras_la_frase(self):
        voz = lambda s: b"\x00\x20" * int(s * R.SAMPLE_RATE)  # noqa: E731
        pcm = voz(1.0) + R._silence(0.3) + voz(1.0) + R._silence(0.2) + voz(0.5)
        palabras = [("Uno.", 0.0, 1.0), ("Dos,", 1.3, 2.3), ("tres.", 2.5, 3.0)]
        salida, nuevas = R.respirar(pcm, palabras, 0.7)
        self.assertAlmostEqual((len(salida) - len(pcm)) / 2 / R.SAMPLE_RATE, 0.4, places=3)
        self.assertEqual(nuevas, [("Uno.", 0.0, 1.0), ("Dos,", 1.7, 2.7), ("tres.", 2.9, 3.4)])
        self.assertEqual(salida.replace(b"\x00\x00", b""), pcm.replace(b"\x00\x00", b""))  # la voz, intacta

    def test_si_el_motor_no_calla_no_corta(self):
        pcm = b"\x00\x20" * R.SAMPLE_RATE
        self.assertEqual(R.respirar(pcm, [("Uno.", 0.0, 0.5), ("Dos.", 0.5, 1.0)], 0.7)[0], pcm)


class RepartoTest(unittest.TestCase):
    def test_el_esquema_que_se_mueve_dentro_de_una_escena_cuenta_como_salto(self):
        en = lambda y: {"reparto": {"arriba": 0.1, "abajo": 0.9, "esquema": y}}  # noqa: E731
        self.assertEqual(V.saltos([1, 1, 1, 2, 2], [en(200), en(204), en(260), en(400), {"graves": []}]), 1)
        self.assertEqual(V.saltos([1, 1, 1], [{"dibujo": 300}, {"dibujo": 300}, {"dibujo": 340}]), 1)  # el emblema, que se filma aparte

    def test_en_un_fundido_no_se_leen_dos_frases_a_la_vez(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b = Image.new("RGB", (30, 10), (10, 10, 10)), Image.new("RGB", (30, 10), (10, 10, 10))
            a.paste((250, 250, 250), (0, 0, 10, 10)); b.paste((250, 250, 250), (10, 0, 20, 10))  # noqa: E702
            for im in (a, b):
                im.paste((200, 90, 90), (20, 0, 30, 10))  # lo que no cambia
            a.save(Path(tmp) / "a.png"); b.save(Path(tmp) / "b.png")  # noqa: E702
            for p in R._blend_frames(Path(tmp) / "a.png", Path(tmp) / "b.png", 5, Path(tmp) / "f"):
                im = Image.open(p)
                self.assertTrue(min(im.getpixel((5, 5))[0], im.getpixel((15, 5))[0]) <= 11)
                self.assertEqual(im.getpixel((25, 5)), (200, 90, 90))

    def test_pegado_arriba_es_descompensado_y_centrado_no(self):
        filas = [{"reparto": {"arriba": 0.02, "abajo": 0.45, "esquema": 9}}, {"reparto": {"arriba": 0.25, "abajo": 0.75, "esquema": 9}}]
        r = V.resumir(filas)
        self.assertEqual((r["con_esquema"], r["descompensados"], r["vacio_medio"]), (2, 1, 0.535))


class TransicionesTest(unittest.TestCase):
    def test_en_paralelo_salen_en_orden_y_suman_la_duracion(self):
        with tempfile.TemporaryDirectory() as tmp:
            pngs = []
            for n, color in enumerate(("red", "green", "blue", "red")):
                pngs.append(Path(tmp) / f"{n}.png")
                Image.new("RGB", (64, 64), color).save(pngs[-1])
            # escena nueva (fundido) · cambio de sección (empuje) · pieza de esquema (barrido) · imagen repetida
            cortes = [(0.0, pngs[0], 1), (2.0, pngs[1], 1), (4.0, pngs[2], 2), (6.0, pngs[3], 3), (8.0, pngs[3], 4)]
            entradas = R._video_entries(cortes, 10.0, Path(tmp) / "f", 0.26, 0.0, 0.36, 0.42, 0.13)
            self.assertAlmostEqual(sum(d for _, d in entradas), 10.0)
            self.assertEqual([p.name for p, _ in entradas if p in pngs], ["0.png", "1.png", "2.png", "3.png", "3.png"])
            self.assertEqual([p.name[0] for p, _ in entradas if p not in pngs], ["b"] * 4 + ["e"] * 11 + ["r"] * 13)
            for p, _ in entradas:
                self.assertTrue(p.is_file())

    def test_sin_comprimir_cambia_el_formato_y_no_la_imagen_ni_los_tiempos(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b = Path(tmp) / "a.png", Path(tmp) / "b.png"
            Image.new("RGB", (64, 64), "red").save(a)
            Image.new("RGB", (64, 64), "blue").save(b)
            cortes = [(0.0, a, 1), (2.0, b, 1)]
            png = R._video_entries(cortes, 4.0, Path(tmp) / "f", 0.26)
            ppm = R._sin_comprimir(R._video_entries(cortes, 4.0, Path(tmp) / "g", 0.26, ext=".ppm"), Path(tmp) / "s")
            self.assertEqual({p.suffix for p, _ in ppm}, {".ppm"})
            self.assertEqual([d for _, d in png], [d for _, d in ppm])
            for (p, _), (q, _) in zip(png, ppm):
                with Image.open(p) as x, Image.open(q) as y:
                    self.assertEqual(x.convert("RGB").tobytes(), y.tobytes())

    def test_sin_disco_de_sobra_se_queda_en_png(self):
        with mock.patch.object(R.shutil, "disk_usage", lambda _: mock.Mock(free=3 * 10**9)):
            self.assertEqual(R._formato_montaje(Path("."), 200, (1920, 1080)), ".png")
        with mock.patch.object(R.shutil, "disk_usage", lambda _: mock.Mock(free=50 * 10**9)):
            self.assertEqual(R._formato_montaje(Path("."), 200, (1920, 1080)), ".ppm")


if __name__ == "__main__":
    unittest.main()
