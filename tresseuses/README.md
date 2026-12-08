# Tresseuses du Cameroun

Annuaire gratuit où les tresseuses publient leurs styles, prix, photos et disponibilités, et où les clientes les trouvent par ville, style ou quartier, lisent les avis et les contactent sur WhatsApp.

- `site/` : le site (HTML, CSS, JavaScript, sans compilation)
- `supabase/schema.sql` : la base de données, les règles de sécurité et le stockage des photos
- `index.html` : le premier prototype sur claude.ai

Tant que `site/config.js` est vide, le site tourne en **mode démonstration** : les profils sont des exemples et rien n'est enregistré.

## Mise en ligne (environ 15 minutes, gratuit)

### 1. Créer la base de données (Supabase)
1. Créez un compte sur https://supabase.com, puis **New project**. Choisissez la région la plus proche (Europe, par exemple Frankfurt ou Paris) et notez le mot de passe.
2. Ouvrez **SQL Editor → New query**, collez tout le contenu de `supabase/schema.sql`, puis cliquez sur **Run**.
3. Ouvrez **Project Settings → API** et copiez la **Project URL** et la clé **anon public**.
4. Collez ces deux valeurs dans `site/config.js`.

### 2. Régler les comptes des tresseuses
Dans **Authentication → URL Configuration**, mettez l'adresse du site (étape 3) dans **Site URL**.

Par défaut, Supabase envoie un e-mail de confirmation à chaque nouveau compte. Le service d'e-mail gratuit est limité à quelques messages par heure. Deux possibilités :
- **Plus simple pour démarrer** : dans **Authentication → Sign In / Providers → Email**, décochez **Confirm email**. Les tresseuses sont connectées dès l'inscription.
- **Plus sûr** : gardez la confirmation et branchez un service d'e-mail (Resend, Brevo…) dans **Authentication → SMTP Settings**.

### 3. Publier le site (GitHub Pages)
1. Sur GitHub, ouvrez le dépôt, puis **Settings → Pages → Source : GitHub Actions**.
2. Fusionnez cette branche dans `main`. Le workflow `.github/workflows/tresseuses-pages.yml` publie automatiquement le dossier `site/`.
3. L'adresse s'affiche dans **Actions** et dans **Settings → Pages**. Domaine personnalisé : `https://tresseuses237.com` (Namecheap, DNS vers GitHub Pages).

Si vous voulez un nom de domaine à vous (par exemple `tresseuses.cm`), vous pouvez l'ajouter ensuite dans **Settings → Pages → Custom domain**.

Vous pouvez aussi glisser le dossier `site/` sur https://app.netlify.com/drop.

## Statistiques
Exécuter une fois `supabase/02-statistiques.sql` dans le SQL Editor.

## Premium (Mobile Money via Campay)
Les tresseuses peuvent payer un abonnement Premium (en tête des résultats + badge « ★ Premium »). Le paiement est demandé et **vérifié côté serveur** par la fonction `supabase/functions/premium/index.ts` ; une tresseuse ne peut pas s'accorder le Premium elle-même.

1. Exécuter `supabase/03-premium.sql` dans le SQL Editor.
2. Supabase → **Edge Functions → Deploy a new function → Via Editor** : nom `premium`, coller le contenu de `supabase/functions/premium/index.ts`, **Deploy**.
3. Supabase → **Edge Functions → Secrets**, ajouter :
   - `CAMPAY_USERNAME` et `CAMPAY_PASSWORD` : identifiants de l'application, dans le tableau de bord Campay (rubrique des applications / clés API) ;
   - `CAMPAY_BASE` : `https://demo.campay.net/api` pour les tests, puis `https://www.campay.net/api` en réel ;
   - `PREMIUM_PRIX` : le prix en FCFA (petit montant pour les tests, par ex. 25) ;
   - `PREMIUM_JOURS` : `30`.
4. Tester depuis l'espace tresseuse, encart « ★ Premium ». Tant que la fonction n'est pas installée, l'encart reste masqué.

Ne jamais mettre les identifiants Campay dans le code ni dans `config.js` : seulement dans les secrets Supabase.

## Modération
Le propriétaire du projet Supabase voit et peut supprimer tous les profils et avis dans **Table Editor** (tables `tresseuses` et `avis`). N'importe qui peut laisser un avis sans compte. Le site empêche un même téléphone d'en laisser deux à la même tresseuse, mais ce n'est pas une protection forte : surveillez les avis au début.

## Sécurité
La clé `anon` est publique par conception. Les règles de `schema.sql` font que tout le monde peut lire les profils et les avis, mais chaque tresseuse ne peut créer, modifier ou supprimer que son propre profil et ses propres photos.

