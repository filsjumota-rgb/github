// Tresseuses du Cameroun — fonction serveur « push » (Supabase Edge Function)
//
// Envoie des notifications sur le téléphone des tresseuses (notifications du site, comme
// TikTok ou Facebook), quand elles les ont autorisées dans leur espace « Je suis tresseuse » :
//   - 👀 une cliente a regardé son profil (dès la 1re vue, au plus 1 alerte de vues par jour)
//   - 💬 une cliente a touché « WhatsApp » sur son profil
//   - 📞 une cliente a touché « Appeler » sur son profil
//   - 📊 son bilan de la semaine, le dimanche à 17 h (en plus de l'e-mail)
//   - 🔥 chaque jour à 10 h 30 : le nombre de vues de profils de la veille sur tout le site   { type: "site" }
//     (à toutes les tresseuses qui ont activé l'alerte ; rien les jours sans vue)
//   - 📣 une seule fois : « Partagez votre profil sur votre statut WhatsApp »   { type: "partage" }
//     (lancé à la main depuis le SQL Editor ; chaque tresseuse ne la reçoit qu'une fois)
//
// Qui l'appelle :
//   - la base de données (script 10-notifications-site.sql) après chaque vue ou clic
//     { type: "evenement", id: <nombre> } et le dimanche { type: "bilan" } ;
//   - le site, pour obtenir la clé publique { type: "cle" } et, une fois les notifications
//     autorisées, pour envoyer une notification d'essai { type: "essai" } (tresseuse connectée).
//
// Aucun secret à créer : les clés de notification (VAPID) sont fabriquées automatiquement au
// premier appel et rangées dans la table « push_cles », illisible depuis le site.
// SUPABASE_URL, SUPABASE_ANON_KEY et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
//
// Sécurité : la fonction ne fait jamais confiance au contenu de la requête. Elle relit
// l'événement dans la base, ignore ceux de plus d'une heure, et la table « notifications »
// garantit qu'une même alerte n'est envoyée qu'une fois (vues : 1 alerte par jour au plus, résumé du matin compris ; WhatsApp et appel :
// 1 par type toutes les 15 minutes ; bilan : 1 par semaine ; essai : 1 par minute).

import { createClient } from "npm:@supabase/supabase-js@2.119.0";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const CONTACT = "mailto:contact@tresseuses237.com";
const UNE_HEURE = 3600 * 1000, UN_JOUR = 24 * UNE_HEURE;
const SEUIL_VUES = 1;  // dès la 1re vue de la journée (au plus 1 alerte de vues par jour)

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

// ---------- WEBPUSH (début) : chiffrement RFC 8291 et signature VAPID RFC 8292, WebCrypto seul ----------
const enc = new TextEncoder();
function b64u(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deb64u(s: string): Uint8Array {
  const t = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
}
function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
}
async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

// Nouvelle paire de clés VAPID : { publique (base64url, 65 octets), privee (JWK) }
export async function nouvellesCles(): Promise<{ publique: string; privee: JsonWebKey }> {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  return {
    publique: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)),
    privee: await crypto.subtle.exportKey("jwk", kp.privateKey),
  };
}

// Chiffre le message pour un abonnement (en-tête aes128gcm + contenu chiffré).
export async function chiffrer(p256dh: string, authSecret: string, message: Uint8Array): Promise<Uint8Array> {
  const uaPublic = deb64u(p256dh), auth = deb64u(authSecret);
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(message, new Uint8Array([2]))));
  const entete = new Uint8Array(21);
  entete.set(salt, 0);
  new DataView(entete.buffer).setUint32(16, 4096);
  entete[20] = asPublic.length;
  return concat(entete, asPublic, chiffre);
}

// En-tête « Authorization » VAPID pour le service de notification de l'abonnement.
export async function vapid(endpoint: string, publique: string, privee: JsonWebKey, sujet: string): Promise<string> {
  const aud = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const c = b64u(enc.encode(JSON.stringify({ aud, exp, sub: sujet })));
  const k = await crypto.subtle.importKey("jwk", privee, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(`${h}.${c}`));
  return `vapid t=${h}.${c}.${b64u(sig)}, k=${publique}`;
}
// ---------- WEBPUSH (fin) ----------

