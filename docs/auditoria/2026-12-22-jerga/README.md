# Limpieza de notas privadas (22 dic 2026)

Lecciones y preguntas del corpus antiguo mencionaban «SCS», las apuestas del dueño o sus herramientas. Son visibles para cualquiera.

- `cambios.json`: por número de fragmento (`tmp_jerga.n`): `S` sustituciones dentro del fragmento, `R` texto nuevo desde la primera frase afectada hasta el final del párrafo (`""` = borrar). Los números de `KEEP` son menciones de apuestas que son contenido del libro. Un fragmento de `aplicacion_practica` sin entrada se borra si lo anterior mide al menos 120 caracteres.
- `preguntas.json`: preguntas desactivadas (trataban de la propia app o de la vida del dueño) y sustituciones en las demás.

**Deshacer**
```sql
update lecciones l set titulo=b.titulo, cuerpo=b.cuerpo, autocorreccion=b.autocorreccion, aplicacion_practica=b.aplicacion_practica, conexion_cruzada=b.conexion_cruzada from lecciones_backup_20261222 b where b.id=l.id;
update preguntas p set texto=b.texto, opciones=b.opciones, explicacion=b.explicacion, activa=b.activa from preguntas_backup_jerga_20261222 b where b.id=p.id;
```
