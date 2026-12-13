-- Tresseuses du Cameroun — e-mail « Joyeux Noël » aux tresseuses, chaque 25 décembre à 9 h
-- (heure du Cameroun = 8 h UTC).
-- À exécuter une fois, APRÈS avoir mis à jour la fonction « dynamic-responder » avec le code de
-- functions/emails/index.ts (qui connaît le type « noel »). Peut être relancé sans risque.
--
-- Chaque tresseuse ne reçoit les vœux qu'une seule fois par an (clé mail-noel-<année>-<id>).
-- Celles inscrites avec un numéro de téléphone (sans e-mail) et celles qui ont cliqué sur
-- « Ne plus recevoir ces e-mails » ne reçoivent rien.

select cron.unschedule(jobid) from cron.job where jobname = 'voeux-noel-emails';
select cron.schedule('voeux-noel-emails', '0 8 25 12 *', $$ select public.envoyer_email('noel', null) $$);

-- Vérifier que c'est bien programmé :
-- select jobname, schedule from cron.job where jobname = 'voeux-noel-emails';
