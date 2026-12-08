-- Tresseuses du Cameroun — installation de l'offre de lancement + rattrapage des inscrites
-- Supabase > SQL Editor > New query > coller > Run. Peut être relancé sans risque.
--
-- 1. Installe l'offre automatique (même contenu que 04-offre-lancement.sql) :
--    les 75 premières tresseuses reçoivent 37 jours de Premium à la création de leur profil.
-- 2. Rattrapage : les tresseuses déjà inscrites (qui n'ont jamais reçu l'offre, car elle
--    n'était pas installée) reçoivent leurs 37 jours, comptés à partir d'aujourd'hui,
--    dans l'ordre d'inscription et dans la limite des 75 places.
--    Exclu : le profil de test (numéro 686851701).

-- ---------- 1. Offre automatique ----------
create or replace function public.offre_nb_places() returns int language sql immutable as $$ select 75 $$;
create or replace function public.offre_nb_jours()  returns int language sql immutable as $$ select 37 $$;

create table if not exists public.offres_lancement (
  tresseuse_id  uuid primary key,
  created_at    timestamptz not null default now()
);
alter table public.offres_lancement enable row level security;

create or replace function public.offrir_premium_lancement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(424242);
  if (select count(*) from offres_lancement) >= offre_nb_places() then
    return new;
  end if;
  insert into offres_lancement (tresseuse_id) values (new.id) on conflict do nothing;
  if found then
    insert into abonnements (tresseuse_id, premium_until)
    values (new.id, now() + make_interval(days => offre_nb_jours()))
    on conflict (tresseuse_id) do update
      set premium_until = greatest(abonnements.premium_until, now()) + make_interval(days => offre_nb_jours()),
          updated_at = now();
  end if;
  return new;
end $$;
revoke execute on function public.offrir_premium_lancement() from anon, authenticated, public;

drop trigger if exists offre_lancement on public.tresseuses;
create trigger offre_lancement after insert on public.tresseuses
  for each row execute function public.offrir_premium_lancement();

create or replace function public.places_offertes() returns int
language sql stable security definer set search_path = public as $$
  select greatest(0, offre_nb_places() - (select count(*)::int from offres_lancement))
$$;
grant execute on function public.places_offertes() to anon, authenticated;

-- ---------- 2. Rattrapage des tresseuses déjà inscrites ----------
do $$
declare r record;
begin
  perform pg_advisory_xact_lock(424242);
  for r in
    select t.id from public.tresseuses t
    where regexp_replace(coalesce(t.tel, ''), '\D', '', 'g') <> '686851701'
      and not exists (select 1 from public.offres_lancement o where o.tresseuse_id = t.id)
    order by t.created_at
  loop
    exit when (select count(*) from public.offres_lancement) >= public.offre_nb_places();
    insert into public.offres_lancement (tresseuse_id) values (r.id);
    insert into public.abonnements (tresseuse_id, premium_until)
    values (r.id, now() + make_interval(days => public.offre_nb_jours()))
    on conflict (tresseuse_id) do update
      set premium_until = greatest(abonnements.premium_until, now()) + make_interval(days => public.offre_nb_jours()),
          updated_at = now();
  end loop;
end $$;

-- ---------- 3. Résultat ----------
select
  t.nom                                                                  as "Tresseuse",
  t.ville                                                                as "Ville",
  case when ab.premium_until > now() then 'Oui' else 'Non' end           as "Premium actif",
  to_char(ab.premium_until at time zone 'Africa/Douala', 'DD/MM/YYYY')   as "Premium jusqu'au",
  public.places_offertes()                                               as "Places restantes"
from public.tresseuses t
left join public.abonnements ab on ab.tresseuse_id = t.id
order by t.created_at;
