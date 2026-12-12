-- Revierte 20261212_seguridad.sql (deja todo como estaba el 12 dic 2026).
alter view public.v_dias_activos    set (security_invoker = off);
alter view public.v_sesiones_dia    set (security_invoker = off);
alter view public.v_avisos_eficacia set (security_invoker = off);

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
    execute format('alter function %s reset search_path', f.firma);
  end loop;
end $$;

create or replace function public.set_portada(p_id uuid, p_url text)
returns void language sql security definer set search_path = public as $$
  update public.libros set portada_url = p_url
  where id = p_id and portada_url is null and length(p_url) <= 1000 and p_url ~ '^https://[^ ]+$'
$$;
