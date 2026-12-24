"""La subida a YouTube: qué se sube y con qué texto (sin red)."""

from __future__ import annotations

import unittest

from tools.video import subir_youtube as Y


class SubirYoutubeTest(unittest.TestCase):
    PUB = {"youtube_shorts": {"titulo": "Idea a idea: Decisive #Shorts", "descripcion": "Un proceso para decidir mejor.\n\n#MenteFría #libros"}}

    def test_metadatos_salen_de_la_publicacion_sin_anadir_texto(self):
        m = Y.metadatos(self.PUB, 120, "private")
        self.assertEqual(m["snippet"]["title"], "Idea a idea: Decisive #Shorts")
        self.assertEqual(m["snippet"]["description"], self.PUB["youtube_shorts"]["descripcion"])
        self.assertEqual(m["snippet"]["tags"], ["MenteFría", "libros"])
        self.assertEqual(m["status"], {"privacyStatus": "private", "selfDeclaredMadeForKids": False})

    def test_un_video_largo_no_se_marca_como_short(self):
        self.assertEqual(Y.metadatos(self.PUB, 240, "unlisted")["snippet"]["title"], "Idea a idea: Decisive")

    def test_sin_titulo_no_se_sube(self):
        with self.assertRaises(ValueError):
            Y.metadatos({"youtube_shorts": {"descripcion": "x"}}, 60, "private")

    def test_pendientes_solo_renderizadas_y_sin_enlace(self):
        filas = [
            {"libro": "decisive", "pieza": "presentacion", "tipo": "presentacion", "youtube": ""},
            {"libro": "decisive", "pieza": "fondo-01-x", "tipo": "fondo", "youtube": "dQw4w9WgXcQ"},
            {"libro": "decisive", "pieza": "fondo-02-x", "tipo": "fondo", "youtube": ""},
            {"libro": "range", "pieza": "libro", "tipo": "libro", "youtube": ""},
        ]
        hechas = {("decisive", "presentacion"): {}, ("decisive", "fondo-01-x"): {}, ("range", "libro"): {}}
        self.assertEqual([f["pieza"] for f in Y.pendientes(filas, hechas)], ["presentacion", "libro"])
        self.assertEqual([f["pieza"] for f in Y.pendientes(filas, hechas, libro="range")], ["libro"])
        self.assertEqual(Y.pendientes(filas, hechas, tipos={"fondo"}), [])


if __name__ == "__main__":
    unittest.main()


class CapitulosTest(unittest.TestCase):
    MARCAS = [["Idea", 0.2], ["Libro", 9], ["Explicación", 13], ["Explicación", 40], ["Esquema", 95], ["Pregunta", 150], ["Respuesta", 158], ["Matiz", 190], ["Práctica", 210]]

    def test_capitulos_validos_para_youtube(self):
        from tools.video import subir_youtube as S

        lineas = S.capitulos(self.MARCAS, 229).split("\n")
        self.assertEqual(lineas[0], "0:00 Idea")  # el primero, en 0:00
        self.assertIn("2:30 Pregunta", lineas)  # la pregunta corta se queda con su respuesta
        self.assertNotIn("Libro", " ".join(lineas))
        self.assertNotIn("Respuesta", " ".join(lineas))
        self.assertEqual(len(lineas), len(set(lineas)))

    def test_sin_tres_capitulos_no_hay_capitulos(self):
        from tools.video import subir_youtube as S

        self.assertEqual(S.capitulos([["Idea", 0], ["Matiz", 30]], 60), "")
        self.assertEqual(S.capitulos([], 300), "")

    def test_van_en_la_descripcion_solo_de_los_videos_largos(self):
        from tools.video import subir_youtube as S

        pub = {"youtube": {"titulo": "A fondo: X", "descripcion": "Texto. #Libros"}}
        self.assertIn("0:00 Idea", S.metadatos(pub, 229, "private", self.MARCAS)["snippet"]["description"])
        self.assertNotIn("0:00", S.metadatos(pub, 120, "private", self.MARCAS)["snippet"]["description"])


class VozComprobadaTest(unittest.TestCase):
    """Con --exigir-voz solo se sube lo que pasó la escucha, y de ese mismo archivo."""

    def test_separa_lo_que_no_paso(self):
        import json
        import tempfile
        from pathlib import Path

        from tools.audio import verificar as V
        from tools.video import subir_youtube as S

        guion = json.dumps({"scenes": [{"narration": "hola"}]})
        with tempfile.TemporaryDirectory() as tmp:
            videos = {}
            for nombre, marca in (("bien", {"ok": True}), ("mal", {"ok": False, "idioma": "en", "parecido": 0.1, "no_se_oye": ["una frase"]}), ("sin", None), ("cambiado", {"ok": True}), ("guion", {"ok": True}), ("antigua", {"ok": True})):
                d = Path(tmp) / nombre
                d.mkdir()
                v = d / "video.mp4"
                v.write_bytes(b"x" * 10)
                if marca is not None:
                    (d / "script.json").write_text(guion, encoding="utf-8")
                    (d / "voz.json").write_text(json.dumps({**marca, "video_sha256": V.sha256(v), "guion_sha256": V.huella_palabras(["hola"])}), encoding="utf-8")
                videos[nombre] = v
            videos["cambiado"].write_bytes(b"y" * 10)  # se volvió a generar después de escucharlo, y pesa lo mismo
            (videos["guion"].parent / "script.json").write_text(guion.replace("hola", "adiós"), encoding="utf-8")
            (videos["antigua"].parent / "voz.json").write_text(json.dumps({"ok": True, "video_bytes": 10}), encoding="utf-8")
            cola = [{"libro": "l", "pieza": n} for n in videos]
            pasan, fuera = S.con_voz_comprobada(cola, lambda f: videos[f["pieza"]])
            self.assertEqual([f["pieza"] for f in pasan], ["bien"])
            self.assertEqual({f["pieza"] for f, _ in fuera}, {"mal", "sin", "cambiado", "guion", "antigua"})
            self.assertIn("una frase", dict((f["pieza"], m) for f, m in fuera)["mal"])
