"""Estudio visual de dos reglas de apertura. Sólo genera material de revisión."""

import argparse
import hashlib
import json
import math
import subprocess
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FPS, SECONDS = 24, 49.5
W, H = 1080, 1920
WHITE, GRAY, MINT, GOLD, RED = "#fff6e2", "#b0c6ce", "#61ebc7", "#ffcf69", "#ff9381"
INK = "#071824"
CUES = [
    (0.36, 1.8, "Eliges la puerta uno.", "modelo"),
    (1.81, 4.52, "Hay un premio y las tres son igual de probables.", "modelo"),
    (4.62, 5.88, "Se abre otra puerta.", "modelo"),
    (5.96, 6.9, "Está vacía.", "modelo"),
    (7, 8.85, "¿Te conviene cambiar?", "pregunta"),
    (9.7, 11.21, "Depende de quién la abra.", "tesis"),
    (11.25, 13.55, "Si el presentador siempre evita el premio,", "regla"),
    (13.56, 16.3, "ganas al cambiar cada vez que fallaste al principio.", "regla"),
    (16.39, 18.45, "Dos de cada tres veces.", "regla"),
    (19.2, 20.54, "Ahora abre al azar.", "azar"),
    (20.64, 23.7, "Para elegir entre la dos y la tres, lanza una moneda.", "moneda"),
    (24.28, 26.61, "Mira estas seis partidas igual de probables.", "moneda"),
    (26.65, 28.7, "En dos, destapa el premio.", "cuenta"),
    (29.35, 30.68, "Descártalas.", "cuenta"),
    (31.19, 32.27, "De las cuatro que quedan,", "cuenta"),
    (32.28, 33.59, "ganas dos si cambias.", "cuenta"),
    (33.6, 35.55, "Y dos si te quedas.", "cuenta"),
    (36.15, 37.93, "Fíjate en lo que se ha perdido.", "síntesis"),
    (38.1, 40.5, "Las dos partidas eliminadas eran justo de las", "síntesis"),
    (
        40.51,
        44.47,
        "que habrías ganado al cambiar con el primer presentador.",
        "síntesis",
    ),
    (45.25, 46.84, "Misma puerta vacía.", "tesis"),
    (46.95, 48.55, "Distinta pista.", "tesis"),
]
SOURCES = {
    "modelo": "Adaptación propia de la lección 9b44cbdd-6062-4f5f-8121-e70067297cf1. Puerta vacía equivale a cabra. Un premio uniforme y elección fija. No se recrea el programa.",
    "regla": "Paráfrasis del cuerpo y matiz. Siempre abre otra vacía, desempata al azar y ofrece cambiar. Rosenthal, Monty Hall, Monty Fall, Monty Crawl, p. 4.",
    "azar": "Paráfrasis del último párrafo y de Rosenthal p. 4. Apertura independiente entre las otras dos. Se condiciona a puerta vacía.",
    "moneda": "Ejemplo propio. Moneda justa e independiente para elegir entre 2 y 3. Producto cartesiano de tres premios posibles por dos aperturas.",
    "cuenta": "Cálculo exhaustivo de resultados() y contraste con Rosenthal, p. 4.",
    "síntesis": "Deducción propia. Si abre el premio, este no estaba en 1. En esas posiciones el anfitrión informado habría dejado el premio como alternativa.",
    "tesis": "Paráfrasis de la idea clave. El proceso de selección afecta al valor de una observación.",
    "pregunta": "Pregunta didáctica original, sin atribución.",
}


def resultados():
    return {
        (p, a): "fuera" if p == a else "quedarse" if p == 1 else "cambiar"
        for p in (1, 2, 3)
        for a in (2, 3)
    }


def ease(t):
    x = max(0, min(1, t))
    return x * x * (3 - 2 * x)


@lru_cache(None)
def font(size, serif=False):
    family = "Lora" if serif else "Manrope"
    name = family + "_700Bold.ttf"
    for f in [
        Path("/usr/share/fonts/truetype/artifacts") / family.lower() / name,
        Path(__file__).parent / name,
        Path(name),
    ]:
        if f.exists():
            return ImageFont.truetype(str(f), size)
    return ImageFont.truetype(
        "DejaVuSerif-Bold.ttf" if serif else "DejaVuSans-Bold.ttf", size
    )


