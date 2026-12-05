-- Bilan de la semaine pour chaque tresseuse (lecture seule : ne modifie rien).
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Pour chaque inscrite : ses vues, clics WhatsApp et appels des 7 derniers jours,
-- et un message prêt à copier dans WhatsApp (colonne « Message »).
select
  t.nom                                                              as "Tresseuse",
  t.ville                                                            as "Ville",
  t.tel                                                              as "WhatsApp",
  count(*) filter (where e.type = 'vue')                             as "Vues (7 j)",
  count(*) filter (where e.type = 'whatsapp')                        as "Clics WhatsApp (7 j)",
  count(*) filter (where e.type = 'appel')                           as "Appels (7 j)",
  case
    when count(e.id) = 0 then
      'Bonjour ' || t.nom || ' 😊 Petit point de la semaine sur Tresseuses du Cameroun : ton profil est bien en ligne. '
      || 'Pour être vue plus vite, partage le lien de ton profil sur ton statut WhatsApp (bouton « Partager ce profil ») '
      || 'et ajoute de nouvelles photos de ton travail. On fait aussi la publicité de notre côté 🙏'
    else
      'Bonjour ' || t.nom || ' 😊 Ton bilan de la semaine sur Tresseuses du Cameroun : '
      || count(*) filter (where e.type = 'vue') || ' vue(s) de ton profil, '
      || count(*) filter (where e.type = 'whatsapp') || ' clic(s) sur WhatsApp et '
      || count(*) filter (where e.type = 'appel') || ' appel(s). '
      || 'Les clientes qui t''écrivent depuis le site commencent leur message par « je vous ai trouvée sur Tresseuses du Cameroun ». '
      || 'Ajoute de nouvelles photos pour attirer encore plus de clientes 👏'
  end                                                                as "Message"
from public.tresseuses t
left join public.evenements e
  on e.tresseuse_id = t.id and e.created_at > now() - interval '7 days'
group by t.id, t.nom, t.ville, t.tel
order by count(e.id) desc, t.nom;
