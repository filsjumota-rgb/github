-- Qui a activé les notifications du site ? (lecture seule : ne modifie rien)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Une ligne par inscrite : les activées en premier, puis celles à relancer.
select
  t.nom                                                         as "Tresseuse",
  t.ville                                                       as "Ville",
  t.tel                                                         as "WhatsApp",
  case when count(distinct a.endpoint) > 0 then '✅ Oui' else '❌ Pas encore' end as "Notifications activées",
  count(distinct a.endpoint)                                    as "Téléphones",
  to_char(min(a.created_at) at time zone 'Africa/Douala', 'DD/MM à HH24:MI') as "Activée le",
  case when bool_or(n.cle = 'mail-activation-' || t.id) then 'Oui' else 'Non' end as "Invitation e-mail reçue",
  count(distinct n.cle) filter (where n.cle like 'mail-rappel-notifs-%') as "Rappels e-mail reçus",
  case when s.tresseuse_id is not null then 'Désinscrite des e-mails' else '' end as "Remarque"
from public.tresseuses t
left join public.push_abonnements a on a.tresseuse_id = t.id
left join public.notifications n
  on n.cle = 'mail-activation-' || t.id or n.cle like 'mail-rappel-notifs-' || t.id || '-%'
left join public.emails_stop s on s.tresseuse_id = t.id
group by t.id, t.nom, t.ville, t.tel, s.tresseuse_id
order by count(distinct a.endpoint) > 0 desc, t.nom;
