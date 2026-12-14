-- Revertir: vuelve a 0..4. Antes, baja a 4 las tarjetas que hayan pasado de ese nivel (si no, falla).
update public.repaso set nivel = 4 where nivel > 4;
alter table public.repaso drop constraint repaso_nivel_check;
alter table public.repaso add constraint repaso_nivel_check check (nivel >= 0 and nivel <= 4);
