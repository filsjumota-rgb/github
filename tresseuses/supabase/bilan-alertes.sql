-- Bilan des alertes du site et des 14 derniers jours (lecture seule : ne modifie rien)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
with
abonnees as (select distinct tresseuse_id from public.push_abonnements),
touchees as (  -- celles qui ont déjà reçu une alerte du site, donc qui étaient abonnées
  select distinct t.id, t.nom from public.tresseuses t
  join public.notifications n
    on n.cle = 'push-partage-' || t.id or n.cle like 'push-site-' || t.id || '-%'
),
parties as (select nom from touchees where id not in (select tresseuse_id from abonnees)),
ev as (
  select type, tresseuse_id, (created_at at time zone 'Africa/Douala')::date as jour
  from public.evenements
),
j as (select (now() at time zone 'Africa/Douala')::date as auj),
p as (  -- 14 jours complets (hier compris) et les 14 d'avant
  select e.type, e.tresseuse_id, e.jour >= j.auj - 14 as recent
  from ev e, j where e.jour >= j.auj - 28 and e.jour < j.auj
)
select "Quoi", "Résultat" from (
  select 1 as o, 'Tresseuses abonnées aux alertes (10 au 11/12)' as "Quoi", (select count(*) from abonnees)::text as "Résultat"
  union all select 2, 'Ne sont plus abonnées', (select count(*) || coalesce(' : ' || string_agg(nom, ', ' order by nom), '') from parties)
  union all select 3, 'Dernier résumé du site envoyé',
    coalesce((select to_char(max(envoyee_le) at time zone 'Africa/Douala', 'DD/MM à HH24:MI') from public.notifications where cle like 'push-site-%'), 'jamais')
  union all select 4, 'Vues, 14 derniers jours', (select count(*) from p where type = 'vue' and recent)::text
  union all select 5, 'Vues, 14 jours d''avant', (select count(*) from p where type = 'vue' and not recent)::text
  union all select 6, 'Clics WhatsApp, 14 derniers jours', (select count(*) from p where type = 'whatsapp' and recent)::text
  union all select 7, 'Clics WhatsApp, 14 jours d''avant', (select count(*) from p where type = 'whatsapp' and not recent)::text
  union all select 8, 'Clics Appeler, 14 derniers jours', (select count(*) from p where type = 'appel' and recent)::text
  union all select 9, 'Les 5 plus vues, 14 derniers jours', coalesce((
    select string_agg(nom || ' (' || n || ')', ', ' order by n desc, nom) from (
      select t.nom, count(*) as n from p join public.tresseuses t on t.id = p.tresseuse_id
      where p.type = 'vue' and p.recent group by t.id, t.nom order by n desc, t.nom limit 5) x), 'aucune')
) r order by o;
