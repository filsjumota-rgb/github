// Captures du vrai site (mode démo) pour l'épisode 7 « La cloche de Josiane » : la tresseuse active les notifications.
// On crée d'abord le profil d'exemple « Josiane Tresses » à Yaoundé, puis on active la cloche.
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
  // Le serveur local n'est pas en https : on laisse quand même le site proposer les notifications, comme en vrai.
  await p.route("**/app.js*", async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replaceAll("api.pushCle()", "Promise.resolve(\"\")").replace('location.protocol === "https:"', "true").replace('"serviceWorker" in navigator', "true") }); });
  await p.addInitScript(() => { Object.defineProperty(Notification, "permission", { get: () => "default" }); });
  await p.clock.install({ time: new Date("2026-12-22T19:00:00") }); // l'histoire se passe trois jours avant Noël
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
  // Le panneau « Notifications » est caché en démo : on l'affiche avec le vrai code du site.
  await p.evaluate(async () => { document.querySelector("#notif").hidden = false; await renderNotif(false); const b = document.querySelector("#notif-body button"); if (b) b.id = "btn-cloche"; });
  await rouge([".duo-tr"]); await shot("s0");                                   // « Je suis tresseuse »
  await rouge(["#btn-cloche"]); await shot("s1", "#notif", 260);                 // « Activer les notifications »
  await p.evaluate(() => { document.querySelector("#notif-modal").style.setProperty("display", "grid", "important"); ouvrirModal(false); });
  await rouge(["#notif-oui"]); await shot("s2", "#notif", 260);                  // « Oui, me prévenir »
  await p.evaluate(() => { document.querySelector("#notif-modal").style.setProperty("display", "none", "important"); fermerModal(false);
    document.querySelector("#notif-body").replaceChildren(el("div", { class: "notice ok", text: t("Notifications activées sur ce téléphone ✅ Vous êtes prévenue à chaque nouvelle vue (toutes les 3 vues), à chaque clic WhatsApp ou appel, et le dimanche à 17 h pour votre bilan.") })); });
  await rouge([]); await shot("s3", "#notif", 260);                              // activées
  await b.close(); console.log("ok");
})();
