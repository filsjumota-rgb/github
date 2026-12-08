-- Tresseuses du Cameroun — vérification du badge « ★ Premium » (lecture seule, ne modifie rien)
-- Supabase > SQL Editor > New query > coller > Run.

select
  t.nom                                                                   as "Tresseuse",
  t.ville                                                                 as "Ville",
  to_char(t.created_at at time zone 'Africa/Douala', 'DD/MM/YYYY HH24:MI') as "Inscrite le",
  case when ab.premium_until > now() then '✅ Oui' else '❌ Non' end      as "Premium actif",
  to_char(ab.premium_until at time zone 'Africa/Douala', 'DD/MM/YYYY')    as "Premium jusqu'au",
  case when ol.tresseuse_id is not null then 'Oui' else 'Non' end         as "Offre de lancement",
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'tresseuses_notes'
      and column_name = 'premium_until')                                  as "Badge branché (1 = oui)",
  (select count(*) from information_schema.triggers
    where trigger_name = 'offre_lancement')                               as "Offre auto (1 = oui)"
from public.tresseuses t
left join public.abonnements ab      on ab.tresseuse_id = t.id
left join public.offres_lancement ol on ol.tresseuse_id = t.id
order by t.created_at desc;
