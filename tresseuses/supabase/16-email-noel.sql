-- Tresseuses du Cameroun — vœux de Noël aux tresseuses, 4 envois (heure du Cameroun = UTC + 1) :
--   24 décembre  9 h : « C'est la veille de Noël : vos clientes vous cherchent »
--   24 décembre 19 h : « Joyeux réveillon de Noël »
--   25 décembre  9 h : « Joyeux Noël »
--   25 décembre 19 h : « Merci, et préparez-vous pour le Nouvel An »
-- Par e-mail pour celles qui ont une adresse e-mail ; par notification pour celles inscrites avec
-- leur numéro qui ont activé les alertes. Celles inscrites avec un numéro SANS alertes ne reçoivent
-- rien : vœux par WhatsApp.
--
-- À exécuter une fois, APRÈS avoir mis à jour les deux fonctions : « dynamic-responder » (code de
-- functions/emails/index.ts) et la fonction des alertes (code de functions/push/index.ts).
-- Peut être relancé sans risque : chaque message n'est envoyé qu'une fois par tresseuse et par an.
-- Celles qui ont cliqué sur « Ne plus recevoir ces e-mails » ne reçoivent pas les e-mails.

-- Anciennes programmations (un seul envoi le 25), remplacées par les 4 ci-dessous
select cron.unschedule(jobid) from cron.job where jobname in ('voeux-noel-emails', 'voeux-noel-push');

select cron.unschedule(jobid) from cron.job where jobname like 'noel-%';
select cron.schedule('noel-24-matin-emails', '0 8 24 12 *',  $$ select public.envoyer_email('noel', '24-matin') $$);
select cron.schedule('noel-24-matin-push',   '0 8 24 12 *',  $$ select public.envoyer_push('noel', '24-matin') $$);
select cron.schedule('noel-24-soir-emails',  '0 18 24 12 *', $$ select public.envoyer_email('noel', '24-soir') $$);
select cron.schedule('noel-24-soir-push',    '0 18 24 12 *', $$ select public.envoyer_push('noel', '24-soir') $$);
select cron.schedule('noel-25-matin-emails', '0 8 25 12 *',  $$ select public.envoyer_email('noel', '25-matin') $$);
select cron.schedule('noel-25-matin-push',   '0 8 25 12 *',  $$ select public.envoyer_push('noel', '25-matin') $$);
select cron.schedule('noel-25-soir-emails',  '0 18 25 12 *', $$ select public.envoyer_email('noel', '25-soir') $$);
select cron.schedule('noel-25-soir-push',    '0 18 25 12 *', $$ select public.envoyer_push('noel', '25-soir') $$);

-- Vérification : 8 lignes attendues
select jobname, schedule from cron.job where jobname like 'noel-%' order by jobname;
