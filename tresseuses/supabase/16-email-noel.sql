-- Tresseuses du Cameroun — vœux « Joyeux Noël » aux tresseuses, chaque 25 décembre à 9 h
-- (heure du Cameroun = 8 h UTC) :
--   - par e-mail pour celles qui ont une adresse e-mail ;
--   - par notification pour celles inscrites avec leur numéro qui ont activé les alertes.
-- À exécuter une fois, APRÈS avoir mis à jour les deux fonctions : « dynamic-responder » (code de
-- functions/emails/index.ts) et la fonction des alertes (code de functions/push/index.ts).
-- Peut être relancé sans risque.
--
-- Chaque tresseuse ne reçoit les vœux qu'une seule fois par an (clés mail-noel-<année>-<id> et
-- push-noel-<année>-<id>). Celles qui ont cliqué sur « Ne plus recevoir ces e-mails » ne reçoivent
-- pas l'e-mail. Celles inscrites avec un numéro SANS alertes ne reçoivent rien : vœux par WhatsApp.

select cron.unschedule(jobid) from cron.job where jobname = 'voeux-noel-emails';
select cron.schedule('voeux-noel-emails', '0 8 25 12 *', $$ select public.envoyer_email('noel', null) $$);
select cron.unschedule(jobid) from cron.job where jobname = 'voeux-noel-push';
select cron.schedule('voeux-noel-push', '0 8 25 12 *', $$ select public.envoyer_push('noel', null) $$);

-- Vérifier que c'est bien programmé :
-- select jobname, schedule from cron.job where jobname like 'voeux-noel%';
