-- Revierte 20261226_estanteria_escucha_repaso.sql. OJO: borra las marcas, la cola, lo escuchado y los intentos guardados.
-- La versión anterior de registrar_repaso está en 20261214_repaso_nivel_hasta_6.sql: vuelve a ejecutarla después de esto.
drop function if exists public.repartir_vencidas(text, integer, integer);
drop table if exists public.repaso_intentos;
alter table public.tiempo_lectura drop column if exists escucha;
alter table public.tiempo_lectura alter column segundos drop default;
alter table public.estado_lectura drop column if exists cola;
alter table public.estado_lectura drop column if exists marcas;
