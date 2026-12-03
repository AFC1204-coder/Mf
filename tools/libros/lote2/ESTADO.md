# Lote 2 de libros (lista Lector/Grok) — estado a 2026-12-03

Flujo: skill `nuevo-libro`. Proyecto Supabase `aduizdiiacrvpoavjmab`. Prioridad del usuario: no publicar errores.
Cada carpeta tiene el paquete `<slug>.json`, los informes del verificador y, si procede, `<slug>.alta.sql`.
Los ficheros de este directorio son una copia de /tmp/claude-0/libros2/ (que no sobrevive al contenedor).

## Ya cargados en borrador (publico=false), pendientes de comprobar y publicar
| Libro | id | Estado |
|---|---|---|
| El sueño de un hombre ridículo (`sueno`) | 0f75b823-1e0f-4a47-819e-7fd13627adc5 | verificado; huellas 0 filas; **listo para publicar** |
| Memorias del subsuelo (`subsuelo`) | 71dc1025-cb7e-4554-8462-aa4ad3919221 | verificado; huellas 0 filas; **listo para publicar** |
| A Theory of Everything (`wilber`) | ca914b06-9fa9-4f9f-8c1a-b24b2a81c22e | 2 verificaciones sin ERROR; cargado; tras corregir 1 coma en la lección 1 (update ya hecho y comprobado por md5 del cuerpo) **falta repetir la comprobación completa de huellas (debe dar 0 filas)** y publicar |

## Corregidos, lint OK, SQL listo; falta cargar, comprobar huellas y publicar
`cptsd` (Complex PTSD), `fuller` (Foundations of the Science of War), `livewired` (Livewired).
Su verificador independiente no encontró ERROR; las DUDA ya están aplicadas.

## Corregidos tras ERROR; falta SEGUNDA verificación independiente (verificador nuevo, que no lea el informe anterior) antes de cargar
`orchid`, `blueprint`, `notbrain` (You Are Not Your Brain), `bostrom` (Superintelligence), `sartre`.
Guardar el informe nuevo como `verificacion2.json`. Si sale sin ERROR: aplicar DUDA, `a-sql.js ... alta`, cargar, huellas, publicar.

## Verificado con veredicto «corregir»; falta aplicar el informe
`lifton` (Thought Reform): ver `lifton/verificacion.json`. Si hay ERROR, tras corregir hace falta segunda verificación.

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
