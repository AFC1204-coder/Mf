"""Un vídeo solo se da por bueno si es exactamente el que se generó, se escuchó y se revisó. Sin red, sin Chrome y sin voz."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from tools.audio import verificar as VF
from tools.video import cola_youtube as Q
from tools.video import compartir as K
from tools.video import revision as R
from tools.video import subir_youtube as S
from tools.video import vigencia as V
from tools.video.tests.test_revision import libro_con


def montar(carpeta: Path, pieza, video: bytes = b"abcd", voz: bool | None = True) -> Path:
    """Deja en `carpeta` lo mismo que un render (con otro «vídeo») y, si se pide, su escucha."""
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / "script.json").write_text(json.dumps(pieza.to_dict(), ensure_ascii=False, indent=2), encoding="utf-8")
    (carpeta / "publicacion.json").write_text(json.dumps(K.textos_por_red(pieza), ensure_ascii=False), encoding="utf-8")
    (carpeta / "video.mp4").write_bytes(video)
    (carpeta / "video.srt").write_text("1\n00:00:00,000 --> 00:00:01,000\nHola\n", encoding="utf-8")
    (carpeta / "miniatura.png").write_bytes(b"png")
    (carpeta / "pieza.json").write_text(json.dumps({"huella": {"guion": pieza.fingerprint()}, "archivos": V.huellas_de_archivos(carpeta)}), encoding="utf-8")
    if voz is not None:
        (carpeta / V.MARCA).write_text(json.dumps({"ok": voz, "idioma": "es", "parecido": 1.0, "no_se_oye": [], **V.sello_de_escucha(carpeta)}), encoding="utf-8")
    return carpeta


class VigenciaTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name) / "pieza"
        self.book = libro_con()
        self.pieza = next(p for p in Q.piezas_elegidas(self.book) if p.key.startswith("fondo-02"))
        self.revisa = lambda p, b: R.Veredicto(R.AL_DIA)
        montar(self.dir, self.pieza)

    def estado(self, pieza=None, book=None, revisa=None):
        return V.estado_de_pieza(self.dir, pieza or self.pieza, book or self.book, revisa or self.revisa)

    def test_todo_en_orden(self):
        self.assertEqual(self.estado(), "")
        self.assertTrue(VF.voz_al_dia(self.dir / "video.mp4")["ok"])

    def test_la_huella_del_archivo_es_la_del_guion(self):
        for p in K.plan_libro(self.book).piezas:
            montar(self.dir, p)
            self.assertEqual(V.huella_del_guion(self.dir / "script.json"), p.fingerprint())

    def test_mismo_tamano_con_otro_contenido(self):
        """El fallo que se encontró: `abcd` → `efgh` conservaba la marca buena porque solo se miraba el tamaño."""
        (self.dir / "video.mp4").write_bytes(b"efgh")
        self.assertIsNone(VF.voz_al_dia(self.dir / "video.mp4"))
        self.assertIn("no son los que se generaron", self.estado())
        # Aunque se rehiciera la huella del montaje, la escucha es de otro vídeo.
        estado = json.loads((self.dir / "pieza.json").read_text())
        (self.dir / "pieza.json").write_text(json.dumps({**estado, "archivos": V.huellas_de_archivos(self.dir)}))
        self.assertIn("desde que se comprobó su voz", self.estado())

    def test_guion_o_subtitulos_cambiados_caducan_la_escucha(self):
        for nombre in ("script.json", "video.srt"):
            montar(self.dir, self.pieza)
            f = self.dir / nombre
            f.write_text(f.read_text(encoding="utf-8").replace("Hola", "Otra").replace("expertos", "novatos"), encoding="utf-8")
            self.assertIsNone(VF.voz_al_dia(self.dir / "video.mp4"), nombre)
            self.assertNotEqual(self.estado(), "", nombre)

    def test_una_marca_antigua_por_tamano_no_vale(self):
        (self.dir / V.MARCA).write_text(json.dumps({"ok": True, "video_bytes": 4}))
        self.assertIsNone(VF.voz_al_dia(self.dir / "video.mp4"))

    def test_leccion_corregida_despues_del_video(self):
        otro = libro_con(autocorreccion="El efecto cambia en expertos.")
        pieza = next(p for p in Q.piezas_elegidas(otro) if p.key == self.pieza.key)
        self.assertIn("la lección ha cambiado", self.estado(pieza, otro))

    def test_sin_escucha_escucha_fallida_o_sin_revision(self):
        montar(self.dir, self.pieza, voz=False)
        self.assertIn("la escucha falló", self.estado())
        (self.dir / V.MARCA).unlink()
        self.assertEqual(self.estado(), "su voz no se ha comprobado")
        montar(self.dir, self.pieza)
        self.assertIn("revisión de hechos: texto cambiado", self.estado(revisa=lambda p, b: R.Veredicto(R.TEXTO_CAMBIADO, "2 frases")))

    def test_titulo_o_descripcion_retocados(self):
        (self.dir / "publicacion.json").write_text("{}", encoding="utf-8")
        self.assertIn("título o la descripción", self.estado())

    def test_pieza_que_ya_no_se_elige(self):
        self.assertIn("elegidas", V.estado_de_pieza(self.dir, None, self.book, self.revisa))

    def test_render_a_medias_no_se_escucha(self):
        """El guion se escribe antes de renderizar: si el render falla, queda un guion nuevo junto al vídeo viejo."""
        otro = libro_con(autocorreccion="El efecto cambia en expertos.")
        nueva = next(p for p in Q.piezas_elegidas(otro) if p.key == self.pieza.key)
        (self.dir / "script.json").write_text(json.dumps(nueva.to_dict(), ensure_ascii=False), encoding="utf-8")
        self.assertEqual(V.montaje_coherente(self.dir), "el guion ha cambiado después de hacer el vídeo")

    def test_la_subida_retiene_lo_que_no_esta_comprobado(self):
        fila = {"libro": self.book.slug, "pieza": self.pieza.key}
        pasan, fuera = S.comprobadas([fila], lambda f: self.dir, lambda f: self.book, self.revisa)
        self.assertEqual((pasan, fuera), ([fila], []))
        otro = libro_con(autocorreccion="El efecto cambia en expertos.")
        self.assertEqual(S.comprobadas([fila], lambda f: self.dir, lambda f: otro, self.revisa)[0], [])

        def sin_red(f):
            raise OSError("sin red")

        self.assertIn("no se pudo leer", S.comprobadas([fila], lambda f: self.dir, sin_red, self.revisa)[1][0][1])

    def test_simular_tambien_comprueba(self):
        """Ni `--simular` ni ninguna otra opción enseñan como publicable algo sin comprobar."""
        base = self.dir.parent / "output" / self.book.slug / "compartir" / "9x16"
        montar(base / self.pieza.key, self.pieza, voz=None)
        (base / "manifiesto.json").write_text(json.dumps({"libro_id": "b-1", "piezas": [{"clave": self.pieza.key, "tipo": "fondo", "titulo": "t", "video": "v", "duracion_s": 60, "estado": "ok"}]}), encoding="utf-8")
        with mock.patch.object(S, "OUTPUT", self.dir.parent / "output"), mock.patch.object(S, "CSV", self.dir.parent / "p.csv"), mock.patch.object(S, "load_book", lambda i: self.book), mock.patch("builtins.print") as dice:
            self.assertEqual(S.main(["--simular"]), 1)
        self.assertTrue(any("no se sube, su voz no se ha comprobado" in str(c) for c in dice.call_args_list))


if __name__ == "__main__":
    unittest.main()