// Clés VAPID du site (créées au premier appel, puis toujours les mêmes).
let clesCache: { publique: string; privee: JsonWebKey } | null = null;
async function cles() {
  if (clesCache) return clesCache;
  const { data } = await db.from("push_cles").select("publique, privee").eq("id", 1).maybeSingle();
  if (data) return (clesCache = data as { publique: string; privee: JsonWebKey });
  const n = await nouvellesCles();
  await db.from("push_cles").insert({ id: 1, publique: n.publique, privee: n.privee });  // ignoré si une autre requête a gagné
  const { data: d2 } = await db.from("push_cles").select("publique, privee").eq("id", 1).single();
  return (clesCache = d2 as { publique: string; privee: JsonWebKey });
}

async function reserver(cle: string): Promise<boolean> {
  const { error } = await db.from("notifications").insert({ cle });
  return !error;
}
async function liberer(cle: string) { await db.from("notifications").delete().eq("cle", cle); }

type Notif = { titre: string; texte: string; tag: string; url?: string };

// Envoie la notification sur tous les téléphones de la tresseuse. Renvoie le nombre de réussites.
async function notifier(tresseuseId: string, n: Notif): Promise<number> {
  const { data: abos } = await db.from("push_abonnements").select("endpoint, p256dh, auth").eq("tresseuse_id", tresseuseId);
  if (!abos?.length) return 0;
  const k = await cles();
  const message = enc.encode(JSON.stringify({ title: n.titre, body: n.texte, tag: n.tag, url: n.url ?? "/#espace" }));
  let ok = 0;
  for (const a of abos) {
    try {
      const r = await fetch(a.endpoint, {
        method: "POST",
        headers: {
          Authorization: await vapid(a.endpoint, k.publique, k.privee, CONTACT),
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          TTL: "86400",
          Urgency: n.tag === "vues" ? "normal" : "high",
        },
        body: await chiffrer(a.p256dh, a.auth, message),
      });
      if (r.ok) ok++;
      else if (r.status === 404 || r.status === 410) await db.from("push_abonnements").delete().eq("endpoint", a.endpoint);  // téléphone désabonné
      else console.error("Notification refusée :", r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error("Notification : erreur réseau", e); }
  }
  return ok;
}

const aDesAbonnements = async (id: string) =>
  ((await db.from("push_abonnements").select("endpoint", { count: "exact", head: true }).eq("tresseuse_id", id)).count ?? 0) > 0;
const jourCameroun = (d = new Date()) => new Date(d.getTime() + UNE_HEURE).toISOString().slice(0, 10);  // UTC+1
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

async function compter(id: string, type: string, depuis?: string): Promise<number> {
  let q = db.from("evenements").select("id", { count: "exact", head: true }).eq("tresseuse_id", id).eq("type", type);
  if (depuis) q = q.gt("created_at", depuis);
  return (await q).count ?? 0;
}

async function evenement(id: string) {
  const { data: ev } = await db.from("evenements").select("id, tresseuse_id, type, created_at").eq("id", Number(id)).maybeSingle();
  if (!ev || Date.now() - new Date(ev.created_at).getTime() > UNE_HEURE) return;
  if (!(await aDesAbonnements(ev.tresseuse_id))) return;
  const t = ev.tresseuse_id;

  if (ev.type === "whatsapp" || ev.type === "appel") {
    const cle = `push-${ev.type}-${t}-${Math.floor(Date.now() / (15 * 60 * 1000))}`;
    if (!(await reserver(cle))) return;
    const n: Notif = ev.type === "whatsapp"
      ? { titre: "💬 Une cliente veut vous écrire !", tag: "whatsapp",
          texte: "Elle a touché « WhatsApp » sur votre profil. Son message commence par « je vous ai trouvée sur Tresseuses du Cameroun »." }
      : { titre: "📞 Une cliente veut vous appeler !", tag: "appel",
          texte: "Elle a touché « Appeler » sur votre profil. Gardez votre téléphone près de vous." };
    if (!(await notifier(t, n))) await liberer(cle);
    return;
  }

  // Vues : alerte dès 3 nouvelles vues depuis la dernière alerte (ou depuis l'activation), 1 par jour.
  const jour = `push-vues-${t}-${jourCameroun()}`;
  const { data: deja } = await db.from("notifications").select("cle")
    .in("cle", [jour, `push-vues-${t}-matin-${jourCameroun()}`]).limit(1).maybeSingle();
  if (deja) return;  // déjà une alerte de vues aujourd'hui (celle de la journée ou le résumé du matin)
  const { data: derniere } = await db.from("notifications").select("envoyee_le").like("cle", `push-vues-${t}-%`)
    .order("envoyee_le", { ascending: false }).limit(1).maybeSingle();
  const { data: premier } = await db.from("push_abonnements").select("created_at").eq("tresseuse_id", t)
    .order("created_at", { ascending: true }).limit(1).maybeSingle();
  const depuis = derniere?.envoyee_le ?? premier?.created_at;
  const nouvelles = await compter(t, "vue", depuis);
  if (nouvelles < SEUIL_VUES) return;
  if (!(await reserver(jour))) return;
  const total = await compter(t, "vue");
  const n: Notif = nouvelles === 1
    ? { titre: "👀 Une cliente vient de regarder votre profil", tag: "vues",
        texte: `Elle a vu vos coiffures et vos prix (${pluriel(total, "vue")} au total). Ajoutez une nouvelle photo pour la convaincre !` }
    : { titre: `👀 ${pluriel(nouvelles, "nouvelle vue")} sur votre profil`, tag: "vues",
        texte: `Des clientes regardent votre travail (${pluriel(total, "vue")} au total). Ajoutez une nouvelle photo pour les convaincre !` };
  if (!(await notifier(t, n))) await liberer(jour);
}

// Numéro de la semaine (un seul bilan par semaine).
function semaine(d = new Date()): string {
  const u = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const j = u.getUTCDay() || 7; u.setUTCDate(u.getUTCDate() + 4 - j);
  const debut = new Date(Date.UTC(u.getUTCFullYear(), 0, 1));
  return `${u.getUTCFullYear()}-${Math.ceil(((u.getTime() - debut.getTime()) / UN_JOUR + 1) / 7)}`;
}

async function bilan() {
  const depuis = new Date(Date.now() - 7 * UN_JOUR).toISOString(), sem = semaine();
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id");
  let envoyes = 0;
  for (const t of new Set((abos ?? []).map((a) => a.tresseuse_id as string))) {
    const cle = `push-bilan-${t}-${sem}`;
    if (!(await reserver(cle))) continue;
    const [v, w, a] = await Promise.all(["vue", "whatsapp", "appel"].map((ty) => compter(t, ty, depuis)));
    const n: Notif = { titre: "📊 Votre bilan de la semaine", tag: "bilan",
      texte: v + w + a > 0
        ? `${pluriel(v, "vue")}, ${pluriel(w, "clic")} WhatsApp et ${pluriel(a, "appel")} ces 7 derniers jours. Touchez pour voir le détail.`
        : "Votre profil est en ligne. Partagez son lien sur votre statut WhatsApp pour attirer vos premières clientes." };
    if (await notifier(t, n)) envoyes++; else await liberer(cle);
  }
  console.log(`Bilan ${sem} : ${envoyes} notification(s) envoyée(s)`);
}

// Résumé du matin (8 h, heure du Cameroun) : les vues restées en attente depuis la dernière
// notification (par ex. les vues de la fin de journée d'hier) arrivent automatiquement, même si
// personne ne regarde le profil ce jour-là. Toujours à partir de 3 vues ; sinon elles restent
// comptées pour la prochaine notification. La clé « push-vues-<id>-matin-<jour> » remet le compteur à zéro
// sans empêcher l'alerte normale des 3 vues dans la journée.
async function matin() {
  const jour = jourCameroun();
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id, created_at").order("created_at");
  const premiers = new Map<string, string>();
  for (const a of abos ?? []) if (!premiers.has(a.tresseuse_id)) premiers.set(a.tresseuse_id, a.created_at);
  let envoyes = 0;
  for (const [t, premier] of premiers) {
    const { data: derniere } = await db.from("notifications").select("envoyee_le").like("cle", `push-vues-${t}-%`)
      .order("envoyee_le", { ascending: false }).limit(1).maybeSingle();
    const nouvelles = await compter(t, "vue", derniere?.envoyee_le ?? premier);
    if (nouvelles < SEUIL_VUES) continue;
    const cle = `push-vues-${t}-matin-${jour}`;
    if (!(await reserver(cle))) continue;
    const total = await compter(t, "vue");
    const n: Notif = { titre: `👀 ${pluriel(nouvelles, "nouvelle vue")} sur votre profil`, tag: "vues",
      texte: `Depuis votre dernière notification, des clientes ont regardé votre travail (${pluriel(total, "vue")} au total). Ajoutez une nouvelle photo pour les convaincre !` };
    if (await notifier(t, n)) envoyes++; else await liberer(cle);
  }
  console.log(`Résumé du matin ${jour} : ${envoyes} notification(s) envoyée(s)`);
}

// Résumé du site (10 h 30, heure du Cameroun) : les vues de profils de la veille, toutes tresseuses
// confondues, pour rappeler chaque jour que des clientes cherchent sur le site. 1 par jour au plus.
async function site() {
  const jour = jourCameroun();
  const finVeille = new Date(Date.parse(jour + "T00:00:00Z") - UNE_HEURE);  // minuit au Cameroun (UTC+1)
  const debutVeille = new Date(finVeille.getTime() - UN_JOUR);
  const { count } = await db.from("evenements").select("id", { count: "exact", head: true })
    .eq("type", "vue").gte("created_at", debutVeille.toISOString()).lt("created_at", finVeille.toISOString());
  const vues = count ?? 0;
  if (vues === 0) return console.log("Résumé du site : aucune vue hier, rien envoyé");
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id");
  let envoyes = 0;
  for (const t of new Set((abos ?? []).map((a) => a.tresseuse_id as string))) {
    const cle = `push-site-${t}-${jour}`;
    if (!(await reserver(cle))) continue;
    const n: Notif = { titre: "🔥 Hier sur Tresseuses du Cameroun", tag: "site",
      texte: `${pluriel(vues, "vue")} de profils de tresseuses. Les clientes cherchent : ajoutez une nouvelle photo pour être choisie !` };
    if (await notifier(t, n)) envoyes++; else await liberer(cle);
  }
  console.log(`Résumé du site ${jour} (${vues} vues hier) : ${envoyes} notification(s) envoyée(s)`);
}

// Annonce unique : partager son profil sur son statut WhatsApp. Le lien ouvre son propre profil,
// où se trouve le bouton « Partager ce profil ». Une seule fois par tresseuse (clé « push-partage-<id> »).
async function partage() {
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id");
  let envoyes = 0;
  for (const t of new Set((abos ?? []).map((a) => a.tresseuse_id as string))) {
    const cle = `push-partage-${t}`;
    if (!(await reserver(cle))) continue;  // déjà reçue
    const n: Notif = { titre: "📣 Plus de clientes avec votre statut WhatsApp", tag: "partage",
      texte: "Partagez votre profil sur votre statut WhatsApp : vos clientes verront vos coiffures et vos prix. Touchez ici, puis « Partager ce profil ».",
      url: "/#t/" + encodeURIComponent(t) };
    if (await notifier(t, n)) envoyes++; else await liberer(cle);
  }
  console.log(`Annonce « partage » : ${envoyes} notification(s) envoyée(s)`);
}

// Vœux de Noël par notification, le 24 et le 25 décembre, matin et soir, pour les tresseuses
// inscrites avec leur numéro (sans adresse e-mail) qui ont activé les alertes. Celles qui ont un
// e-mail reçoivent les vœux par e-mail (fonction e-mails, type « noel ») : pas de double message.
const NOEL: Record<string, { titre: string; texte: string }> = {
  "24-matin": { titre: "🎄 C'est la veille de Noël !",
    texte: "Les clientes cherchent encore une coiffure pour ce soir et demain : partagez votre profil sur votre statut WhatsApp et répondez vite aux messages." },
  "24-soir": { titre: "✨ Joyeux réveillon !",
    texte: "Toute l'équipe Tresseuses du Cameroun vous souhaite un joyeux réveillon de Noël. Reposez vos mains, vous l'avez bien mérité !" },
  "25-matin": { titre: "🎄 Joyeux Noël !",
    texte: "Toute l'équipe Tresseuses du Cameroun vous souhaite de joyeuses fêtes. C'est la saison des coiffures : partagez votre profil sur votre statut WhatsApp !" },
  "25-soir": { titre: "🙏 Préparez le Nouvel An",
    texte: "Le Nouvel An arrive vite : ajoutez vos plus belles coiffures des fêtes (avec l'accord de vos clientes) et vérifiez vos prix." },
};
async function noel(moment: string) {
  const an = new Date().getFullYear();
  const { data: abos } = await db.from("push_abonnements").select("tresseuse_id");
  let envoyes = 0;
  for (const t of new Set((abos ?? []).map((a) => a.tresseuse_id as string))) {
    const { data } = await db.auth.admin.getUserById(t);
    const email = (data?.user?.email ?? "").toLowerCase();
    if (email && !email.endsWith("@tel.tresseuses237.com")) continue;  // a un vrai e-mail : vœux par e-mail
    const cle = `push-noel-${an}-${moment}-${t}`;
    if (!(await reserver(cle))) continue;  // déjà reçue cette année
    const n: Notif = { ...NOEL[moment], tag: "noel-" + moment, url: "/#t/" + encodeURIComponent(t) };
    if (await notifier(t, n)) envoyes++; else await liberer(cle);
  }
  console.log(`Vœux de Noël ${an} (${moment}, notifications) : ${envoyes} envoyée(s)`);
}

// Notification d'essai, demandée par la tresseuse connectée juste après l'activation.
async function essai(req: Request): Promise<Response> {
  const asUser = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
  });
  const { data: { user } } = await asUser.auth.getUser();
  if (!user) return json({ error: "Connectez-vous d'abord." }, 401);
  if (!(await reserver(`push-essai-${user.id}-${Math.floor(Date.now() / 60000)}`))) return json({ envoyes: 0 });
  const envoyes = await notifier(user.id, { titre: "🔔 Notifications activées", tag: "essai",
    texte: "C'est parfait ! Vous serez prévenue quand une cliente regarde votre profil ou veut vous contacter." });
  return json({ envoyes });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body.id ?? "");
    if (body.type === "cle") return json({ cle: (await cles()).publique });
    if (body.type === "essai") return await essai(req);
    if (body.type === "evenement" && /^\d+$/.test(id)) await evenement(id);
    else if (body.type === "bilan" && new Date().getUTCDay() === 0) await bilan();  // seulement le dimanche
    else if (body.type === "partage") await partage();
    else if (body.type === "noel" && id in NOEL && new Date().getUTCMonth() === 11 && new Date().getUTCDate() === Number(id.slice(0, 2))) await noel(id);  // seulement le bon jour
    else if (body.type === "site" && [9, 10].includes(new Date().getUTCHours())) await site();  // vers 10 h 30 au Cameroun
    else if (body.type === "matin" && [6, 7, 8].includes(new Date().getUTCHours())) await matin();  // vers 8 h au Cameroun
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "erreur" }, 500);
  }
});
