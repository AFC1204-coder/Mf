-- Paso 1: pedir los tres ficheros (se sustituye RAMA por el commit). Devuelve tres números.
-- select net.http_get('https://raw.githubusercontent.com/AFC1204-coder/Mf/RAMA/supabase/datos/20261226/' || f) from unnest(array['ideas.json','claves.json','enlaces.json']) with ordinality u(f, n) order by n;

-- Paso 2: comprobar huella y escribir, todo o nada. Cambiar 0, 0, 0 por los tres números.
do $$
declare
  ids bigint[] := array[0, 0, 0]; j text[] := '{}'; t text; i int; a int; b int; c int;
  huellas text[] := array['dac0b6b922703236991719f47d36b16d', '699f51bc0faea29566b360baabc57dd7', '952c40452b4f56752c9ee86f652217fd'];
begin
  for i in 1..3 loop
    select content into t from net._http_response where id = ids[i] and status_code = 200;
    if t is null or md5(t) <> huellas[i] then raise exception 'fichero % distinto o sin descargar', i; end if;
    j := j || t;
  end loop;
  update lecciones l set idea_clave = x->>1 from jsonb_array_elements(j[1]::jsonb) x where l.id = (x->>0)::uuid and coalesce(trim(l.idea_clave), '') = '';
  get diagnostics a = row_count;
  update preguntas p set correcta = (x->>2)::int from jsonb_array_elements(j[2]::jsonb) x where p.id = (x->>0)::uuid and p.correcta = (x->>1)::int;
  get diagnostics b = row_count;
  update preguntas p set leccion_id = (x->>1)::uuid from jsonb_array_elements(j[3]::jsonb) x where p.id = (x->>0)::uuid and p.leccion_id is null;
  get diagnostics c = row_count;
  if a <> 1476 or b <> 230 or c <> 1649 then raise exception 'recuento inesperado: % ideas, % claves, % enlaces', a, b, c; end if;
end $$;
