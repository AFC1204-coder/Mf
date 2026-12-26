-- Marcas de libro (dejado, en papel), cola de escucha, segundos escuchados e intentos de repaso con fecha.
-- Solo añade columnas y una tabla: nada de lo que hay cambia de valor. Revertir: 20261226_estanteria_escucha_repaso_revertir.sql

-- 1 · Marcas y cola: viajan entre dispositivos como «última lección» (cada campo con su marca de tiempo)
alter table public.estado_lectura add column if not exists marcas jsonb;
alter table public.estado_lectura add column if not exists cola jsonb;

-- 2 · Segundos de audio por lección y día, aparte de los de pantalla
alter table public.tiempo_lectura add column if not exists escucha integer not null default 0 check (escucha between 0 and 86400);
alter table public.tiempo_lectura alter column segundos set default 0;

-- 3 · Un registro por respuesta: permite ver cuánto se recuerda según los días pasados
create table if not exists public.repaso_intentos (
  id bigint generated always as identity primary key,
  usuario_id text not null,
  repaso_id uuid not null references public.repaso(id) on delete cascade,
  evaluacion text not null,
  nivel_antes integer not null,
  nivel_despues integer not null,
  dias_desde_ultima numeric,
  fecha timestamptz not null default now()
);
create index if not exists repaso_intentos_usuario_idx on public.repaso_intentos(usuario_id, fecha);
create index if not exists repaso_intentos_repaso_idx on public.repaso_intentos(repaso_id);
alter table public.repaso_intentos enable row level security;
drop policy if exists repaso_intentos_propio on public.repaso_intentos;
create policy repaso_intentos_propio on public.repaso_intentos for all to authenticated
  using (usuario_id = (select public.mi_usuario())) with check (usuario_id = (select public.mi_usuario()));
revoke all on public.repaso_intentos from anon;
grant select, insert on public.repaso_intentos to authenticated;

-- 4 · registrar_repaso: las mismas reglas de niveles y plazos; ahora además apunta el intento
create or replace function public.registrar_repaso(p_repaso_id uuid, p_evaluacion text)
 returns void language plpgsql set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_nivel integer;
  v_nuevo integer;
  v_dias  integer;
  v_usuario text;
  v_ultima timestamptz;
  c_dias  constant integer[] := array[0,1,3,7,16,35,90];  -- índice = nivel + 1
begin
  select nivel, usuario_id, ultima_revision into v_nivel, v_usuario, v_ultima from repaso where id = p_repaso_id;
  if v_nivel is null then return; end if;
  v_nivel := least(greatest(v_nivel, 0), 6);
  if p_evaluacion = 'fallo' then
    v_nuevo := greatest(v_nivel - 2, 1);
    v_dias  := 1;                                  -- vuelve mañana, no en esta sesión
  elsif p_evaluacion = 'pendiente' then            -- reflexión «aún no»: no castiga
    v_nuevo := v_nivel;
    v_dias  := 3;
  elsif p_evaluacion in ('dudoso','en_proceso') then
    v_nuevo := v_nivel;
    v_dias  := greatest(c_dias[v_nivel + 1], 1);
  elsif p_evaluacion in ('correcto','integrado') then
    v_nuevo := least(v_nivel + 1, 6);
    v_dias  := c_dias[v_nuevo + 1];
  else
    v_nuevo := v_nivel;
    v_dias  := 1;
  end if;
  update repaso set
    nivel = v_nuevo,
    estado = 'activa',
    proxima_revision = now() + make_interval(days => v_dias),
    ultima_revision = now(),
    veces_correcta   = veces_correcta   + case when p_evaluacion in ('correcto','integrado') then 1 else 0 end,
    veces_incorrecta = veces_incorrecta + case when p_evaluacion = 'fallo' then 1 else 0 end
  where id = p_repaso_id;
  insert into repaso_intentos (usuario_id, repaso_id, evaluacion, nivel_antes, nivel_despues, dias_desde_ultima)
  values (v_usuario, p_repaso_id, p_evaluacion, v_nivel, v_nuevo, round((extract(epoch from now() - v_ultima) / 86400)::numeric, 2));
end;
$function$;

-- 5 · Repartir lo vencido: deja para hoy las 10 más antiguas de cada tipo y reparte el resto en p_dias días (no cambia niveles)
create or replace function public.repartir_vencidas(p_usuario text, p_dias integer default 21, p_hoy integer default 10)
 returns integer language plpgsql set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare n integer;
begin
  with v as (
    select id, row_number() over (partition by modo order by proxima_revision, nivel, id) - 1 as k
    from repaso where usuario_id = p_usuario and estado = 'activa' and proxima_revision <= now()
  )
  update repaso r set proxima_revision = now() + make_interval(days => 1 + ((v.k - p_hoy) % greatest(p_dias, 1))::integer)
  from v where r.id = v.id and v.k >= greatest(p_hoy, 0);
  get diagnostics n = row_count;
  return n;
end;
$function$;
revoke all on function public.repartir_vencidas(text, integer, integer) from public, anon;
grant execute on function public.repartir_vencidas(text, integer, integer) to authenticated;
