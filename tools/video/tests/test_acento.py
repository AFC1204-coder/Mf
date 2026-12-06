"""Voces multilingües: las frases muy cortas se dicen con una frase de apoyo en español que luego se recorta."""

import subprocess
import tempfile
import unittest
from pathlib import Path

from tools.video.tts import edge_tts_engine as E
from tools.video.tts.base import WordTiming
from tools.video.tts.cache import CachedTTS

VOZ = "fr-FR-RemyMultilingualNeural"


class NecesitaApoyoTest(unittest.TestCase):
    def test_solo_voces_multilingues_y_primera_frase_corta(self):
        self.assertTrue(E.necesita_apoyo("Antojo.", VOZ))
        self.assertTrue(E.necesita_apoyo("El matiz. Generar más opciones tiene un coste.", VOZ))
        self.assertTrue(E.necesita_apoyo("Señal. Los hábitos se disparan por señales.", VOZ))
        self.assertFalse(E.necesita_apoyo("Las decisiones planteadas como sí o no fracasan más.", VOZ))
        self.assertFalse(E.necesita_apoyo("La respuesta: Porque conocerlos no impide caer en ellos.", VOZ))
        # una locución breve con un título o un nombre dentro arrastra a la voz al inglés: también lo necesita
        self.assertTrue(E.necesita_apoyo("Del libro The War of Art, de Steven Pressfield.", VOZ))
        self.assertFalse(E.necesita_apoyo("Del libro The War of Art, de Steven Pressfield.", "es-ES-AlvaroNeural"))
        self.assertFalse(E.necesita_apoyo("Antojo.", "es-ES-AlvaroNeural"))
        self.assertFalse(E.necesita_apoyo("", VOZ))


class RecorteTest(unittest.TestCase):
    def test_el_apoyo_se_recorta_y_las_marcas_se_desplazan(self):
        motor = E.EdgeTTSEngine.__new__(E.EdgeTTSEngine)
        motor.voice, motor.rate, motor.pitch, motor.proxy = VOZ, "+0%", "+0Hz", None
        palabras = E.APOYO_ES.split() + ["Antojo."]

        async def falso(texto, out_path, voz):
            self.assertEqual(texto, f"{E.APOYO_ES} Antojo.")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=3", "-ar", "24000", "-ac", "1", str(out_path)], check=True)
            return [WordTiming(w.strip(":."), 0.3 * k, 0.3 * k + 0.25) for k, w in enumerate(palabras[:-1])] + [WordTiming("Antojo", 2.4, 2.9)]

        motor._synth_async = falso
        with tempfile.TemporaryDirectory() as d:
            res = motor.synthesize("Antojo.", Path(d) / "a.mp3")
            self.assertEqual([w.text for w in res.word_timings], ["Antojo"])
            self.assertAlmostEqual(res.word_timings[0].start_s, E.APOYO_MARGEN_S, places=2)
            self.assertAlmostEqual(res.duration_s, 3 - (2.4 - E.APOYO_MARGEN_S), delta=0.08)

    def test_la_cache_distingue_el_audio_con_apoyo(self):
        motor = E.EdgeTTSEngine.__new__(E.EdgeTTSEngine)
        motor.voice, motor.rate, motor.pitch, motor.proxy = VOZ, E.RITMO, E.TONO, None
        with tempfile.TemporaryDirectory() as d:
            c = CachedTTS(motor, Path(d))
            self.assertNotEqual(c._key("Antojo.", VOZ), c._key("Antojo.", "es-ES-AlvaroNeural"))
            largo = "Las decisiones planteadas como sí o no fracasan más."
            self.assertEqual(c._key(largo, VOZ), CachedTTS(type("M", (), {})(), Path(d))._key(largo, VOZ))  # lo largo no cambia de clave


class PotenciasTest(unittest.TestCase):
    def test_veces_y_potencias(self):
        from tools.video import text as T
        self.assertEqual(T.for_speech("eventos 10x más grandes"), "eventos 10 veces más grandes")
        self.assertEqual(T.for_speech("por 1.9x."), "por 1.9 veces.")
        self.assertEqual(T.for_speech("unas 10^120 partidas"), "unas 10 elevado a 120 partidas")
        self.assertEqual(T.for_speech("es σ²/n."), "es σ al cuadrado entre n.")
        self.assertEqual(T.for_speech("el tórax y el índex"), "el tórax y el índex")

    def test_aproximadamente(self):
        from tools.video import text as T
        self.assertEqual(T.for_speech("a escala ~20 veces"), "a escala aproximadamente 20 veces")
        self.assertEqual(T.for_speech("los 7±2 de Miller, de −1 a 1"), "los 7±2 de Miller, de −1 a 1")


