# Lote 2 de libros (lista Lector/Grok) — estado a 2026-12-03

Flujo: skill `nuevo-libro`. Proyecto Supabase `aduizdiiacrvpoavjmab`. Prioridad del usuario: no publicar errores.
Cada carpeta tiene el paquete `<slug>.json`, los informes del verificador y, si procede, `<slug>.alta.sql`.
Los ficheros de este directorio son una copia de /tmp/claude-0/libros2/ (que no sobrevive al contenedor).

## Publicados (2026-12-03, visto bueno del usuario)
`sueno`, `subsuelo`, `wilber`, `cptsd`, `fuller`, `livewired`, `orchid` (huellas 0 filas comprobadas; candidatos marcados 'publicado').
Aún sin visuales (diagramas/mapas), sin nota en docs/libros-nuevos.md y sin subir caché de sw.js.

## Con segunda verificación sin ERROR, DUDA aplicadas; cargando/comprobando (ids en el .alta.sql)
`blueprint` (73a8234c…), `sartre` (318e1ff2…), `bostrom` (da9342a3…): cargar, huellas, publicar.

## notbrain
Segunda verificación con ERROR (Sabio Defensor en el paso equivocado); corregido. Falta `verificacion3.json` (tercer verificador) antes de cargar.

## lifton
Falta aplicar `lifton/verificacion.json` y, si hay ERROR, segunda verificación.

## Pasos comunes
1. Cargar `*.alta.sql` SIN cambiar nada (por partes) con `execute_sql` (Supabase). Ignorar begin/commit.
2. `node tools/libros/huellas.js <json> comparar-sql | sed "s/05765ba3-5e4d-4771-8b41-1348a15f9d89/<id del libro>/g"` y ejecutarlo: debe devolver `[]`. Si no, comparar campo a campo (md5 de cada campo) y corregir solo lo distinto.
3. Publicar: `node tools/libros/a-sql.js <json> publicar` (update libros publico=true, fecha_creacion=now(); lecciones y preguntas activa=true).
4. `libros_candidatos`: estado='publicado', libro_id=<id>, publicado_en=now() (casar por titulo; los 12 están 'en_curso').
5. Tras publicar: un diagrama por lección y un mapa por libro (`diagramas.json`, `mapas.json`; lint con `node tools/datos/agregar.mjs diagramas|mapas <fichero> --solo-lint`; fusionar; subir versión de caché en `sw.js` mirando el valor actual).
6. Anotar en `docs/libros-nuevos.md`; `npx vitest run`; PR solo con aprobación del usuario (usar `gh api`).

## Avisos
- Una consulta por llamada: `execute_sql` con varias sentencias solo devuelve la última.
- Los verificadores y cargadores necesitan búsqueda web y Supabase.
- Eliminar `tools/libros/lote2/` cuando el lote esté publicado.
