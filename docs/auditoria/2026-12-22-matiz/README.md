# Revisión del matiz (22 dic 2026)

**Problema:** en libros espirituales, literarios, filosóficos o de oficio, muchos matices solo decían «no hay estudios» o «no es falsable». Eso mide el libro con una vara que no es la suya y no enseña nada sobre la idea.

**Criterio nuevo:** criticar cada libro en su terreno. Se piden pruebas a lo empírico; a lo demás, la objeción de una escuela rival, de la propia tradición, de otra lectura posible o de lo que cuesta vivirlo. Se conservan las precauciones de salud y se siguen señalando las promesas de curación. La regla está en `tools/libros/prompts/`, en `docs/libros-preceptos.md` y como aviso en `tools/libros/lint.js`.

**Contenido**
- `matices.json`: 74 matices nuevos, `{8 primeros caracteres del id de la lección: texto}`.
- `preguntas.json`: 31 preguntas que examinaban el matiz antiguo, `{id: {texto, opciones, explicacion, correcta}}`. `null` = ese campo no cambia. La posición de la respuesta correcta no cambia.

**Límites:** lo ha escrito y revisado la misma sesión, sin verificador independiente. Los datos menos conocidos se buscaron en la web; Bai Juyi, Hakuin, Zhuangzi 15, Zaehner, Corbin, Maclean y Groeschel sobre Schucman tienen respaldo. El resto se apoya en conocimiento general. Quedan matices con el mismo patrón fuera de estos 74.

**Audio:** los 74 tienen MP3 grabado con el texto antiguo; la app deja de usarlo hasta que se vuelva a grabar.

**Deshacer**
```sql
update lecciones l set autocorreccion = c.antiguo from correcciones_contenido c
 where c.lote = 'matiz-2026-12-22' and c.leccion_id = l.id and l.autocorreccion = c.nuevo;
update preguntas p set texto = b.texto, opciones = b.opciones, explicacion = b.explicacion
  from preguntas_backup_20261222 b where b.id = p.id;
```
