"""Preselección local. No escribe en el catálogo, en output ni en la cola."""

import argparse
import csv
import hashlib
import json
import re
import sqlite3
import time
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIDEO = HERE.parent
MAX_SECONDS = 300
MAX_PROPOSALS = 3


def norm(s):
    return " ".join(
        re.findall(
            "[a-z0-9]+",
            unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode(),
        )
    )


def eligible(row):
    return norm(row["decision"] or row["propuesta"]) in {"si", "1", "x", "s"}


def priority(row):
    """Señales para investigar. Nunca sustituyen la lectura."""
    title = norm(row["leccion"])
    signs = {
        "mecanismo": r"por que|como funciona|bucle|mecanismo|efecto de",
        "contraste": r"frente a|diferencia entre|cuando falla|conflicto|tension entre",
        "demostración": r"experimento|simulacion|probabilidad|paradoja|regresion|demora|monty hall",
        "conexión": r"aplicad[oa] a|interaccion entre|relacion entre",
    }
    return [k for k, v in signs.items() if re.search(r"\b(" + v + r")\b", title)]


def classify(new, old):
    if (norm(new["tesis"]), norm(new["mecanismo"])) == (
        norm(old["tesis"]),
        norm(old["mecanismo"]),
    ):
        if norm(new["ejemplo"]) == norm(old["ejemplo"]) or not new.get("aporte"):
            return "repetición"
        return "profundización por contrastar"
    if new["leccion"] == old["leccion"] or norm(new["tesis"]) == norm(old["tesis"]):
        return "continuación por contrastar" if new.get("aporte") else "repetición"
    return "sin coincidencia exacta"


def meaning(a):
    return " ".join(a[k] for k in ("tesis", "mecanismo", "ejemplo"))


def embeddings(strings, model, db, start):
    import numpy as np
    import onnxruntime as rt
    from tokenizers import Tokenizer

    tok = Tokenizer.from_file(str(model / "tokenizer.json"))
    tok.enable_truncation(max_length=128)
    tok.enable_padding(pad_id=1, pad_token="<pad>")
    conf = rt.SessionOptions()
    conf.intra_op_num_threads = 3
    path = model / "model.onnx"
    with path.open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    h.update((model / "tokenizer.json").read_bytes())
    version = h.hexdigest() + "-mean-v1"
    session = rt.InferenceSession(
        str(path), sess_options=conf, providers=["CPUExecutionProvider"]
    )
    db.execute("create table if not exists vectors(k text primary key, v blob)")
    cache = {}
    keys = [hashlib.sha256((version + s).encode()).hexdigest() for s in strings]
    pending = []
    for i, k in enumerate(keys):
        hit = db.execute("select v from vectors where k=?", (k,)).fetchone()
        if hit:
            cache[k] = np.frombuffer(hit[0], dtype=np.float32)
        else:
            pending.append(i)
    for pos in range(0, len(pending), 16):
        if time.monotonic() - start > MAX_SECONDS:
            raise TimeoutError("Pausa. Se conserva la caché. Sin dictamen.")
        batch = pending[pos : pos + 16]
        tokens = tok.encode_batch([strings[i] for i in batch])
        ids = np.array([t.ids for t in tokens], dtype=np.int64)
        mask = np.array([t.attention_mask for t in tokens], dtype=np.int64)
        output = session.run(
            None,
            {
                "input_ids": ids,
                "attention_mask": mask,
                "token_type_ids": np.zeros_like(ids),
            },
        )[0]
        pooled = (output * mask[:, :, None]).sum(1) / mask.sum(1)[:, None]
        for i, v in zip(batch, pooled):
            v = (v / max(1e-8, np.linalg.norm(v))).astype(np.float32)
            cache[keys[i]] = v
            db.execute(
                "insert or replace into vectors values (?,?)", (keys[i], v.tobytes())
            )
        db.commit()
    return np.stack([cache[k] for k in keys])


def archive():
    with (VIDEO / "publicados.csv").open(encoding="utf-8") as f:
        for x in csv.DictReader(f):
            yield (
                "publicada" if x["youtube"] else "registrada",
                x["libro"] + "/" + x["pieza"],
                x["titulo"],
            )
    for p in sorted((VIDEO.parents[1] / "docs/auditoria").glob("*videos*/*.md")):
        if p.stem.lower() in {"leeme", "propuesta", "readme"}:
            continue
        words = p.read_text(encoding="utf-8").split()
        for i in range(0, len(words), 42):
            yield ("guion", p.stem + "#" + str(i), " ".join(words[i : i + 58]))


def scout(rows, old, vectors=None, offset=0, archived=()):
    seen = {x["leccion"] for x in old} | set(archived)
    rows = list(rows)
    positions = {row["leccion_id"]: offset + i for i, row in enumerate(rows)}
    idx = []
    picked = []
    books = set()
    used = set()
    candidates = [
        (priority(x), x) for x in rows if eligible(x) and x["leccion_id"] not in seen
    ]
    candidates.sort(
        key=lambda pair: (
            -len(pair[0]),
            -int(pair[1]["puntos"] or 0),
            pair[1]["leccion_id"],
        )
    )
    for signs, x in candidates:
        if not signs or x["libro_id"] in books or signs[0] in used:
            continue
        if vectors is not None:
            pos = positions[x["leccion_id"]]
            v = vectors[pos]
            if (offset and (vectors[:offset] @ v).max() >= 0.78) or (
                idx and (vectors[idx] @ v).max() >= 0.78
            ):
                continue
            idx.append(pos)
        picked.append([x["leccion_id"], x["libro"], x["leccion"], signs])
        books.add(x["libro_id"])
        used.add(signs[0])
        if len(picked) >= MAX_PROPOSALS:
            break
    return picked