def txt(d, x, y, s, size, col=WHITE, serif=False, limit=938, anchor="mm"):
    while size > 31 and font(size, serif).getlength(s) > limit:
        size -= 1
    f = font(size, serif)
    box = d.textbbox((x, y), s, font=f, anchor=anchor)
    if (
        box[0] < 20
        or box[2] > W - 20
        or box[1] < 0
        or box[3] > H
        or box[2] - box[0] > limit + 12
    ):
        raise ValueError((s, box))
    d.text((x, y), s, font=f, anchor=anchor, fill=col)


@lru_cache(None)
def background():
    im = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(im)
    for y in range(H):
        c = math.exp(-(((y - 840) / 610) ** 2))
        d.line((0, y, W, y), (6 + int(c * 8), 18 + int(c * 26), 31 + int(c * 24)))
    for i in range(-9, 10):
        d.line((540 + i * 64, 1220, 540 + i * 220, 1650), "#163542", 2)
    for y in (1220, 1264, 1321, 1399, 1507, 1650):
        d.line((0, y, W, y), "#163542", 2)
    for i in range(3):
        x = 81 + i * 16
        d.line((x, 127, x + 12, 110 - i * 7), MINT, 7)
    txt(d, 155, 111, "MENTE FRÍA", 35, WHITE, anchor="lm")
    txt(d, 1002, 111, "PROBABILIDAD    /    01", 31, GRAY, anchor="rm")
    d.line((80, 172, 1000, 172), "#33505a", 2)
    return im


def star(d, x, y, r):
    pts = [
        (
            x + math.cos(i * math.pi / 8) * r * (0.43 if i % 2 else 1),
            y + math.sin(i * math.pi / 8) * r * (0.43 if i % 2 else 1),
        )
        for i in range(16)
    ]
    d.polygon(pts, GOLD)


def door(d, x, y, n, opened=0, chosen=False):
    c = MINT if chosen else "#7595a2"
    d.polygon(
        [
            (x - 123, y + 225),
            (x + 123, y + 225),
            (x + 181, y + 258),
            (x - 164, y + 258),
        ],
        "#091923",
    )
    d.rounded_rectangle((x - 123, y - 222, x + 123, y + 228), 12, "#071522", c, 5)
    d.rectangle((x - 106, y - 205, x + 106, y + 213), "#061322")
    w = 210 * (1 - 0.88 * opened)
    l = x - 105
    r = l + w
    v = 48 * opened
    d.polygon(
        [(l, y - 204), (r, y - 204 - v), (r, y + 212 + v), (l, y + 212)],
        "#1d655f" if chosen else "#234458",
        c,
        4,
    )
    if opened < 0.62:
        for dy in (-178, 66):
            d.rectangle((l + 15, y + dy, r - 15, y + dy + 116), outline=c, width=2)
        txt(d, l + w / 2, y - 14, str(n), 86, WHITE, True)
    d.ellipse((r - 28, y + 20, r - 8, y + 40), GOLD)
    if opened > 0.8:
        txt(d, x + 14, y, "VACÍA", 36, GRAY)
    if chosen:
        d.polygon([(x - 18, y + 299), (x + 18, y + 299), (x, y + 276)], MINT)
        txt(d, x, y + 345, "TU ELECCIÓN", 34, MINT)


def award(d, x, y, n):
    d.rounded_rectangle((x - 49, y - 61, x + 49, y + 61), 10, "#132436", GOLD, 3)
    txt(d, x, y + 3, str(n), 56, GOLD, True)


