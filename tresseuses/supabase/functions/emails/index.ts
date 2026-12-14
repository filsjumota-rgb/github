// Tresseuses du Cameroun — fonction serveur « emails » (Supabase Edge Function)
//
// Envoie automatiquement aux tresseuses, par e-mail (service Brevo) :
//   - un e-mail de bienvenue quand elle crée son profil   { type: "bienvenue", id: <uuid> }
//   - son bilan de la semaine, chaque dimanche           { type: "bilan" }
//   - un essai : le bilan d'une tresseuse envoyé à VOTRE adresse   { type: "essai", id: <uuid> }
//   - une seule fois : l'invitation à activer les notifications du site   { type: "activation" }
//     (et son essai, envoyé à VOTRE adresse : { type: "essai-activation" })
//   - un rappel quand une cliente regarde le profil d'une tresseuse qui n'a pas encore activé
//     les notifications (1 par semaine au plus, 3 en tout)   { type: "rappel-notifs", id: <n° de visite> }
//     (et son essai, envoyé à VOTRE adresse : { type: "essai-rappel" })
//   - les vœux de Noël, le 24 et le 25 décembre, matin et soir   { type: "noel", id: "24-matin" | "24-soir" | "25-matin" | "25-soir" }
//     (et son essai : les 4 e-mails envoyés à VOTRE adresse : { type: "essai-noel" })
// Elle est appelée par la base de données (script 09-emails.sql), jamais par le site.
// Le lien « Ne plus recevoir ces e-mails » (en bas de chaque e-mail) ouvre aussi cette fonction.
//
// Secrets à créer dans Supabase > Edge Functions > Secrets :
//   BREVO_API_KEY       la clé API créée dans Brevo (SMTP & API > Clés API)
//   EMAIL_EXPEDITEUR    l'adresse d'envoi, validée dans Brevo (ex. contact@tresseuses237.com)
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
//
// Sécurité : la fonction relit tout dans la base et n'envoie chaque e-mail qu'une seule fois
// (table « notifications » : une bienvenue par tresseuse, un bilan par tresseuse et par semaine).
// Un inconnu qui l'appellerait ne peut donc ni écrire ce qu'il veut, ni envoyer d'e-mails en boucle.

import { createClient } from "npm:@supabase/supabase-js@2.119.0";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const SITE = "https://tresseuses237.com";
const SUPPORT = "https://wa.me/237686851701?text=" + encodeURIComponent("Bonjour, j'ai besoin d'aide sur Tresseuses du Cameroun : ");
const FONCTION = env("SUPABASE_URL") + "/functions/v1/emails";  // lien de désinscription : géré par l'ancienne « emails », toujours en place
const UN_JOUR = 24 * 3600 * 1000;

async function reserver(cle: string): Promise<boolean> {
  const { error } = await db.from("notifications").insert({ cle });
  if (error && error.code !== "23505") console.error("Réservation impossible :", cle, error.message);  // 23505 = déjà envoyée
  return !error;
}
async function liberer(cle: string) { await db.from("notifications").delete().eq("cle", cle); }

