// Captures du vrai site (mode démo) pour l'épisode 4 « La coiffure de Noël » : le parcours d'une CLIENTE.
// On crée d'abord le profil d'exemple « Josiane Tresses » à Yaoundé, on se déconnecte, puis on cherche comme une cliente.
// Usage : serveur local du site sur le port 8772, puis  node assets/captures.js assets/shots
// Le nombre de places restantes affiché en démo n'est pas le vrai : on retire cette seule phrase.
const { chromium } = require("playwright");
const path = require("path");
const OUT = process.argv[2];
const PHOTOS = __dirname; // photos de Raphaël, recadrées pour enlever la croix de la capture
const URL = "http://localhost:8772/?lang=fr";
const CSS = `
  #demo-banner, #notif-modal, .admin-badge, .bonnet-noel, canvas[aria-hidden="true"], #install, #install-aide, .tabs, .toast, #offre { display: none !important; }
  body { padding-bottom: 0 !important; }
  .rouge { outline: 7px solid #dc1e28 !important; outline-offset: 4px; border-radius: 12px; }
`;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1080 / 390, serviceWorkers: "block", locale: "fr-FR" });
  const p = await ctx.newPage();
  const prep = async () => { await p.addStyleTag({ content: CSS }); await p.waitForTimeout(300); };
  const sansPlaces = () => p.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; n.nodeValue = n.nodeValue.replace(/\s*Plus que \d+ places?\u00a0?\s*!?/g, ""); }
  });
  const rouge = (s) => p.evaluate((s) => { document.querySelectorAll(".rouge").forEach(e => e.classList.remove("rouge")); s.forEach(q => document.querySelector(q)?.classList.add("rouge")); }, s);
  const shot = async (n, sel, marge = 140) => {
    await sansPlaces();
    await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
    if (sel) await p.evaluate(([q, m]) => { const e = document.querySelector(q); scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - m)); }, [sel, marge]);
    else await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(OUT, `${n}.png`) });
  };
  // 1) Profil d'exemple de Josiane à Yaoundé (côté tresseuse, pas filmé)
  await p.goto(URL + "#espace"); await p.waitForTimeout(1500); await prep();
  await p.fill("#a-email", "677 12 34 56"); await p.fill("#a-pass", "tresses2026"); await p.check("#a-cgu");
  await p.click("#auth-submit"); await p.waitForTimeout(1200); await prep();
  await p.fill("#p-nom", "Josiane Tresses"); await p.selectOption("#p-ville", "Yaoundé"); await p.fill("#p-quartier", "Biyem-Assi"); await p.fill("#p-tel", "677 12 34 56");
  await p.fill("#p-dispo", "Tous les jours, même pendant les fêtes");
  await p.fill("#p-desc", "Knotless, tresses collées et fulani. Propre, pas serré.");
  await p.setInputFiles("#p-file", [path.join(PHOTOS, "photo-1.jpg"), path.join(PHOTOS, "photo-2.jpg")]); await p.waitForTimeout(1500);
  const prix = { "Knotless braids": "15000", "Tresses collées (nattes)": "3000", "Fulani braids": "12000" };
  for (const row of await p.$$("#p-styles .style-row")) {
    const txt = (await row.innerText()).trim();
    const k = Object.keys(prix).find(s => txt.startsWith(s));
    if (k) { await (await row.$("input[type=checkbox]")).check(); await (await row.$("input[type=number]")).fill(prix[k]); }
  }
  await p.click("#save"); await p.waitForTimeout(1500);
  await p.click("#logout"); await p.waitForTimeout(800);
  // 2) Côté cliente (sans recharger la page : le mode démo garde le profil en mémoire)
  await p.evaluate(() => { location.hash = ""; scrollTo(0, 0); }); await p.waitForTimeout(1200); await prep();
  await rouge([".duo-cl"]); await shot("k1");                       // accueil : « Je cherche une tresseuse »
  await p.selectOption("#f-ville", "Yaoundé"); await p.waitForTimeout(600);
  await rouge(["#f-ville"]); await shot("k2", "#f-ville", 120);      // filtre Ville = Yaoundé
  const carte = p.locator("#list a.card", { hasText: "Josiane Tresses" }).first();
  await rouge([]); await carte.evaluate(e => e.classList.add("rouge")); await shot("k3", "#list", 90); // la liste
  await rouge([]); await carte.click(); await p.waitForTimeout(1000); await prep();
  await shot("k4", "#view-detail .back", 20);                                                // fiche : photos
  await shot("k5", "#view-detail .prices", 260);                     // styles et prix
  await rouge(["#view-detail .btn.wa"]); await shot("k6", "#view-detail .btn.wa", 300); // Écrire sur WhatsApp
  await b.close(); console.log("ok");
})();