class CorTest(unittest.TestCase):
    def test_cor_latino(self):
        from tools.video.tts.edge_tts_engine import para_la_voz, unir_marcas
        from tools.video.tts.base import WordTiming
        self.assertEqual(para_la_voz("inquietum est cor nostrum"), "inquietum est kor nostrum")
        self.assertEqual(para_la_voz("el corazón y el color"), "el corazón y el color")
        m = unir_marcas("est cor nostrum", [WordTiming(text=x, start_s=0, end_s=1) for x in ("est", "kor", "nostrum")])
        self.assertEqual([w.text for w in m], ["est", "cor", "nostrum"])


if __name__ == "__main__":
    unittest.main()


class TresCifrasTest(unittest.TestCase):
    """«10/10/10» se leía como una fecha («diez de octubre del diez»)."""

    def test_se_dan_a_la_voz_separadas(self):
        from tools.video.tts.edge_tts_engine import para_la_voz

        self.assertEqual(para_la_voz("La regla 10/10/10 no manda."), "La regla 10, 10, 10 no manda.")
        self.assertEqual(para_la_voz("El principio 80/20 y el 3/4."), "El principio 80/20 y el 3/4.")
        self.assertEqual(para_la_voz("El 12/10/2020 llovió."), "El 12/10/2020 llovió.")
        self.assertEqual(para_la_voz("El modelo 40/10/50 ha sido criticado."), "El modelo 40, 10, 50, ha sido criticado.")
        self.assertEqual(para_la_voz("Una finca de 50 ha de regadío."), "Una finca de 50 ha de regadío.")

    def test_las_marcas_vuelven_a_ser_una(self):
        from tools.video.tts.base import WordTiming
        from tools.video.tts.edge_tts_engine import unir_marcas

        marcas = [WordTiming("regla", 0.0, 0.3), WordTiming("10", 0.3, 0.6), WordTiming("10", 0.7, 1.0), WordTiming("10", 1.1, 1.5), WordTiming("no", 1.6, 1.7)]
        unidas = unir_marcas("regla 10/10/10 no", marcas)
        self.assertEqual([(w.text, w.start_s, w.end_s) for w in unidas], [("regla", 0.0, 0.3), ("10/10/10", 0.3, 1.5), ("no", 1.6, 1.7)])


class BarrasYDolaresTest(unittest.TestCase):
    """Lo que la voz leía mal («barra diagonal», fechas, pesos) se le da dicho; lo que lee bien no se toca."""

    def test_lecturas(self):
        from tools.video import text as T

        casos = {
            "La distinción zorro/erizo es útil.": "La distinción zorro, erizo es útil.",
            "Una cartera 60/40 (acciones/bonos).": "Una cartera 60 40 (acciones, bonos).",
            "Es decir 11/36, algo menos.": "Es decir 11 entre 36, algo menos.",
            "Es 1/11, aproximadamente.": "Es 1 entre 11, aproximadamente.",
            "Probabilidad 2/3 y 1/4.": "Probabilidad 2/3 y 1/4.",
            "Dosis: 400–1600 mg/día.": "Dosis: 400 a 1600 mg por día.",
            "Las pruebas A/B y TCP/IP.": "Las pruebas A B y TCP IP.",
            "Disponibilidad 24/7.": "Disponibilidad 24 7.",
            "A $16.50 ($1.000 de riesgo).": "A 16.50 dólares (1.000 dólares de riesgo).",
            "Ganó $7 millones en un año.": "Ganó 7 millones de dólares en un año.",
            "Es frágil/robusto/antifrágil.": "Es frágil, robusto, antifrágil.",
            "La estrategia 1/N.": "La estrategia 1 entre N.",
            "Un VO2 de 50 ml/kg/min.": "Un VO2 de 50 ml por kg y minuto.",
            "La regla 10/10/10 no manda.": "La regla 10/10/10 no manda.",
        }
        for escrito, dicho in casos.items():
            self.assertEqual(T.for_speech(escrito), dicho)