// Lien de désinscription signé (impossible à fabriquer pour quelqu'un d'autre).
async function signature(id: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env("SUPABASE_SERVICE_ROLE_KEY")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("stop:" + id)));
  return Array.from(s.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
const lienStop = async (id: string) => `${FONCTION}?stop=${encodeURIComponent(id)}&k=${await signature(id)}`;
async function desinscrite(id: string): Promise<boolean> {
  const { data } = await db.from("emails_stop").select("tresseuse_id").eq("tresseuse_id", id).maybeSingle();
  return !!data;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// Mise en page commune (couleurs du site), lisible sur téléphone.
function page(corps: string, stop: string): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f6f7f2;font-family:Arial,Helvetica,sans-serif;color:#18231c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0f5a3a;color:#ffffff;padding:18px 22px;font-size:20px;font-weight:bold">Tresseuses du Cameroun</td></tr>
<tr><td style="height:6px;background:#e8a317"></td></tr>
<tr><td style="padding:22px;font-size:16px;line-height:1.55">${corps}
<p style="margin:26px 0 0;font-size:14px;color:#5b6a5f">Une question ou un souci ? <a href="${SUPPORT}" style="color:#0f5a3a;font-weight:bold">Écrivez au support sur WhatsApp</a>.</p>
</td></tr></table>
<p style="font-size:12px;color:#5b6a5f;max-width:560px">Vous recevez cet e-mail car vous avez un profil sur tresseuses237.com.
<a href="${stop}" style="color:#5b6a5f">Ne plus recevoir ces e-mails</a></p>
</td></tr></table></body></html>`;
}
const bouton = (href: string, txt: string) =>
  `<p style="margin:22px 0"><a href="${href}" style="background:#0f5a3a;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px;display:inline-block">${txt}</a></p>`;

async function envoyer(email: string, nom: string, sujet: string, html: string, texte: string, stop: string): Promise<boolean> {
  const cle = env("BREVO_API_KEY").trim(), de = env("EMAIL_EXPEDITEUR").trim();
  if (!cle || !de) { console.error("Secrets BREVO_API_KEY ou EMAIL_EXPEDITEUR manquants"); return false; }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Tresseuses du Cameroun", email: de },
      to: [{ email, name: nom }],
      subject: sujet, htmlContent: html, textContent: texte,
      headers: { "List-Unsubscribe": `<${stop}>` },
    }),
  });
  if (!r.ok) console.error("Brevo a refusé l'e-mail :", r.status, await r.text());
  return r.ok;
}

async function emailDe(id: string): Promise<string | null> {
  const { data } = await db.auth.admin.getUserById(id);
  const e = data?.user?.email ?? null;
  // Comptes créés avec un numéro : adresse interne, aucune boîte de réception.
  if (!e || e.toLowerCase().endsWith("@tel.tresseuses237.com")) return null;
  return e;
}

async function bienvenue(id: string) {
  const { data: t } = await db.from("tresseuses").select("id, nom, created_at").eq("id", id).maybeSingle();
  if (!t || Date.now() - new Date(t.created_at).getTime() > UN_JOUR) return;
  const email = await emailDe(id);
  if (!email || await desinscrite(id)) return;
  const cle = `mail-bienvenue-${id}`;
  if (!(await reserver(cle))) return;
  const profil = `${SITE}/#t/${encodeURIComponent(id)}`, stop = await lienStop(id), nom = esc(t.nom);
  const html = page(`<p>Bonjour ${nom} 😊</p>
<p>Bienvenue sur <b>Tresseuses du Cameroun</b> ! Votre profil est en ligne : les clientes de votre ville peuvent maintenant voir votre travail et vous écrire directement sur WhatsApp.</p>
<p><b>3 astuces pour recevoir vos premières clientes :</b></p>
<ol style="padding-left:20px;margin:0">
<li style="margin-bottom:6px">Ajoutez des photos de <b>votre propre travail</b> (jusqu'à 12).</li>
<li style="margin-bottom:6px">Indiquez vos <b>prix</b> : les clientes écrivent plus facilement quand elles les voient.</li>
<li>Partagez le lien de votre profil sur votre <b>statut WhatsApp</b> (bouton « Partager ce profil »).</li>
</ol>
${bouton(profil, "Voir mon profil")}
<p>Chaque dimanche, vous recevrez votre bilan de la semaine : nombre de vues de votre profil et de clientes qui ont cliqué pour vous écrire.</p>`, stop);
  const texte = `Bonjour ${t.nom},\n\nBienvenue sur Tresseuses du Cameroun ! Votre profil est en ligne : ${profil}\n\n` +
    `3 astuces : ajoutez des photos de votre propre travail (jusqu'à 12), indiquez vos prix, et partagez le lien de votre profil sur votre statut WhatsApp.\n\n` +
    `Chaque dimanche, vous recevrez votre bilan de la semaine.\n\nSupport WhatsApp : ${SUPPORT}\nNe plus recevoir ces e-mails : ${stop}`;
  if (!(await envoyer(email, t.nom, "Bienvenue sur Tresseuses du Cameroun 🎉", html, texte, stop))) await liberer(cle);
}

// Numéro de la semaine (pour n'envoyer qu'un bilan par semaine).
function semaine(d = new Date()): string {
  const u = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const j = u.getUTCDay() || 7; u.setUTCDate(u.getUTCDate() + 4 - j);
  const debut = new Date(Date.UTC(u.getUTCFullYear(), 0, 1));
  return `${u.getUTCFullYear()}-${Math.ceil(((u.getTime() - debut.getTime()) / UN_JOUR + 1) / 7)}`;
}

// Essai : envoie le bilan d'une tresseuse à VOTRE adresse (EMAIL_EXPEDITEUR), pas à elle.
async function essai(id: string) {
  const depuis = new Date(Date.now() - 7 * UN_JOUR).toISOString();
  const { data: t } = await db.from("tresseuses").select("id, nom").eq("id", id).maybeSingle();
  if (!t) return console.error("Essai : tresseuse introuvable");
  if (!(await reserver(`mail-essai-${Math.floor(Date.now() / 600000)}`))) return;   // au plus 1 essai toutes les 10 min
  const { data: ev } = await db.from("evenements").select("tresseuse_id, type").eq("tresseuse_id", id).gte("created_at", depuis);
  const m = messageBilan(t, ev ?? [], await lienStop(t.id));
  const ok = await envoyer(env("EMAIL_EXPEDITEUR").trim(), "Essai", "[ESSAI] " + m.sujet, m.html, m.texte, "#");
  console.log(ok ? "Essai envoyé à EMAIL_EXPEDITEUR" : "Essai : échec (voir l'erreur Brevo ci-dessus)");
}

function messageBilan(t: { id: string; nom: string }, mes: { type: string }[], stop: string) {
  const vues = mes.filter((e) => e.type === "vue").length;
  const wa = mes.filter((e) => e.type === "whatsapp").length;
  const appels = mes.filter((e) => e.type === "appel").length;
  const profil = `${SITE}/#t/${encodeURIComponent(t.id)}`, nom = esc(t.nom);
  const chiffres = vues + wa + appels > 0
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:14px 0;border-collapse:collapse">
<tr><td style="padding:10px;background:#fcefd0;border-radius:10px 0 0 10px;text-align:center"><div style="font-size:26px;font-weight:bold">${vues}</div><div style="font-size:13px">vue${vues > 1 ? "s" : ""} du profil</div></td>
<td style="padding:10px;background:#fcefd0;text-align:center"><div style="font-size:26px;font-weight:bold">${wa}</div><div style="font-size:13px">clic${wa > 1 ? "s" : ""} WhatsApp</div></td>
<td style="padding:10px;background:#fcefd0;border-radius:0 10px 10px 0;text-align:center"><div style="font-size:26px;font-weight:bold">${appels}</div><div style="font-size:13px">appel${appels > 1 ? "s" : ""}</div></td></tr></table>
${wa + appels > 0 ? `<p>👏 ${wa + appels > 1 ? "Des clientes ont" : "Une cliente a"} voulu vous contacter ! Leur message commence par « je vous ai trouvée sur Tresseuses du Cameroun ».</p>` : ""}`
    : `<p>Votre profil est bien en ligne. Cette semaine, il n'a pas encore été consulté : c'est normal au début, le site est tout nouveau et nous faisons la publicité chaque semaine.</p>`;
  const html = page(`<p>Bonjour ${nom} 😊</p><p>Voici votre bilan des 7 derniers jours sur <b>Tresseuses du Cameroun</b> :</p>${chiffres}
<p><b>Pour être vue par plus de clientes :</b> partagez le lien de votre profil sur votre statut WhatsApp et ajoutez une ou deux nouvelles photos de votre travail.</p>
${bouton(profil, "Voir mon profil")}`, stop);
  const texte = `Bonjour ${t.nom},\n\nVotre bilan des 7 derniers jours sur Tresseuses du Cameroun : ${vues} vue(s), ${wa} clic(s) WhatsApp, ${appels} appel(s).\n\n` +
    `Pour être vue par plus de clientes : partagez le lien de votre profil sur votre statut WhatsApp et ajoutez de nouvelles photos.\n${profil}\n\n` +
    `Support WhatsApp : ${SUPPORT}\nNe plus recevoir ces e-mails : ${stop}`;
  return { html, texte, sujet: `Votre bilan de la semaine : ${vues} vue${vues > 1 ? "s" : ""} de votre profil` };
}

async function bilan() {
  const depuis = new Date(Date.now() - 7 * UN_JOUR).toISOString();
  const { data: liste } = await db.from("tresseuses").select("id, nom");
  const { data: ev } = await db.from("evenements").select("tresseuse_id, type").gte("created_at", depuis);
  const { data: stops } = await db.from("emails_stop").select("tresseuse_id");
  const stopSet = new Set((stops ?? []).map((s) => s.tresseuse_id));
  const sem = semaine();
  let envoyes = 0;
  for (const t of liste ?? []) {
    if (stopSet.has(t.id)) continue;
    const email = await emailDe(t.id);
    if (!email) continue;
    const cle = `mail-bilan-${t.id}-${sem}`;
    if (!(await reserver(cle))) continue;
    const mes = (ev ?? []).filter((e) => e.tresseuse_id === t.id);
    const stop = await lienStop(t.id);
    const m = messageBilan(t, mes, stop);
    if (await envoyer(email, t.nom, m.sujet, m.html, m.texte, stop)) envoyes++;
    else await liberer(cle);
  }
  console.log(`Bilan ${sem} : ${envoyes} e-mail(s) envoyé(s)`);
}

// Invitation à activer les notifications du site (une seule fois par tresseuse).
function messageActivation(nom: string, stop: string) {
  const lien = `${SITE}/#connexion`, n = esc(nom);
  const html = page(`<p>Bonjour ${n} 😊</p>
<p>Nouveau sur <b>Tresseuses du Cameroun</b> : votre téléphone peut maintenant vous <b>prévenir dès qu'une cliente regarde votre profil</b>, touche « WhatsApp » ou vous appelle, comme TikTok ou Facebook.</p>
<p><b>Pour l'activer (30 secondes) :</b></p>
<ol style="padding-left:20px;margin:0">
<li style="margin-bottom:6px">Touchez le bouton ci-dessous.</li>
<li style="margin-bottom:6px">Connectez-vous avec votre e-mail et votre mot de passe. Mot de passe oublié ? Touchez « Mot de passe oublié ? » sous le bouton de connexion.</li>
<li style="margin-bottom:6px">Une fenêtre apparaît : touchez <b>« Oui, me prévenir »</b>, puis <b>« Autoriser »</b>.</li>
</ol>
${bouton(lien, "Activer mes notifications")}
<p style="font-size:14px;color:#5b6a5f">Sur iPhone : ajoutez d'abord le site à votre écran d'accueil, la page vous explique comment.</p>`, stop);
  const texte = `Bonjour ${nom},\n\nNouveau sur Tresseuses du Cameroun : votre téléphone peut maintenant vous prévenir dès qu'une cliente regarde votre profil, touche « WhatsApp » ou vous appelle.\n\n` +
    `Pour l'activer : ouvrez ${lien}, connectez-vous (mot de passe oublié ? touchez « Mot de passe oublié ? »), puis touchez « Oui, me prévenir » et « Autoriser ».\n\n` +
    `Support WhatsApp : ${SUPPORT}\nNe plus recevoir ces e-mails : ${stop}`;
  return { html, texte, sujet: "🔔 Soyez prévenue dès qu'une cliente regarde votre profil" };
}

async function activation() {
  const { data: liste } = await db.from("tresseuses").select("id, nom");
  const { data: stops } = await db.from("emails_stop").select("tresseuse_id");
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id");  // déjà activées : rien à envoyer
  const exclues = new Set([...(stops ?? []), ...(abos ?? [])].map((s) => s.tresseuse_id));
  let envoyes = 0;
  for (const t of liste ?? []) {
    if (exclues.has(t.id)) continue;
    const email = await emailDe(t.id);
    if (!email) continue;
    const cle = `mail-activation-${t.id}`;
    if (!(await reserver(cle))) continue;  // déjà reçue
    const stop = await lienStop(t.id);
    const m = messageActivation(t.nom, stop);
    if (await envoyer(email, t.nom, m.sujet, m.html, m.texte, stop)) envoyes++;
    else await liberer(cle);
  }
  console.log(`Invitation aux notifications : ${envoyes} e-mail(s) envoyé(s)`);
}

async function essaiActivation(): Promise<string> {
  if (!(await reserver(`mail-essai-activation-${Math.floor(Date.now() / 600000)}`))) return "essai deja fait il y a moins de 10 min, ou reservation impossible";
  const m = messageActivation("Raphaël", "#");
  const ok = await envoyer(env("EMAIL_EXPEDITEUR").trim(), "Essai", "[ESSAI] " + m.sujet, m.html, m.texte, "#");
  const r = ok ? "Essai d'invitation envoye a EMAIL_EXPEDITEUR" : "Essai d'invitation : echec Brevo (voir les logs)";
  console.log(r); return r;
}

// Rappel automatique : une cliente vient de regarder le profil d'une tresseuse qui n'a pas encore
// activé les notifications. Au plus 1 par semaine, 3 en tout ; s'arrête dès qu'elle les active.
const MAX_RAPPELS = 3;
function messageRappel(nom: string, type: string, stop: string) {
  const lien = `${SITE}/#connexion`, n = esc(nom);
  const quoi = type === "whatsapp" ? "vient de toucher « WhatsApp » sur votre profil"
    : type === "appel" ? "vient de toucher « Appeler » sur votre profil"
    : "vient de regarder votre profil";
  const html = page(`<p>Bonjour ${n} 😊</p>
<p>Une cliente <b>${quoi}</b> sur Tresseuses du Cameroun.</p>
<p>Pour être prévenue <b>tout de suite</b> sur votre téléphone la prochaine fois (comme TikTok ou Facebook), activez les notifications : connectez-vous avec le bouton ci-dessous, puis touchez <b>« Oui, me prévenir »</b> et <b>« Autoriser »</b>.</p>
${bouton(lien, "Activer mes notifications")}
<p style="font-size:14px;color:#5b6a5f">Mot de passe oublié ? Touchez « Mot de passe oublié ? » sous le bouton de connexion. Sur iPhone : ajoutez d'abord le site à votre écran d'accueil, la page vous explique comment.</p>`, stop);
  const texte = `Bonjour ${nom},\n\nUne cliente ${quoi} sur Tresseuses du Cameroun.\n\n` +
    `Pour être prévenue tout de suite la prochaine fois, activez les notifications : ouvrez ${lien}, connectez-vous, puis touchez « Oui, me prévenir » et « Autoriser ».\n\n` +
    `Support WhatsApp : ${SUPPORT}\nNe plus recevoir ces e-mails : ${stop}`;
  return { html, texte, sujet: "👀 Une cliente vient de regarder votre profil" };
}

async function rappelNotifs(evId: string) {
  const { data: ev } = await db.from("evenements").select("tresseuse_id, type, created_at").eq("id", evId).maybeSingle();
  if (!ev || Date.now() - new Date(ev.created_at).getTime() > 3600 * 1000) return;
  const tid = ev.tresseuse_id;
  if (await desinscrite(tid)) return;
  const { count: abos } = await db.from("push_abonnements").select("endpoint", { count: "exact", head: true }).eq("tresseuse_id", tid);
  if (abos) return;                                                      // déjà activées
  const { data: invit } = await db.from("notifications").select("envoyee_le").eq("cle", `mail-activation-${tid}`).maybeSingle();
  if (invit && Date.now() - new Date(invit.envoyee_le).getTime() < 3 * UN_JOUR) return;  // invitation toute récente
  const { data: deja } = await db.from("notifications").select("envoyee_le").like("cle", `mail-rappel-notifs-${tid}-%`);
  if ((deja ?? []).length >= MAX_RAPPELS) return;
  if ((deja ?? []).some((d) => Date.now() - new Date(d.envoyee_le).getTime() < 7 * UN_JOUR)) return;
  const { data: t } = await db.from("tresseuses").select("nom").eq("id", tid).maybeSingle();
  const email = await emailDe(tid);
  if (!t || !email) return;
  const cle = `mail-rappel-notifs-${tid}-${semaine()}`;
  if (!(await reserver(cle))) return;                                    // déjà un rappel cette semaine
  const stop = await lienStop(tid);
  const m = messageRappel(t.nom, ev.type, stop);
  if (!(await envoyer(email, t.nom, m.sujet, m.html, m.texte, stop))) await liberer(cle);
}

async function essaiRappel(): Promise<string> {
  if (!(await reserver(`mail-essai-rappel-${Math.floor(Date.now() / 600000)}`))) return "essai deja fait il y a moins de 10 min, ou reservation impossible";
  const m = messageRappel("Raphaël", "vue", "#");
  const ok = await envoyer(env("EMAIL_EXPEDITEUR").trim(), "Essai", "[ESSAI] " + m.sujet, m.html, m.texte, "#");
  const r = ok ? "Essai de rappel envoye a EMAIL_EXPEDITEUR" : "Essai de rappel : echec Brevo (voir les logs)";
  console.log(r); return r;
}

// Vœux de Noël : 4 e-mails, le 24 et le 25 décembre, matin et soir (voir 16-email-noel.sql).
// Chaque moment n'est envoyé qu'une fois par tresseuse et par an.
const MOMENTS_NOEL = ["24-matin", "24-soir", "25-matin", "25-soir"] as const;
type MomentNoel = typeof MOMENTS_NOEL[number];

function messageNoel(moment: MomentNoel, nom: string, profil: string, stop: string) {
  const n = esc(nom);
  const M: Record<MomentNoel, { sujet: string; html: string; texte: string; fin: string }> = {
    "24-matin": {
      sujet: "🎄 C'est la veille de Noël : vos clientes vous cherchent",
      html: `<p>Bonjour ${n} 🎄</p>
<p>C'est la <b>veille de Noël</b> ! Aujourd'hui, beaucoup de femmes cherchent encore une tresseuse pour être belles ce soir et demain.</p>
<p><b>Deux gestes simples pour aujourd'hui :</b></p>
<ul><li>partagez le lien de votre profil sur votre <b>statut WhatsApp</b> (bouton « Partager ce profil ») ;</li>
<li>répondez vite aux messages : une cliente pressée choisit la tresseuse qui répond en premier.</li></ul>`,
      texte: `C'est la veille de Noël ! Aujourd'hui, beaucoup de femmes cherchent encore une tresseuse pour être belles ce soir et demain.\n\n` +
        `Deux gestes simples : partagez le lien de votre profil sur votre statut WhatsApp, et répondez vite aux messages.`,
      fin: "Bonne journée et bon courage",
    },
    "24-soir": {
      sujet: "✨ Joyeux réveillon de Noël",
      html: `<p>Bonsoir ${n} ✨</p>
<p>Après une journée bien remplie, toute l'équipe de <b>Tresseuses du Cameroun</b> vous souhaite un <b>joyeux réveillon de Noël</b>, en famille et avec vos proches.</p>
<p>Reposez vos mains : vous l'avez bien mérité ! Merci pour tout le travail que vous faites pour rendre les femmes belles pendant les fêtes.</p>`,
      texte: `Après une journée bien remplie, toute l'équipe de Tresseuses du Cameroun vous souhaite un joyeux réveillon de Noël, en famille et avec vos proches.\n\n` +
        `Reposez vos mains : vous l'avez bien mérité ! Merci pour tout le travail que vous faites pendant les fêtes.`,
      fin: "Joyeux réveillon",
    },
    "25-matin": {
      sujet: "🎄 Joyeux Noël de la part de Tresseuses du Cameroun",
      html: `<p>Bonjour ${n} 🎄</p>
<p>Toute l'équipe de <b>Tresseuses du Cameroun</b> vous souhaite un <b>joyeux Noël</b> et de très belles fêtes de fin d'année, à vous et à vos proches.</p>
<p>Merci de faire partie des premières tresseuses du site. C'est grâce à vous que les clientes de Douala, Yaoundé et des autres villes peuvent trouver une tresseuse près de chez elles.</p>
<p><b>Petit conseil pour les fêtes :</b> c'est la période où beaucoup de femmes cherchent une coiffure. Partagez le lien de votre profil sur votre <b>statut WhatsApp</b> (bouton « Partager ce profil ») et ajoutez vos plus belles photos récentes.</p>`,
      texte: `Toute l'équipe de Tresseuses du Cameroun vous souhaite un joyeux Noël et de très belles fêtes de fin d'année, à vous et à vos proches.\n\n` +
        `Merci de faire partie des premières tresseuses du site.\n\n` +
        `Petit conseil pour les fêtes : partagez le lien de votre profil sur votre statut WhatsApp et ajoutez vos plus belles photos récentes.`,
      fin: "Joyeuses fêtes",
    },
    "25-soir": {
      sujet: "🙏 Merci, et préparez-vous pour le Nouvel An",
      html: `<p>Bonsoir ${n} 🙏</p>
<p>Nous espérons que vous avez passé une très belle journée de Noël.</p>
<p>Le <b>Nouvel An</b> arrive vite, et les clientes vont de nouveau chercher une coiffure. Prenez 2 minutes pour préparer votre profil :</p>
<ul><li>ajoutez les photos de vos <b>plus belles coiffures des fêtes</b> (avec l'accord de vos clientes) ;</li>
<li>vérifiez que vos <b>prix</b> et vos <b>disponibilités</b> sont à jour.</li></ul>`,
      texte: `Nous espérons que vous avez passé une très belle journée de Noël.\n\n` +
        `Le Nouvel An arrive vite : ajoutez les photos de vos plus belles coiffures des fêtes (avec l'accord de vos clientes) et vérifiez que vos prix et vos disponibilités sont à jour.`,
      fin: "Bonne soirée",
    },
  };
  const m = M[moment];
  const salut = moment.endsWith("soir") ? "Bonsoir" : "Bonjour";
  const html = page(`${m.html}
${bouton(profil, "Voir mon profil")}
<p>${m.fin} ✨<br>L'équipe Tresseuses du Cameroun</p>`, stop);
  const texte = `${salut} ${nom},\n\n${m.texte}\n\nVotre profil : ${profil}\n\n${m.fin},\nL'équipe Tresseuses du Cameroun\n\nSupport WhatsApp : ${SUPPORT}\nNe plus recevoir ces e-mails : ${stop}`;
  return { html, texte, sujet: m.sujet };
}

async function noel(moment: MomentNoel) {
  const an = new Date().getFullYear();
  const { data: liste } = await db.from("tresseuses").select("id, nom");
  const { data: stops } = await db.from("emails_stop").select("tresseuse_id");
  const exclues = new Set((stops ?? []).map((s) => s.tresseuse_id));
  let envoyes = 0;
  for (const t of liste ?? []) {
    if (exclues.has(t.id)) continue;
    const email = await emailDe(t.id);
    if (!email) continue;                                  // inscrite avec un numéro : pas d'e-mail
    const cle = `mail-noel-${an}-${moment}-${t.id}`;
    if (!(await reserver(cle))) continue;                  // déjà reçu cette année
    const stop = await lienStop(t.id);
    const m = messageNoel(moment, t.nom, `${SITE}/#t/${encodeURIComponent(t.id)}`, stop);
    if (await envoyer(email, t.nom, m.sujet, m.html, m.texte, stop)) envoyes++;
    else await liberer(cle);
  }
  console.log(`Vœux de Noël ${an} (${moment}) : ${envoyes} e-mail(s) envoyé(s)`);
}

// Essai : les 4 e-mails de Noël envoyés à VOTRE adresse (EMAIL_EXPEDITEUR), pour les relire.
async function essaiNoel(): Promise<string> {
  if (!(await reserver(`mail-essai-noel-${Math.floor(Date.now() / 600000)}`))) return "essai deja fait il y a moins de 10 min, ou reservation impossible";
  let ok = 0;
  for (const mo of MOMENTS_NOEL) {
    const m = messageNoel(mo, "Raphaël", SITE, "#");
    if (await envoyer(env("EMAIL_EXPEDITEUR").trim(), "Essai", `[ESSAI ${mo}] ` + m.sujet, m.html, m.texte, "#")) ok++;
  }
  const r = `Essai de Noel : ${ok} e-mail(s) sur 4 envoye(s) a EMAIL_EXPEDITEUR`;
  console.log(r); return r;
}

const reponseHtml = (msg: string, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tresseuses du Cameroun</title>` +
  `<body style="font-family:Arial,sans-serif;max-width:480px;margin:40px auto;padding:0 16px;color:#18231c"><h2 style="color:#0f5a3a">Tresseuses du Cameroun</h2><p>${msg}</p>` +
  `<p><a href="${SITE}" style="color:#0f5a3a">Retour au site</a></p></body>`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

Deno.serve(async (req) => {
  try {
    const u = new URL(req.url);
    if (req.method === "GET" || u.searchParams.has("stop")) {      // lien « Ne plus recevoir ces e-mails »
      const id = u.searchParams.get("stop") ?? "", k = u.searchParams.get("k") ?? "";
      if (!/^[0-9a-f-]{36}$/.test(id) || k !== await signature(id)) return reponseHtml("Lien invalide.", 400);
      await db.from("emails_stop").upsert({ tresseuse_id: id });
      return reponseHtml("C'est noté : vous ne recevrez plus nos e-mails. Votre profil reste en ligne normalement.");
    }
    const body = await req.json().catch(() => ({}));
    const id = String(body.id ?? "");
    if (body.type === "bienvenue" && /^[0-9a-f-]{36}$/.test(id)) await bienvenue(id);
    else if (body.type === "bilan") await bilan();
    else if (body.type === "essai" && /^[0-9a-f-]{36}$/.test(id)) await essai(id);
    else if (body.type === "activation") await activation();
    else if (body.type === "essai-activation") return new Response(await essaiActivation());
    else if (body.type === "rappel-notifs" && /^[0-9]+$/.test(id)) await rappelNotifs(id);
    else if (body.type === "essai-rappel") return new Response(await essaiRappel());
    else if (body.type === "noel" && (MOMENTS_NOEL as readonly string[]).includes(id)) await noel(id as MomentNoel);
    else if (body.type === "essai-noel") return new Response(await essaiNoel());
    return new Response("ok (" + String(body.type ?? "?") + ")");  // le type reçu, pour vérifier la version installée
  } catch (e) {
    console.error(e);
    return new Response("erreur", { status: 500 });
  }
});
