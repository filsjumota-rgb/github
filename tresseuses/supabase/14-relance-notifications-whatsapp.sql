-- Inscrites qui n'ont PAS encore activé les notifications, avec un lien WhatsApp tout prêt.
-- Celles qui les ont déjà activées n'apparaissent pas.
-- Utilisation : SQL Editor > coller > Run. Copier la case « lien », l'ouvrir : WhatsApp s'ouvre
-- avec le message déjà écrit. Relire, puis Envoyer. Un par un.

select
  t.nom, t.ville, t.tel,
  'https://wa.me/237' || t.tel || '?text=' ||
  replace(replace(replace(replace(replace(
    'Bonjour ' || t.nom || E',\n\n' ||
    E'🔔 Recevez une alerte sur votre téléphone dès qu''une cliente regarde votre profil ou veut vous écrire sur Tresseuses du Cameroun.\n\n' ||
    E'Pour l''activer (1 minute) :\n' ||
    E'1. Ouvrez https://tresseuses237.com/#espace et connectez-vous.\n' ||
    E'2. Une fenêtre apparaît : touchez « Oui, me prévenir », puis « Autoriser ».\n\n' ||
    E'Sur iPhone, ajoutez d''abord le site à votre écran d''accueil : la page vous explique comment.\n\n' ||
    '— L''équipe Tresseuses du Cameroun',
  '%', '%25'), '#', '%23'), '&', '%26'), E'\n', '%0A'), ' ', '%20') as lien
from public.tresseuses t
where not exists (select 1 from public.push_abonnements a where a.tresseuse_id = t.id)
order by t.created_at;