## Sécurité
- Règles d'accès (RLS) sur toutes les tables : chaque tresseuse ne modifie que son profil et ses photos ; abonnements et paiements ne sont écrits que par la fonction serveur `premium`.
- `supabase/06-securite.sql` : dates gérées par le serveur, photos limitées au dossier de la tresseuse, limites anti-spam sur les avis et les statistiques.
- Fonction `premium` : paiement vérifié auprès de Campay avant d'accorder le Premium ; au plus 3 demandes de paiement en 10 minutes et 10 par jour par compte.
- Site : politique de sécurité du contenu (CSP), vérification d'intégrité (SRI) de la bibliothèque Supabase, aucun script en ligne, mots de passe de 8 caractères minimum avec lettres et chiffres.
- Ne jamais mettre la clé `service_role`, la clé secrète Supabase ou les identifiants Campay dans le site : uniquement dans les secrets Supabase.

## Notifications Telegram (administratrice)

Nouvelle inscription, nouvel avis, paiement Premium réussi, profil consulté (regroupé par 30 min), clic WhatsApp ou Appeler (regroupé par 5 min), et un résumé chaque soir à 20 h.

1. Telegram : créer un robot avec **@BotFather** (`/newbot`), garder le jeton ; écrire « bonjour » au robot ; obtenir son numéro de discussion avec **@userinfobot**.
2. Supabase → **Edge Functions → Deploy a new function → Via Editor** : nom `notifier`, coller `supabase/functions/notifier/index.ts`, **Deploy**, puis dans ses réglages désactiver **Verify JWT** (la base l'appelle sans jeton ; la fonction relit tout elle-même).
3. Supabase → **Edge Functions → Secrets** : `TELEGRAM_BOT_TOKEN` et `TELEGRAM_CHAT_ID`.
4. Supabase → **Database → Extensions** : activer **pg_cron** (schéma pg_catalog), sinon le résumé de 20 h ne part pas.
5. Supabase → **SQL Editor** : exécuter `supabase/07-notifications.sql`. Un message d’essai arrive sur Telegram (le robot ne peut écrire qu’après un /start envoyé par vous ; le secret TELEGRAM_BOT_TOKEN doit contenir le jeton seul).

Pour arrêter : `drop trigger notif_tresseuse on tresseuses; drop trigger notif_avis on avis; drop trigger notif_paiement on paiements; drop trigger notif_evenement on evenements; select cron.unschedule('resume-quotidien');`

## Cloudflare (accès depuis le réseau MTN)

Le réseau MTN Cameroun n'arrivait pas à joindre les serveurs GitHub Pages (« le serveur ne répondait plus »), alors qu'Orange y arrivait. Le domaine passe donc par Cloudflare (offre gratuite), qui sert de relais :
- Namecheap → serveurs de noms personnalisés : `ivy.ns.cloudflare.com`, `reese.ns.cloudflare.com`.
- Cloudflare → DNS : 4 lignes A vers 185.199.108-111.153 et CNAME `www` → `filsjumota-rgb.github.io`, toutes en « Proxied » (nuage orange).
- Cloudflare → SSL/TLS : mode **Full** (jamais « Flexible », qui ferait tourner le site en boucle avec « Enforce HTTPS » de GitHub).
Les réglages DNS se font désormais dans Cloudflare, plus dans l'onglet Advanced DNS de Namecheap.

## Idée pour plus tard : option « Boutique » (à lancer vers 200 tresseuses inscrites)

- Option payante pour les tresseuses : 500 FCFA / mois (Mobile Money via Campay, comme le Premium).
- Jusqu'à ~10 produits sur le profil (mèches, produits capillaires, perles…) : photo, nom, prix.
- Vente directe sur WhatsApp entre cliente et tresseuse : le site ne touche pas à l'argent des ventes (pas de livraison ni de remboursement à gérer).
- Plus tard : rubrique « Boutique » pour chercher un produit dans toutes les boutiques.

### E-mails automatiques aux tresseuses (bienvenue + bilan du dimanche)
1. Créez un compte gratuit sur https://www.brevo.com (300 e-mails par jour gratuits).
2. Brevo → **Expéditeurs, domaines et IP dédiées → Domaines** : ajoutez `tresseuses237.com`, puis copiez les enregistrements DNS proposés dans **Cloudflare → DNS** (ou utilisez la connexion automatique Cloudflare de Brevo). Attendez que Brevo affiche le domaine comme authentifié.
3. Brevo → **Expéditeurs** : ajoutez l'expéditeur `contact@tresseuses237.com` (nom : Tresseuses du Cameroun).
4. Pour lire les réponses : Cloudflare → **Email → Email Routing**, faites suivre `contact@tresseuses237.com` vers votre boîte personnelle.
5. Brevo → **SMTP & API → Clés API** : créez une clé. Ne la partagez avec personne.
6. Supabase → **Edge Functions → Deploy a new function → Via Editor** : nom `emails`, collez `supabase/functions/emails/index.ts`, **Deploy**, puis désactivez **Verify JWT** dans ses réglages.
7. Supabase → **Edge Functions → Secrets** : `BREVO_API_KEY` = la clé Brevo, `EMAIL_EXPEDITEUR` = `contact@tresseuses237.com`.
8. Supabase → **SQL Editor** : exécutez `supabase/09-emails.sql`.
9. Essai (envoie le bilan d'une tresseuse à VOTRE adresse, pas à elle) :
   `select public.envoyer_email('essai', (select id::text from public.tresseuses order by created_at limit 1));`

## Notifications du site pour les tresseuses (vues, WhatsApp, appels, bilan)
Une tresseuse qui ouvre son espace voit une fenêtre « Soyez prévenue dès qu'une cliente regarde votre profil ». Elle touche « Oui », puis « Autoriser ». Elle reçoit ensuite sur son téléphone, même site fermé :
- 👀 une alerte toutes les 3 nouvelles vues (au plus une par jour) ;
- 💬 / 📞 une alerte quand une cliente touche « WhatsApp » ou « Appeler » (au plus une par type toutes les 15 minutes) ;
- 📊 son bilan le dimanche à 17 h, en plus de l'e-mail.

Android : fonctionne dans Chrome. iPhone : il faut d'abord ajouter le site à l'écran d'accueil (la fenêtre l'explique).

Installation (aucun secret à créer : les clés sont fabriquées automatiquement) :
1. Supabase → **Edge Functions → Deploy a new function → Via Editor** : nom `smart-service` (nom réellement utilisé), coller `supabase/functions/push/index.ts`, **Deploy**.
2. Dans les réglages de la fonction `push`, **désactiver « Enforce JWT Verification »** (la base l'appelle sans jeton, comme `emails`).
3. Exécuter `supabase/10-notifications-site.sql` dans le SQL Editor.
4. Publier le site (fichiers `site/app.js`, `site/sw.js`, `site/index.html`, `site/style.css`, `site/i18n.js`, pages de confidentialité).
5. Tester depuis son propre espace tresseuse : « Oui, me prévenir » → « Autoriser » → la notification « 🔔 Notifications activées » doit arriver.

## Mot de passe oublié
Sur la page de connexion, « Mot de passe oublié ? » envoie un e-mail (par Supabase) avec un lien. La tresseuse revient sur le site, déjà connectée, et choisit un nouveau mot de passe.
- **Authentication → URL Configuration** : `Site URL` = `https://tresseuses237.com`.
- **Authentication → Emails → SMTP Settings** : brancher Brevo (sinon Supabase n'envoie que quelques e-mails par heure).
- **Authentication → Emails → Templates → Reset Password** : objet « Choisissez un nouveau mot de passe », message en français avec le lien `{{ .ConfirmationURL }}`.

## Inviter les inscrites à activer les notifications (une seule fois)
Après la mise en ligne des notifications, dans le SQL Editor :
1. Essai (arrive à EMAIL_EXPEDITEUR) : `select public.envoyer_email('essai-activation', null);`
2. Envoi à toutes les inscrites qui n'ont pas encore activé : `select public.envoyer_email('activation', null);`
Chaque tresseuse ne reçoit cette invitation qu'une fois. Le bouton ouvre `https://tresseuses237.com/#connexion` (formulaire de connexion).

### Résumé du matin
Chaque jour à 8 h (heure du Cameroun), une tresseuse qui a activé les notifications reçoit les vues restées en attente
depuis sa dernière notification (à partir de 3), même si personne ne regarde son profil ce jour-là. Installé avec
`10-notifications-site.sql`.

### Rappel automatique (« 👀 Une cliente vient de regarder votre profil »)
Installé avec `10-notifications-site.sql` (relancer ce script après une mise à jour). Quand une cliente regarde le
profil d'une tresseuse qui n'a pas encore activé les notifications, elle reçoit cet e-mail avec le bouton
« Activer mes notifications ». Au plus 1 par semaine, 3 en tout, jamais dans les 3 jours après l'invitation,
et plus rien dès qu'elle les active ou clique sur « Ne plus recevoir ces e-mails ».
Essai (arrive à EMAIL_EXPEDITEUR) : `select public.envoyer_email('essai-rappel', null);`

### Qui a activé les notifications ?
Coller `supabase/suivi-notifications.sql` dans le SQL Editor puis « Run » : une ligne par inscrite
(activée ou pas, nombre de téléphones, date, invitation et rappels reçus). Lecture seule.
