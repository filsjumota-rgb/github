// Captures du vrai site (mode démo, profil d'exemple « Josiane Tresses ») pour l'épisode « Le secret d'Aïcha ».
// Usage : serveur local du site sur le port 8771, puis  node assets/captures.js assets/shots
// Le nombre de places restantes affiché en démo n'est pas le vrai : on retire cette seule phrase.
const { chromium } = require("playwright");
const path = require("path");
const OUT = process.argv[2];
const PHOTOS = path.join(__dirname, "../../tresseuses/marketing/guide-inscription/source");
const URL = "http://localhost:8771/?lang=fr";
const CSS = `
  #demo-banner, #notif-modal, .admin-badge, .bonnet-noel, canvas[aria-hidden="true"], #install, #install-aide, .tabs, .toast { display: none !important; }
  body { padding-bottom: 0 !important; }
  .rouge { outline: 7px solid #dc1e28 !important; outline-offset: 4px; border-radius: 12px; }
`;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1080 / 390, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const prep = async () => { await p.addStyleTag({ content: CSS }); await p.waitForTimeout(300); };
  const sansPlaces = () => p.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; if (/Plus que \d+ places/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\s*Plus que \d+ places\s*!?/, ""); }
  });
  const rouge = (s) => p.evaluate((s) => { document.querySelectorAll(".rouge").forEach(e => e.classList.remove("rouge")); s.forEach(q => document.querySelector(q)?.classList.add("rouge")); }, s);
  const shot = async (n, sel) => {
    await sansPlaces();
    await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
    if (sel) await p.evaluate((q) => { const e = document.querySelector(q); scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - 140)); }, sel);
    else await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(OUT, `${n}.png`) });
  };
  // c1 : accueil, « Je suis tresseuse »
  await p.goto(URL); await p.waitForTimeout(1500); await prep();
  await rouge([".duo-tr"]); await shot("c1");
  // c8 : l'encadré « Vous êtes tresseuse pro ? »
  await rouge(["#offre"]); await shot("c8", "#offre");
  // c2 : compte avec le numéro WhatsApp
  await p.goto(URL + "#espace"); await p.waitForTimeout(1200); await prep();
  await p.fill("#a-email", "677 12 34 56"); await p.fill("#a-pass", "tresses2026"); await p.check("#a-cgu");
  await rouge(["#a-email"]); await shot("c2", "#a-email");
  await p.click("#auth-submit"); await p.waitForTimeout(1200); await prep();
  // c3 : profil
  await p.fill("#p-nom", "Josiane Tresses"); await p.selectOption("#p-ville", "Douala"); await p.fill("#p-quartier", "Akwa"); await p.fill("#p-tel", "677 12 34 56");
  await rouge(["#p-nom"]); await shot("c3", "#p-nom");
  // c4 : photos
  await p.setInputFiles("#p-file", [path.join(PHOTOS, "photo-1.jpg"), path.join(PHOTOS, "photo-2.jpg")]); await p.waitForTimeout(1500);
  await rouge(["#p-photos"]); await shot("c4", "#p-photos");
  // c5 : publier
  const l = await p.$$("#p-styles .style-row");
  await l[0].$("input[type=checkbox]").then(c => c.check()); await l[0].$("input[type=number]").then(i => i.fill("10000"));
  await rouge(["#save"]); await shot("c5", "#save");
  // c6 : profil en ligne
  await p.click("#save"); await p.waitForTimeout(1500); await prep();
  await rouge(["#me-status .notice"]); await shot("c6", "#me-status");
  await b.close(); console.log("ok");
})();