def matrix(d, t):
    recap = t >= 35.8
    txt(
        d,
        540,
        271,
        "¿Qué casos se pierden?" if recap else "Seis partidas posibles",
        68,
        WHITE,
        True,
    )
    txt(
        d,
        540,
        385,
        "Ahora él evita el premio"
        if t >= 40.6
        else "Tu puerta es la 1. ¿Qué opción gana?",
        40,
        GRAY,
    )
    for x, label in [(200, "PREMIO"), (468, "ABRE 2"), (812, "ABRE 3")]:
        txt(d, x, 549, label, 37, GOLD if x == 200 else GRAY)
    for p in (1, 2, 3):
        y = 702 + (p - 1) * 207
        award(d, 200, y, p)
        for a, x in ((2, 468), (3, 812)):
            res = resultados()[p, a]
            selected = res == "fuera"
            if t < 24 + 0.18 * ((p - 1) * 2 + a - 2):
                continue
            if selected:
                label = "PREMIO" if t < 29.26 else "FUERA"
                col = RED if t > 26.63 else GRAY
                if 29.26 < t < 35.8:
                    col = "#68828c"
                if t >= 40.6:
                    label, col = "·", "#68828c"
            else:
                col = MINT if res == "cambiar" else WHITE
                label = res.upper()
                if recap:
                    col = "#68828c"
            if t < 26.62:
                label, col = "?", GRAY
            if t >= 40.6 and not selected:
                label = "·"
            fill = "#163947"
            if selected and (26.63 < t < 29.26 or recap) and t < 40.6:
                fill = "#442a35"
            if not selected and (
                (32.3 < t < 33.7 and res == "cambiar")
                or (33.7 < t < 35.8 and res == "quedarse")
            ):
                fill = "#206457"
            d.rounded_rectangle((x - 157, y - 82, x + 157, y + 82), 22, fill, col, 3)
            txt(d, x, y, label, 42, col, limit=286)
    if t >= 40.6:
        progress = ease((t - 40.6) / 1.2)
        for i, y in enumerate((909, 1116)):
            x = 468 + 344 * (progress if i == 0 else 1 - progress)
            d.rounded_rectangle(
                (x - 157, y - 82, x + 157, y + 82), 22, "#473b2c", GOLD, 3
            )
            txt(
                d,
                x,
                y,
                "CAMBIAR"
                if progress == 1
                else "ABRE " + str(3 - i) + " →"
                if i == 0
                else "← ABRE 2",
                42,
                GOLD,
            )
    if t < 26.62:
        line = "3 posiciones × 2 aperturas"
    elif t < 29.26:
        line = "Abre la puerta del premio"
    elif t < 31:
        line = "6 − 2 = 4"
    elif t < 35.8:
        line = "Cambiar gana 2 de 4"
    elif t < 40.6:
        line = "En ambas, fallaste al elegir la 1"
    else:
        line = "Al cambiar, recuperas las dos"
    txt(d, 540, 1360, line, 55, GOLD if recap else MINT, True)


