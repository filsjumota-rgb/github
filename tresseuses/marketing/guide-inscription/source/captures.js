// Captures du site (nouveau design) pour le guide d'inscription en 9 étapes + bonus notifications.
// Usage : serveur local du site sur le port 8770, puis  node captures.js <dossier-sortie>   (GUIDE_LANG=en pour la version anglaise)
// Chaque capture fait 1080 px de large ; les éléments à toucher sont entourés de rouge.
const { chromium } = require("playwright");
const path = require("path");
const OUT = process.argv[2];
const ICI = __dirname;
const EN = process.env.GUIDE_LANG === "en";
const URL = `http://localhost:8770/?lang=${EN ? "en" : "fr"}`;

const CSS = `
  #demo-banner, #notif-modal, .admin-badge, .bonnet-noel, canvas[aria-hidden="true"], #install, #install-aide, .tabs, .toast { display: none !important; }
  body { padding-bottom: 0 !important; }
  .rouge { outline: 7px solid #dc1e28 !important; outline-offset: 4px; border-radius: 12px; }
`;

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1080 / 390, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const prep = async () => { await p.addStyleTag({ content: CSS }); await p.waitForTimeout(300); };
  const rouge = (sels) => p.evaluate((s) => { document.querySelectorAll(".rouge").forEach(e => e.classList.remove("rouge")); s.forEach(q => document.querySelector(q)?.classList.add("rouge")); }, sels);
  const shot = async (n) => { await p.evaluate(() => { document.activeElement && document.activeElement.blur(); scrollTo(0, 0);
    // retire le faux compteur de la démo (« Plus que N places » / « Only N places left »)
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x;
    while ((x = w.nextNode())) x.nodeValue = x.nodeValue.replace(/\s*(Plus que \d+ places?\u00a0?!|Only \d+ places? left!)/g, ""); }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `raw-${n}.png`), fullPage: true }); };

  // 1. Accueil : bouton « Je suis tresseuse »
  await p.goto(URL); await p.waitForTimeout(1500); await prep();
  await rouge([".duo-tr"]); await shot(1);

  // 2. Créer mon compte avec le numéro
  await p.goto(URL + "#espace"); await p.waitForTimeout(1200); await prep();
  await p.fill("#a-email", "677 12 34 56"); await p.fill("#a-pass", "tresses2026");
  await p.check("#a-cgu");
  await rouge(["#a-email", ".pass-wrap", "#a-cgu-row", "#auth-submit"]); await shot(2);

  // 3. Inscription avec un e-mail : message de confirmation (texte réel du site)
  await p.fill("#a-email", EN ? "your.email@gmail.com" : "ton.email@gmail.com");
  await p.evaluate((EN) => { const m = document.getElementById("auth-msg"); m.innerHTML = ""; const d = document.createElement("div"); d.className = "notice ok";
    d.textContent = EN ? "Account created. Open the confirmation email we just sent to your.email@gmail.com, then come back here to log in."
      : "Compte créé. Ouvrez l'e-mail de confirmation que nous venons d'envoyer à ton.email@gmail.com, puis revenez ici pour vous connecter."; m.append(d); }, EN);
  await rouge(["#auth-msg .notice"]); await shot(3);

  // 4. Se reconnecter plus tard
  await p.evaluate(() => { document.getElementById("auth-msg").innerHTML = ""; });
  await p.click("#auth-switch"); await p.waitForTimeout(300);
  await p.fill("#a-email", "677 12 34 56"); await p.fill("#a-pass", "tresses2026");
  await rouge(["#auth-switch", "#a-email", ".pass-wrap", "#auth-submit"]);
  await p.evaluate(() => document.getElementById("auth-switch").classList.remove("rouge"));
  await rouge(["#a-email", ".pass-wrap", "#auth-submit"]); await shot(4);

  // Connexion (démo) puis formulaire du profil
  await p.click("#auth-submit"); await p.waitForTimeout(1200); await prep();

  // 5. Nom, ville, quartier, numéro
  await p.fill("#p-nom", EN ? "Laure Braids" : "Laure Tresses"); await p.selectOption("#p-ville", "Douala"); await p.fill("#p-quartier", "Bonamoussadi"); await p.fill("#p-tel", "677 12 34 56");
  await rouge(["#p-nom", "#p-ville", "#p-quartier", "#p-tel"]); await shot(5);

  // 6. Photos
  await p.setInputFiles("#p-file", [path.join(ICI, "photo-1.jpg"), path.join(ICI, "photo-2.jpg")]); await p.waitForTimeout(1500);
  await rouge(["#p-photos", ".file-btn"]); await shot(6);

  // 7. Styles et prix
  const lignes = await p.$$("#p-styles .style-row");
  await lignes[0].$("input[type=checkbox]").then(c => c.check()); await lignes[0].$("input[type=number]").then(i => i.fill("10000"));
  await lignes[2].$("input[type=checkbox]").then(c => c.check());
  await p.evaluate(() => { const r = [...document.querySelectorAll("#p-styles .style-row")]; const box = document.createElement("div"); box.id = "zone-styles";
    r[0].before(box); [r[0], r[1], r[2]].forEach(x => box.append(x)); box.style.display = "grid"; box.style.gap = "8px"; });
  await rouge(["#zone-styles"]); await shot(7);

  // 8. Publier
  await rouge(["#save"]); await shot(8);

  // 9. Profil en ligne
  await p.click("#save"); await p.waitForTimeout(1500); await prep();
  await rouge(["#me-status .notice"]); await shot(9);

  // Bonus : notifications (le panneau n'apparaît que sur le vrai site en https ; on le montre tel qu'il s'affiche)
  await p.evaluate((EN) => { const box = document.getElementById("notif"); box.hidden = false;
    const body = document.getElementById("notif-body"); body.innerHTML = "";
    const pp = document.createElement("p"); pp.textContent = EN ? "Get notified on this phone when a client views your profile, taps “WhatsApp” or calls you." : "Soyez prévenue sur ce téléphone quand une cliente voit votre profil, touche « WhatsApp » ou vous appelle.";
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn primary"; btn.id = "btn-notif-demo";
    const c = document.createElement("span"); c.className = "cloche"; c.textContent = "🔔"; btn.append(c, EN ? "Turn on notifications" : "Activer les notifications");
    body.append(pp, btn); box.scrollIntoView(); }, EN);
  await p.addStyleTag({ content: ".cloche{animation:none!important}" });
  await rouge(["#btn-notif-demo"]);
  const r = await p.evaluate(() => { const e = document.getElementById("notif").getBoundingClientRect(); return { y: e.top + scrollY, h: e.height }; });
  await p.screenshot({ path: path.join(OUT, "raw-bonus.png"), clip: { x: 0, y: r.y - 14, width: 390, height: r.h + 28 }, fullPage: true });
  await b.close();
  console.log("captures ok");
})();
