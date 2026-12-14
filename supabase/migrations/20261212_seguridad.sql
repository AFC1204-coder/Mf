-- Seguridad (12 dic 2026): avisos del asesor de Supabase que afectan a Mente fría.
-- Reversión: supabase/migrations/20261212_seguridad_revertir.sql
-- No toca contenido ni datos de uso. Las funciones y tablas del otro proyecto (escenarios, mercados…)
-- que comparten esta base de datos se dejan como están.

-- 1 · Vistas de actividad: hasta ahora se ejecutaban con los permisos de su creador y cualquiera con la
--     clave pública podía leer el resumen de días activos de todos. Con security_invoker se aplican las
--     políticas de `eventos` y `push_avisos` (solo el administrador las lee). La app no usa estas vistas.
alter view public.v_dias_activos    set (security_invoker = on);
alter view public.v_sesiones_dia    set (security_invoker = on);
alter view public.v_avisos_eficacia set (security_invoker = on);

-- 2 · Ruta de búsqueda fija en las funciones de la app (evita que un esquema ajeno «suplante» tablas).
--     Se mantiene la ruta que ya usaban (public y extensions), así que no cambia su comportamiento.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as firma
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'update_busqueda', 'buscar_corpus', 'activar_libro_repaso', 'check_logros_after_progreso',
      'check_repaso_pendiente', 'backfill_pregunta_leccion', 'registrar_repaso', 'obtener_cola_repaso',
      'estado_repaso', 'repaso_desde_lecciones', 'check_racha', 'reesc_valida')
  loop
    execute format('alter function %s set search_path = public, extensions, pg_temp', f.firma);
  end loop;
end $$;

-- 3 · Portadas: solo el administrador puede poner una portada (antes, cualquier usuario con sesión
--     podía rellenar las que faltan con una imagen cualquiera).
create or replace function public.set_portada(p_id uuid, p_url text)
returns void language sql security definer set search_path = public, pg_temp as $$
  update public.libros set portada_url = p_url
  where id = p_id and portada_url is null and length(p_url) <= 1000 and p_url ~ '^https://[^ ]+$'
    and public.is_admin()
$$;
