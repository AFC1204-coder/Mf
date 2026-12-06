import os
import unittest
from pathlib import Path
from unittest import mock

from tools.video.tts import azure_tts as A
from tools.video.tts import get_tts_engine


class AzureTest(unittest.TestCase):
    def test_ssml_declara_espanol_a_la_voz_multilingue_y_no_toca_el_texto(self):
        x = A.ssml("Tom & Jerry <hoy>", "fr-FR-RemyMultilingualNeural", "+0%", "+0Hz")
        self.assertIn('<lang xml:lang="es-ES">', x)
        self.assertIn("Tom &amp; Jerry &lt;hoy&gt;", x)
        self.assertIn('rate="+0%" pitch="+0Hz"', x)
        self.assertNotIn("<lang", A.ssml("Hola", "es-ES-AlvaroNeural"))

    def test_sin_clave_se_para_con_un_mensaje_claro(self):
        with mock.patch.dict(os.environ, {"AZURE_SPEECH_KEY": "", "AZURE_SPEECH_REGION": ""}):
            motor = get_tts_engine(engine="azure", voice=None)
            self.assertEqual(motor.default_voice(), "fr-FR-RemyMultilingualNeural")
            with self.assertRaises(A.AzureSinClave):
                motor.synthesize("Hola.", Path("no-se-escribe.mp3"))

    def test_clave_rechazada_no_se_reintenta(self):
        with mock.patch.dict(os.environ, {"AZURE_SPEECH_KEY": "x", "AZURE_SPEECH_REGION": "westeurope", "AZURE_SPEECH_REST": "1"}):
            motor = get_tts_engine(engine="azure", voice=None)
            resp = mock.Mock(status_code=401, ok=False, content=b"", text="no")
            with mock.patch.object(A.requests, "post", return_value=resp) as post, self.assertRaises(A.AzureSinClave):
                motor.synthesize("Hola.", Path("/tmp/no-se-escribe.mp3"))
            self.assertEqual(post.call_count, 1)


if __name__ == "__main__":
    unittest.main()
