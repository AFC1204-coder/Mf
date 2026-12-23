"""La segunda escucha repasa solo donde falta algo, y sigue detectando lo que de verdad falta. Sin Whisper: un oyente de mentira."""

from __future__ import annotations

import unittest
from types import SimpleNamespace
from unittest import mock

import numpy as np

from tools.audio import verificar as VF

FRASES = [f"esta es la frase numero {n} con sus palabras propias {n}a {n}b {n}c" for n in ("uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce")]
SRT = [(i * 10.0, i * 10.0 + 9.5, VF.palabras(f)) for i, f in enumerate(FRASES)]  # dos minutos, una frase cada diez segundos
TEXTO = [w for _, _, p in SRT for w in p]


class ModeloFalso:
    """Oye lo que se dice en cada trozo de audio. De un tirón se salta `distraido`; `mudas` no están en la voz."""

    def __init__(self, distraido=(), mudas=()):
        self.distraido, self.mudas, self.oido_s = distraido, mudas, []

    def transcribe(self, audio, language=None, beam_size=1):
        ini, dura = float(audio[0]), len(audio) / VF.MUESTREO
        self.oido_s.append(dura)
        fuera = set(self.mudas) | (set(self.distraido) if beam_size == 1 else set())
        dichas = [FRASES[i] for i, (a, b, _) in enumerate(SRT) if i not in fuera and a >= ini - 0.5 and b <= ini + dura + 0.5]
        return [SimpleNamespace(text=" ".join(dichas))], SimpleNamespace(language="es")


def escuchar(modelo, srt=SRT):
    audio = np.repeat(np.arange(120, dtype=np.float32), VF.MUESTREO)  # cada muestra vale el segundo en que está
    o = VF.Oyente.__new__(VF.Oyente)
    o.nombre, o.modelo = "falso", modelo
    with mock.patch.object(VF.subprocess, "run", return_value=SimpleNamespace(stdout=audio.tobytes())):
        return o.escuchar("x.mp4", TEXTO, srt)


class SegundaEscuchaTest(unittest.TestCase):
    def test_un_descuido_se_resuelve_oyendo_solo_su_tramo(self):
        m = ModeloFalso(distraido=(4,))
        self.assertTrue(escuchar(m)["ok"])
        self.assertEqual([round(s) for s in m.oido_s], [120, 33])

    def test_una_frase_que_no_esta_en_la_voz_sigue_siendo_un_fallo(self):
        for falta in range(len(FRASES)):
            with self.subTest(frase=falta):
                res = escuchar(ModeloFalso(mudas=(falta,)))
                self.assertFalse(res["ok"])
                self.assertEqual(len(res["no_se_oye"]), 1)

    def test_descuido_y_falta_a_la_vez(self):
        res = escuchar(ModeloFalso(distraido=(1,), mudas=(10,)))
        self.assertFalse(res["ok"])
        self.assertEqual(len(res["no_se_oye"]), 1)
        self.assertIn("once", res["no_se_oye"][0])

    def test_lo_que_el_reconocedor_inventa_en_un_silencio_no_cuenta_como_oido(self):
        """Pasó con un vídeo real: siete segundos en silencio y la segunda escucha «oyó» cuatro palabras que no eran."""

        class Inventa(ModeloFalso):
            def transcribe(self, audio, language=None, beam_size=1):
                segmentos, info = super().transcribe(audio, language, beam_size)
                if beam_size > 1:
                    segmentos = [SimpleNamespace(text=segmentos[0].text.replace(FRASES[3], FRASES[3] + " algo que suena parecido pero no es lo que dice el guion"))]
                return segmentos, info

        res = escuchar(Inventa(mudas=(4,)))
        self.assertFalse(res["ok"])
        self.assertEqual(len(res["no_se_oye"]), 1)

    def test_sin_subtitulos_se_repasa_todo(self):
        m = ModeloFalso(distraido=(4,))
        self.assertTrue(escuchar(m, srt=None)["ok"])
        self.assertEqual(len(m.oido_s), 1 + 4)


if __name__ == "__main__":
    unittest.main()
