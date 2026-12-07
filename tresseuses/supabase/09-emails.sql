-- Tresseuses du Cameroun — e-mails automatiques aux tresseuses (bienvenue + bilan du dimanche)
-- À exécuter une fois, APRÈS avoir installé la fonction « emails » et ses secrets (BREVO_API_KEY,
-- EMAIL_EXPEDITEUR), et après 07-notifications.sql. Peut être relancé sans risque.
--
-- Ce script ne change rien au fonctionnement du site : il demande seulement à la base de
-- prévenir la fonction « emails » quand une tresseuse crée son profil, et chaque dimanche à 17 h
-- (heure du Cameroun) pour le bilan. Si l'envoi échoue, l'inscription est quand même enregistrée.

-- Tresseuses qui ont cliqué sur « Ne plus recevoir ces e-mails ». Illisible depuis le site.
create table if not exists public.emails_stop (
  tresseuse_id uuid primary key references public.tresseuses(id) on delete cascade,
  le           timestamptz not null default now()
);
alter table public.emails_stop enable row level security;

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

create or replace function public.email_bienvenue() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform envoyer_email('bienvenue', new.id::text); return null; end $$;

drop trigger if exists email_bienvenue on public.tresseuses;
create trigger email_bienvenue after insert on public.tresseuses
  for each row execute function public.email_bienvenue();

-- Bilan chaque dimanche à 17 h, heure du Cameroun (16 h UTC).
select cron.unschedule(jobid) from cron.job where jobname = 'bilan-hebdo-emails';
select cron.schedule('bilan-hebdo-emails', '0 16 * * 0', $$ select public.envoyer_email('bilan', null) $$);
