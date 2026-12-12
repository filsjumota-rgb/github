-- Passe les notifications du site sur la nouvelle fonction « alertes- » (adresse : /functions/v1/alertes-) (même code que « push »,
-- version du 12/12 : alerte dès la 1re vue de la journée, résumé du site à 10 h 30, annonce unique « partagez votre profil »).
-- À exécuter APRÈS avoir créé la fonction « alertes » (Via Editor, une seule ligne :
--   import "https://raw.githubusercontent.com/filsjumota-rgb/github/9286f3995b17e52dbde1e7f985872b8fd3c8b80d/tresseuses/supabase/functions/push/index.ts";
-- puis Settings > Verify JWT désactivé).
-- Retour en arrière : relancer ce script en remplaçant « alertes- » par « smart-service ».
-- (Le site appelle toujours « smart-service » pour la clé publique et l'essai : rien ne change pour lui.)

create or replace function public.envoyer_push(p_type text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url     := 'https://exvlootzyvolkkeoxdaz.supabase.co/functions/v1/alertes-',
    body    := jsonb_build_object('type', p_type, 'id', p_id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 60000
  );
exception when others then
  null;  -- une notification ratée ne doit jamais empêcher une visite ou un clic
end $$;
revoke all on function public.envoyer_push(text, text) from public, anon, authenticated;

-- Annonce unique aux tresseuses qui ont activé l'alerte (chacune ne la reçoit qu'une fois) :
select public.envoyer_push('partage', null);

-- Résumé du site chaque jour à 10 h 30 (heure du Cameroun = 9 h 30 UTC) :
select cron.schedule('resume-site-push', '30 9 * * *', $$ select public.envoyer_push('site', null) $$);
