-- Changer le mot de passe d'une tresseuse inscrite avec son NUMÉRO
-- (elle n'a pas d'e-mail, donc pas de lien « mot de passe oublié »).
--
-- 1. Vérifiez d'abord, par WhatsApp, que c'est bien elle (même numéro).
-- 2. Remplacez 677123456 par son numéro (9 chiffres, sans 237 ni espaces)
--    et NOUVEAU par un mot de passe provisoire (lettres + chiffres).
-- 3. Lancez la requête, puis envoyez-lui le mot de passe en privé
--    et demandez-lui de le changer.

update auth.users
set encrypted_password = crypt('NOUVEAU', gen_salt('bf'))
where email = '677123456@tel.tresseuses237.com';

-- Résultat attendu : « 1 row affected ». 0 = numéro introuvable.
