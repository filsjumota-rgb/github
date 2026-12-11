-- Passe les notifications du site sur la nouvelle fonction « alertes » (même code que « push »,
-- version du 12/12 : alerte dès la 1re vue de la journée + annonce unique « partagez votre profil »).
-- À exécuter APRÈS avoir créé la fonction « alertes » (Via Editor, une seule ligne :
--   import "https://raw.githubusercontent.com/filsjumota-rgb/github/b715058d9fc9178cd07a4380d4a4f7d53b566be3/tresseuses/supabase/functions/push/index.ts";
-- puis Settings > Verify JWT désactivé).
-- Retour en arrière : relancer ce script en remplaçant « alertes » par « smart-service ».
-- (Le site appelle toujours « smart-service » pour la clé publique et l'essai : rien ne change pour lui.)

create or replace function public.envoyer_push(p_type text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url     := 'https://exvlootzyvolkkeoxdaz.supabase.co/functions/v1/alertes',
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