def frame(t):
    im = background().copy()
    d = ImageDraw.Draw(im)
    if t < 9.5:
        txt(d, 540, 315, "¿Cambiarías", 98, WHITE, True)
        txt(d, 540, 432, "de puerta?", 98, MINT, True)
        for n, x in enumerate((220, 540, 860), 1):
            door(d, x, 880, n, ease((t - 4.77) / 1.14) if n == 3 else 0, n == 1)
            if 1.88 < t < 4.64:
                txt(d, x, 580, "1/3", 56, GOLD)
        if t >= 6.5:
            d.line((285, 1328, 485, 1328), MINT, 6)
            d.polygon([(485, 1309), (515, 1328), (485, 1347)], MINT)
            txt(d, 712, 1328, "¿Vas a la 2?", 47, MINT)
    elif t < 18.9:
        txt(d, 540, 292, "Él sabe dónde está", 79, WHITE, True)
        txt(d, 540, 407, "Siempre abre otra vacía y ofrece cambiar.", 40, MINT)
        txt(d, 540, 478, "Si puede elegir, lo hace al azar.", 35, GRAY)
        for x, s in [(209, "PREMIO"), (503, "ELIGES 1"), (835, "AL CAMBIAR")]:
            txt(d, x, 634, s, 36, GRAY)
        for p in (1, 2, 3):
            y = 781 + (p - 1) * 176
            award(d, 209, y, p)
            if t > 10.9 + 0.38 * p:
                txt(d, 503, y, "Aciertas" if p == 1 else "Fallas", 49)
            if t > 12.85 + 0.43 * p:
                c = RED if p == 1 else MINT
                d.rounded_rectangle((684, y - 60, 986, y + 60), 18, "#102634", c, 3)
                txt(d, 835, y, "Pierdes" if p == 1 else "Ganas", 50, c)
        if t > 15.9:
            txt(d, 540, 1355, "Cambiar gana 2 de 3", 70, MINT, True)
    elif t < 24:
        txt(d, 540, 309, "Él abre al azar", 88, WHITE, True)
        txt(d, 540, 435, "Puede destapar el premio.", 46, GRAY)
        for i, x in [(2, 315), (3, 765)]:
            door(d, x, 884, i)
            txt(d, x, 1248, "CARA" if i == 2 else "CRUZ", 39, GOLD)
            txt(d, x, 1358, "1/2", 68, WHITE, True)
        angle = (t - 19) * 4.7
        cy = 854 - 207 * abs(math.sin(angle * 0.5))
        r = 76 * abs(math.cos(angle)) + 4
        d.ellipse((540 - r, cy - 80, 540 + r, cy + 80), "#98612f", GOLD, 6)
        if r > 42:
            star(d, 540, cy, 32)
    elif t < 44.85:
        matrix(d, t)
    else:
        txt(d, 540, 296, "Cambiar tras ver", 78, WHITE, True)
        txt(d, 540, 394, "una puerta vacía", 78, WHITE, True)
        for x, head, fraction, color in [
            (300, "EVITA EL PREMIO", "2/3", MINT),
            (777, "ABRE AL AZAR", "1/2", GOLD),
        ]:
            txt(d, x, 659, head, 36, color)
            txt(d, x, 850, fraction, 158, color, True)
        d.line((540, 606, 540, 982), "#48616f", 3)
        txt(d, 540, 1123, "¿Cómo se generó la pista?", 63, WHITE, True)
        txt(d, 540, 1328, "Modelo de Monty Hall · Dos reglas hipotéticas", 35, GRAY)
        txt(d, 540, 1389, "Mente Fría  /  The Drunkard’s Walk  ·  Lección 2", 32, GRAY)
    for start, end, line, _ in CUES:
        if start <= t < end:
            words = line.split()
            lines = [line]
            if font(52).getlength(line) > 910:
                k = min(
                    range(1, len(words)),
                    key=lambda i: abs(
                        len(" ".join(words[:i])) - len(" ".join(words[i:]))
                    ),
                )
                lines = [" ".join(words[:k]), " ".join(words[k:])]
            for i, s in enumerate(lines):
                txt(d, 540, 1558 + 69 * i, s, 52, limit=913)
    d.line((86, 1748, 994, 1748), "#354652", 5)
    d.line((86, 1748, 86 + 908 * t / SECONDS, 1748), MINT, 6)
    return im


def stamp(t):
    ms = round(1000 * t)
    return f"00:00:{ms // 1000:02},{ms % 1000:03}"


def render(audio, out):
    out.mkdir(parents=True, exist_ok=True)
    if (out / "voz.json").exists():
        raise ValueError("Usa un destino nuevo para no heredar una escucha antigua")
    if (
        abs(
            float(
                subprocess.check_output(
                    [
                        "ffprobe",
                        "-v",
                        "error",
                        "-show_entries",
                        "format=duration",
                        "-of",
                        "csv=p=0",
                        audio,
                    ]
                )
            )
            - SECONDS
        )
        > 0.1
    ):
        raise ValueError("La banda debe estar ajustada a las marcas de 49,5 s")
    data = {
        "mode": "ensayo",
        "sources": SOURCES,
        "reference": "https://probability.ca/jeff/writing/montyfall.pdf",
        "scenes": [
            {"start": a, "end": b, "narration": s, "source": k} for a, b, s, k in CUES
        ],
    }
    (out / "script.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (out / "video.srt").write_text(
        "".join(
            f"{i}\n{stamp(a)} --> {stamp(b)}\n{s}\n\n"
            for i, (a, b, s, k) in enumerate(CUES, 1)
        ),
        encoding="utf-8",
    )
    tmp = out / "borrador.mp4"
    with subprocess.Popen(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "1080x1920",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-i",
            audio,
            "-map",
            "0:v",
            "-map",
            "1:a",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-movflags",
            "+faststart",
            tmp,
        ],
        stdin=subprocess.PIPE,
    ) as proc:
        for i in range(round(SECONDS * FPS)):
            proc.stdin.write(frame(i / FPS).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Falló ffmpeg")
    tmp.replace(out / "video.mp4")
    (out / "huellas.json").write_text(
        json.dumps(
            {
                f: hashlib.sha256((out / f).read_bytes()).hexdigest()
                for f in ("video.mp4", "script.json", "video.srt")
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("audio", type=Path)
    ap.add_argument("destino", type=Path)
    args = ap.parse_args()
    render(args.audio, args.destino)
