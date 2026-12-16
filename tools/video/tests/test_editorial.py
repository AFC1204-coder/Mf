import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from tools.video.editorial import __main__ as ed
from tools.video.editorial import monty as m
from tools.video.editorial.verificar import validate


class Editorial(unittest.TestCase):
    def setUp(self):
        self.cards = json.loads((ed.HERE / "ideas.json").read_text())
        self.first = self.cards[0]

    def test_decision_prevalece(self):
        self.assertFalse(ed.eligible({"decision": "no", "propuesta": "sí"}))
        self.assertTrue(ed.eligible({"decision": "sí", "propuesta": "no"}))

    def test_no_cuota(self):
        self.assertEqual(ed.scout([], []), [])

    def test_no_reciclar_otro_titulo(self):
        self.assertEqual(
            ed.classify(
                dict(self.first, promesa="Otra pregunta", autor="Otro"), self.first
            ),
            "repetición",
        )

    def test_caso_nuevo_no_autoaprueba(self):
        c = dict(self.first, ejemplo="Un presentador con sesgo")
        self.assertEqual(ed.classify(c, self.first), "profundización por contrastar")
        self.assertEqual(ed.classify(dict(c, aporte=""), self.first), "repetición")

    def test_continuacion(self):
        self.assertEqual(
            ed.classify(dict(self.first, mecanismo="Sesgo si hay empate"), self.first),
            "continuación por contrastar",
        )

    def test_memoria_idempotente_y_sin_publicacion(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            f = ed.HERE / "ideas.json"
            a = ed.run(root, None, f)
            self.assertEqual(a, ed.run(root, None, f))
            self.assertFalse(a["publicacion"])
            self.assertLessEqual(len(a["explorar"]), 3)
            self.assertEqual(a["fichas"][0]["criterio"], "sin contraste semántico")
            self.assertTrue(a["fichas"][1]["conceptos_repetidos"])
            g = root / "cambio.json"
            g.write_text(json.dumps([dict(self.first, autor="Otro")]))
            with self.assertRaises(ValueError):
                ed.run(root, None, g)

    def test_limite(self):
        with tempfile.TemporaryDirectory() as tmp:
            f = Path(tmp) / "lote.json"
            f.write_text(json.dumps(self.cards + [dict(self.first, id="cuarta")]))
            with self.assertRaises(ValueError):
                ed.run(Path(tmp), None, f)

    def test_matriz(self):
        self.assertEqual(
            m.resultados(),
            {
                (1, 2): "quedarse",
                (1, 3): "quedarse",
                (2, 2): "fuera",
                (2, 3): "cambiar",
                (3, 2): "cambiar",
                (3, 3): "fuera",
            },
        )

    def test_marcas_y_atribucion(self):
        previous = 0
        for a, b, s, k in m.CUES:
            self.assertTrue(previous <= a < b <= m.SECONDS)
            self.assertIn(k, m.SOURCES)
            self.assertTrue(s)
            previous = b

    def test_visual(self):
        for t in (0, 5.1, 14, 21, 28, 33, 38, 41, 43, 48):
            self.assertEqual(m.frame(t).size, (1080, 1920))

    def test_cambio_mismo_tamano(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / "video.mp4").write_bytes(b"abcd")
            (p / "huellas.json").write_text(
                json.dumps({"video.mp4": hashlib.sha256(b"efgh").hexdigest()})
            )
            with self.assertRaisesRegex(ValueError, "Ha cambiado"):
                validate(p)

    def test_no_heredar_escucha(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / "voz.json").write_text("{}")
            with self.assertRaises(ValueError):
                m.render(p / "audio.wav", p)
