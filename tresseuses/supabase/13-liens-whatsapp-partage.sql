-- Liens WhatsApp tout prêts pour écrire à chaque inscrite, un par un,
-- sans enregistrer son numéro dans vos contacts.
--
-- Utilisation : SQL Editor > coller > Run.
-- Pour chaque ligne : copier la case « lien », l'ouvrir dans le navigateur :
-- WhatsApp s'ouvre sur sa discussion avec le message déjà écrit. Relire, puis Envoyer.
-- Envoyez-les un par un, en laissant un peu de temps entre chaque.

select
  nom,
  ville,
  tel,
  'https://wa.me/237' || tel || '?text=' ||
  replace(replace(replace(replace(replace(
    'Bonjour ' || nom || E',\n\n' ||
    E'Votre profil est en ligne sur Tresseuses du Cameroun ✅\n' ||
    'https://tresseuses237.com/#t/' || id || E'\n\n' ||
    E'💡 Pour recevoir plus de clientes : partagez ce lien sur votre statut WhatsApp, avec une photo de votre plus belle coiffure. Vos clientes y verront vos réalisations et vos prix, et pourront vous écrire directement.\n\n' ||
    E'📲 Enregistrez ce numéro sous « Tresseuses du Cameroun » pour recevoir nos conseils et nouveautés.\n\n' ||
    '— L''équipe Tresseuses du Cameroun',
  '%', '%25'), '#', '%23'), '&', '%26'), E'\n', '%0A'), ' ', '%20') as lien
from public.tresseuses
order by created_at;
