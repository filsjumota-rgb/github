// Tresseuses du Cameroun — fonction serveur « inscription » (Supabase Edge Function)
//
// Inscription avec un NUMÉRO DE TÉLÉPHONE au lieu d'une adresse e-mail, sans SMS (gratuit).
// Le compte est créé avec une adresse interne « 6XXXXXXXX@tel.tresseuses237.com », déjà confirmée,
// qui ne reçoit jamais d'e-mail. La tresseuse se connecte ensuite avec son numéro et son mot de passe.
// Mot de passe oublié : pas d'e-mail possible, elle écrit au support WhatsApp et l'administrateur
// lui donne un nouveau mot de passe (fichier 12-mot-de-passe-tel.sql).
//
// À déployer sous le nom « inscription », avec « Verify JWT » DÉSACTIVÉ : la personne n'a pas encore
// de compte. Les contrôles sont faits ici : numéro camerounais valide (9 chiffres, commence par 6),
// mot de passe solide, un seul compte par numéro, et au plus 5 inscriptions par heure et par adresse IP.
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
//
// Corps JSON : { telephone, password }  ->  { ok: true }  ou  { error: "..." }

import { createClient } from "npm:@supabase/supabase-js@2.119.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
export const DOMAINE_TEL = "tel.tresseuses237.com";

// Limite simple contre les abus : la table notifications sert déjà de registre de clés uniques.
async function reserver(cle: string): Promise<boolean> {
  const { error } = await db.from("notifications").insert({ cle });
  return !error;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  let body: { telephone?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Requête invalide" }, 400); }

  const tel = String(body.telephone ?? "").replace(/\D/g, "").replace(/^237(?=\d{9}$)/, "");
  const pass = String(body.password ?? "");
  if (!/^6\d{8}$/.test(tel)) return json({ error: "numero" }, 400);
  if (pass.length < 8 || pass.length > 72 || !/[a-zA-Z]/.test(pass) || !/[0-9]/.test(pass)) return json({ error: "mot_de_passe" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "inconnue";
  const heure = Math.floor(Date.now() / 3600000);
  let place = false;
  for (let i = 1; i <= 5 && !place; i++) place = await reserver(`inscr-tel-${ip}-${heure}-${i}`);
  if (!place) return json({ error: "trop" }, 429);

  const { error } = await db.auth.admin.createUser({
    email: `${tel}@${DOMAINE_TEL}`, password: pass, email_confirm: true,
    user_metadata: { telephone: tel, inscription: "telephone" },
  });
  if (error) {
    if (/already|exists|registered/i.test(error.message)) return json({ error: "existe" }, 409);
    console.error("Création du compte impossible :", error.message);
    return json({ error: "echec" }, 500);
  }
  return json({ ok: true });
});
