"""El lote en una orden: pide lo mismo que se publica, sigue tras un fallo y deja preparado lo que falta revisar."""

import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from tools.video import cli as C
from tools.video import guion_para_revision as G
from tools.video import lote as L
from tools.video import revision_hechos as H


class LoteTest(unittest.TestCase):
    def test_las_ordenes_cubren_todos_los_tipos_y_la_cli_las_entiende(self):
        vertical, horizontal = L.ordenes("Drive")
        tipos = [o[o.index("--piezas") + 1].split(",") for o in (vertical, horizontal)]
        self.assertEqual(sorted(tipos[0] + tipos[1]), sorted(C.SELECCION_TIPOS.split(",")))
        self.assertEqual(C.build_parser().parse_args(horizontal).aspecto, "16:9")
        self.assertTrue(C.build_parser().parse_args(vertical).seleccionadas)

    def test_la_lista_ignora_comentarios_y_vacias(self):
        with tempfile.TemporaryDirectory() as tmp:
            f = Path(tmp) / "l.txt"
            f.write_text("# lote\nDrive\n\n  Range  # segundo\n", encoding="utf-8")
            self.assertEqual(L.leer_lista(f), ["Drive", "Range"])

    def test_un_libro_que_falla_no_detiene_a_los_demas(self):
        hechas, oidas = [], []

        def cargar(t):
            if t == "Nada":
                raise LookupError("no está")
            return SimpleNamespace(slug=t.lower())

        def render(orden):
            hechas.append(orden[1])
            if orden[1] == "Roto":
                raise RuntimeError("sin red")
            return 0

        with mock.patch.object(L, "load_book", cargar), mock.patch.object(L.C, "main", render), \
                mock.patch.object(L.verificar, "main", lambda a: oidas.append(Path(a[1]).name) or 0), mock.patch.object(L.R, "piezas", lambda *a: []):
            self.assertEqual(L.main(["Nada", "Roto", "Drive"]), 1)
            self.assertEqual(L.main(["Drive"]), 0)
        self.assertEqual(hechas, ["Roto", "Roto", "Drive", "Drive", "Drive", "Drive"])
        self.assertEqual(oidas, ["roto", "drive", "drive"])

    def test_solo_se_vuelca_lo_que_no_consta_como_revisado(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            filas = []
            for clave in ("fondo-01-a", "fondo-02-b"):
                base = out / "drive" / "compartir" / "16x9" / clave
                base.mkdir(parents=True)
                (base / "script.json").write_text(json.dumps({"book_title": "Drive", "title": clave, "scenes": [{"narration": f"Texto de {clave}."}]}), encoding="utf-8")
                filas.append({"slug": "drive", "libro": "Drive", "clave": clave, "base": base, "video": base / "video.mp4"})
            hechos = {filas[0]["base"]: (H.VIGENTE, []), filas[1]["base"]: ("cambiada", ["x"])}
            with mock.patch.object(G, "SALIDA", out):
                (f,) = L.por_revisar(filas, hechos, out / "_hechos")
            texto = f.read_text(encoding="utf-8")
        self.assertIn("Texto de fondo-02-b.", texto)
        self.assertNotIn("fondo-01-a", texto)


if __name__ == "__main__":
    unittest.main()
