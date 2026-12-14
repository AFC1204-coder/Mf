-- registrar_repaso sube el nivel hasta 6 (intervalos 0·1·3·7·16·35·90 días) y estado_repaso cuenta
-- «Asentadas» como nivel >= 5, pero la restricción solo admitía 0..4: al acertar una tarjeta de nivel 4
-- el UPDATE fallaba y la tarjeta quedaba atascada. Se amplía la restricción a 0..6.
alter table public.repaso drop constraint repaso_nivel_check;
alter table public.repaso add constraint repaso_nivel_check check (nivel >= 0 and nivel <= 6);
