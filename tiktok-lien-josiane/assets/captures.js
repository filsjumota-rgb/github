// Captures du vrai site (mode démo) pour l'épisode 6 « Le lien de Josiane » : la tresseuse partage son profil.
// On crée d'abord le profil d'exemple « Josiane Tresses » à Yaoundé, puis on va sur « Voir mon profil public » et « Partager ce profil ».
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
  await p.clock.install({ time: new Date("2026-12-26T10:00:00") }); // l'histoire se passe après le réveillon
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
  await p.waitForTimeout(500); await prep();
  // l'espace tresseuse : « Voir mon profil public »
  await rouge([".duo-tr"]); await shot("s0");                                                   // « Je suis tresseuse »
  await rouge(["#me-view"]); await shot("s1", "#me-view", 420);
  await p.click("#me-view"); await p.waitForTimeout(1000); await prep();
  await rouge([]); await shot("s2", "#view-detail .back", 20);                                   // son profil public
  await p.evaluate(() => { [...document.querySelectorAll("#view-detail button")].forEach(b => { if (b.textContent.trim() === "Partager ce profil") b.id = "btn-partager"; }); });
  await rouge(["#btn-partager"]); await shot("s3", "#btn-partager", 520);                         // « Partager ce profil »
  await b.close(); console.log("ok");
})();
