"""Hace la lista cerrada de informes antiguos (`docs/auditoria/huellas-antiguas.json`). Se ejecutó una vez, el 23 dic 2026.

    python docs/auditoria/2026-12-23-huellas/sellar.py RECONSTRUIDOS.json …      (los que escribe reconstruir.py)
"""

import json
import re
import sys
from pathlib import Path

AUD = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(AUD.parents[1]))
from tools.video.revision import clave_libro, informe_valido, sha256_archivo  # noqa: E402

rec = {}
for r in sys.argv[1:]:
    rec.update(json.loads(Path(r).read_text(encoding="utf-8")))
lista, fuera = {}, []
for inf in sorted(AUD.glob("*/*.informe.json")):
    d = json.loads(inf.read_text(encoding="utf-8"))
    rel = inf.relative_to(AUD).as_posix()
    if not informe_valido(d):
        fuera.append(rel)
        continue
    md = inf.with_name(inf.name.replace(".informe.json", ".md"))
    corr = inf.parent / "correcciones-aplicadas.json"
    if md.is_file():
        libro, guion = re.match(r"# (.+)", md.read_text(encoding="utf-8")).group(1).strip(), md
    else:
        corr = Path("/no")
        k = clave_libro(inf.name.split(".")[0].replace("-anecdota", ""))
        libro = next((t for t in rec if clave_libro(t) == k or clave_libro(t).startswith(k)), None)
        if not libro:
            fuera.append(rel)
            continue
        guion = Path(__file__).parent / f"{re.sub(r'[^a-z0-9]+', '-', clave_libro(libro))[:60].strip('-')}.guion.json"
        guion.write_text(json.dumps(rec[libro], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    usa = [inf, guion] + ([corr] if corr.is_file() else [])
    lista[rel] = {"libro": libro, "guion": guion.relative_to(AUD).as_posix(), "correcciones": corr.relative_to(AUD).as_posix() if corr.is_file() else None, "archivos": {u.relative_to(AUD).as_posix(): sha256_archivo(u) for u in usa}}
(AUD / "huellas-antiguas.json").write_text(json.dumps(lista, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(lista), "informes sellados; fuera:", fuera)
