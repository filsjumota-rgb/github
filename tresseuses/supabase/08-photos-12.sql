-- Tresseuses du Cameroun — passer de 8 à 12 photos par profil
-- À exécuter une fois dans Supabase (SQL Editor), AVANT de mettre le site à jour.
-- Peut être relancé sans risque.

do $$
declare c record;
begin
  -- Retire l'ancienne limite (quel que soit son nom)
  for c in
    select conname from pg_constraint
    where conrelid = 'public.tresseuses'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%array_length(photos%'
  loop
    execute format('alter table public.tresseuses drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.tresseuses
  add constraint photos_max_12 check (coalesce(array_length(photos, 1), 0) <= 12);
