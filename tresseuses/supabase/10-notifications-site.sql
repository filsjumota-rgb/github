-- Tresseuses du Cameroun — notifications du site sur le téléphone des tresseuses
-- (vues, clics WhatsApp, appels, bilan du dimanche), comme TikTok ou Facebook.
-- À exécuter une fois, APRÈS avoir installé la fonction « push » (nommée « smart-service » dans Supabase),
-- et après 07-notifications.sql et 09-emails.sql. Peut être relancé sans risque.
--
-- Ce script ne change rien au reste du site : une tresseuse ne reçoit des notifications que
-- si elle les a autorisées elle-même dans son espace. Si l'envoi échoue, la visite ou le clic
-- est quand même enregistré normalement.

-- Téléphones abonnés (un par appareil). Le site ne peut ni les lire ni les modifier
-- directement : il passe par les deux fonctions ci-dessous, qui vérifient la tresseuse connectée.
create table if not exists public.push_abonnements (
  endpoint      text primary key,
  tresseuse_id  uuid not null references public.tresseuses(id) on delete cascade,
  p256dh        text not null,
  auth          text not null,
  created_at    timestamptz not null default now()
);
create index if not exists push_abonnements_tresseuse on public.push_abonnements (tresseuse_id);
alter table public.push_abonnements enable row level security;

-- Clés de notification du site (créées automatiquement par la fonction « push »). Illisibles depuis le site.
create table if not exists public.push_cles (
  id        int primary key check (id = 1),
  publique  text not null,
  privee    jsonb not null
);
alter table public.push_cles enable row level security;

-- La tresseuse connectée enregistre son téléphone (ou le reprend, si c'est un téléphone partagé).
create or replace function public.enregistrer_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from tresseuses where id = auth.uid()) then
    raise exception 'Profil introuvable';
  end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'Abonnement invalide';
  end if;
  if (select count(*) from push_abonnements where tresseuse_id = auth.uid() and endpoint <> p_endpoint) >= 10 then
    delete from push_abonnements where endpoint in (
      select endpoint from push_abonnements where tresseuse_id = auth.uid() order by created_at limit 1);
  end if;
  insert into push_abonnements (endpoint, tresseuse_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set tresseuse_id = excluded.tresseuse_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

-- Retire un téléphone (à la déconnexion). Seulement le sien.
create or replace function public.retirer_push(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from push_abonnements where endpoint = p_endpoint and tresseuse_id = auth.uid();
$$;

revoke all on function public.enregistrer_push(text, text, text) from public, anon;
revoke all on function public.retirer_push(text) from public, anon;
grant execute on function public.enregistrer_push(text, text, text) to authenticated;
grant execute on function public.retirer_push(text) to authenticated;

-- Prévient la fonction « push » (en arrière-plan, sans jamais bloquer).
create or replace function public.envoyer_push(p_type text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url     := 'https://exvlootzyvolkkeoxdaz.supabase.co/functions/v1/smart-service',
    body    := jsonb_build_object('type', p_type, 'id', p_id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 60000
  );
exception when others then
  null;  -- une notification ratée ne doit jamais empêcher une visite ou un clic
end $$;
revoke all on function public.envoyer_push(text, text) from public, anon, authenticated;

-- La nouvelle version de la fonction « emails » est installée sous le nom « dynamic-responder »
-- (l'éditeur Supabase n'arrivait plus à ouvrir l'ancienne). Les e-mails partent désormais par elle ;
-- l'ancienne « emails » reste en place pour les liens « Ne plus recevoir ces e-mails » déjà envoyés.
create or replace function public.envoyer_email(p_type text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url     := 'https://exvlootzyvolkkeoxdaz.supabase.co/functions/v1/dynamic-responder',
    body    := jsonb_build_object('type', p_type, 'id', p_id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 60000
  );
exception when others then
  null;  -- un e-mail raté ne doit jamais empêcher une inscription
end $$;
revoke all on function public.envoyer_email(text, text) from public, anon, authenticated;

-- Après chaque vue ou clic :
--  - si la tresseuse a activé les notifications : notification sur son téléphone ;
--  - sinon : e-mail de rappel « Une cliente vient de regarder votre profil » pour l'inviter à les
--    activer (au plus 1 par semaine, 3 en tout, jamais dans les 3 jours après l'invitation).
create or replace function public.push_evenement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from push_abonnements where tresseuse_id = new.tresseuse_id) then
    perform envoyer_push('evenement', new.id::text);
  elsif not exists (select 1 from emails_stop where tresseuse_id = new.tresseuse_id)
    and not exists (select 1 from notifications
                    where cle = 'mail-activation-' || new.tresseuse_id and envoyee_le > now() - interval '3 days')
    and not exists (select 1 from notifications
                    where cle like 'mail-rappel-notifs-' || new.tresseuse_id || '-%' and envoyee_le > now() - interval '7 days')
    and (select count(*) from notifications where cle like 'mail-rappel-notifs-' || new.tresseuse_id || '-%') < 3 then
    perform envoyer_email('rappel-notifs', new.id::text);
  end if;
  return null;
exception when others then
  return null;  -- ne jamais empêcher une visite ou un clic
end $$;
revoke all on function public.push_evenement() from public, anon, authenticated;

drop trigger if exists push_evenement on public.evenements;
create trigger push_evenement after insert on public.evenements
  for each row execute function public.push_evenement();

-- Bilan chaque dimanche à 17 h, heure du Cameroun (16 h UTC), en même temps que l'e-mail.
select cron.unschedule(jobid) from cron.job where jobname = 'bilan-hebdo-push';
select cron.schedule('bilan-hebdo-push', '0 16 * * 0', $$ select public.envoyer_push('bilan', null) $$);

-- Résumé du matin, chaque jour à 8 h (heure du Cameroun, 7 h UTC) : les vues restées en attente
-- depuis la dernière notification (à partir de 3) arrivent même si personne ne regarde le profil ce jour-là.
select cron.unschedule(jobid) from cron.job where jobname = 'resume-matin-push';
select cron.schedule('resume-matin-push', '0 7 * * *', $$ select public.envoyer_push('matin', null) $$);