def run(dest, model, ideas):
    start = time.monotonic()
    dest.mkdir(exist_ok=True, parents=True)
    with (VIDEO / "seleccion.csv").open(encoding="utf8") as f:
        rows = {r["leccion_id"]: r for r in csv.DictReader(f)}
    cards = json.loads(ideas.read_text(encoding="utf8"))
    if len(cards) > MAX_PROPOSALS or len({x["id"] for x in cards}) != len(cards):
        raise ValueError("Máximo tres fichas distintas")
    db = sqlite3.connect(dest / "memoria.sqlite")
    db.execute("create table if not exists memoria(id text primary key, ficha text)")
    old = {
        k: json.loads(v) for k, v in db.execute("select * from memoria order by rowid")
    }
    for c in cards:
        if not eligible(rows[c["leccion"]]):
            raise ValueError("Lección excluida")
        if c["id"] in old and old[c["id"]] != c:
            raise ValueError("Usa un id de revisión nuevo")
        if not all(
            c.get(k)
            for k in (
                "autor",
                "tema",
                "visual",
                "enfoque",
                "promesa",
                "limite",
                "aporte",
                "estado",
                "tesis",
                "mecanismo",
                "ejemplo",
            )
        ):
            raise ValueError("Ficha incompleta")
    history = list(archive())
    archived = {
        match
        for kind, _, excerpt in history
        if kind == "guion"
        for match in re.findall(r"lesson_id\s+([0-9a-f-]{36})", excerpt)
    }
    bank = history + [("lección", k, x["leccion"]) for k, x in rows.items()]
    combined = {**old, **{x["id"]: x for x in cards}}
    bank.extend(("memoria", k, meaning(x)) for k, x in combined.items())
    items = list(combined.values())
    report = {
        "publicacion": False,
        "lecciones": len(rows),
        "registros": sum(t != "guion" for t, _, _ in history),
        "fragmentos": sum(t == "guion" for t, _, _ in history),
        "fichas": [],
        "explorar": [],
    }
    vectors = None
    if model:
        vectors = embeddings(
            [x[2] for x in bank] + [meaning(c) for c in cards], model, db, start
        )
    report["explorar"] = scout(rows.values(), items, vectors, len(history), archived)
    for i, c in enumerate(cards):
        prev = [x for x in items if x["id"] != c["id"]]
        links = {x["id"]: classify(c, x) for x in prev}
        recent = [
            x for x in prev if x["estado"] in ("publicada", "piloto", "en preparación")
        ][-5:]
        alerts = [
            k
            for k in ("autor", "tema", "visual", "enfoque")
            if any(x[k] == c[k] for x in recent)
        ]
        matches = [
            (t, k)
            for t, k, excerpt in bank
            if k not in (c["id"], c["leccion"])
            and any(
                norm(tag) in norm(excerpt)
                for tag in c.get("conceptos", [])
                if norm(tag)
            )
        ]
        decision = (
            "descartar" if "repetición" in links.values() else "pendiente de contraste"
        )
        neighbors = {}
        if vectors is not None:
            import numpy as np

            # Contrastar tanto el tratamiento como la idea original.
            title = vectors[len(history) + list(rows).index(c["leccion"])]
            sims = np.maximum(
                vectors[: len(bank)] @ vectors[len(bank) + i],
                vectors[: len(bank)] @ title,
            )
            for j in sims.argsort()[::-1]:
                kind, key, excerpt = bank[j]
                if key in (c["id"], c["leccion"]):
                    continue
                group = neighbors.setdefault(kind, [])
                if len(group) < 3:
                    group.append([key, round(float(sims[j]), 3), excerpt[:125]])
            if (
                any(g[0][1] >= 0.78 for g in neighbors.values())
                and decision != "descartar"
            ):
                decision = "apartar por posible solapamiento"
        elif decision != "descartar":
            decision = "sin contraste semántico"
        if c["leccion"] in archived:
            matches.append(("guion de la misma lección", c["leccion"]))
        if matches and decision != "descartar":
            decision = "apartar por concepto repetido"
        report["fichas"].append(
            {
                "conceptos_repetidos": matches,
                "id": c["id"],
                "criterio": decision,
                "diversidad": alerts,
                "relaciones": links,
                "vecinos": neighbors,
            }
        )
        db.execute(
            "insert or ignore into memoria values (?,?)",
            (c["id"], json.dumps(c, ensure_ascii=False)),
        )
    db.commit()
    db.close()
    (dest / "revision.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf8"
    )
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("destino", type=Path)
    parser.add_argument("--modelo", type=Path)
    parser.add_argument("--ideas", type=Path, default=HERE / "ideas.json")
    args = parser.parse_args()
    result = run(args.destino, args.modelo, args.ideas)
    print(
        result["lecciones"],
        "lecciones.",
        result["registros"],
        "registros. Publicación desactivada.",
    )
    for card in result["fichas"]:
        print(card["id"], card["criterio"])
