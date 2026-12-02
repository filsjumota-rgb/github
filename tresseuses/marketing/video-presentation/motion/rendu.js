// Rend le calque d'animations en images PNG transparentes.
// node rendu.js --at 1.5,20   -> quelques images de contrôle
// node rendu.js               -> toutes les images (30 i/s) dans work/motion/calque/
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ICI = __dirname, BASE = path.dirname(ICI);
const FICHIERS = {
  "/": path.join(ICI, "index.html"),
  "/timeline.json": path.join(ICI, "timeline.json"),
  "/fonts/BricolageGrotesque-Bold.ttf": "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf",
  "/fonts/ui.woff2": "/home/user/github/tiktok-minute/fonts/ui.woff2",
  "/logo.png": "/home/user/github/tresseuses/site/icon-512.png",
};
for (const f of ["accueil", "inscription", "styles-prix", "contact"]) FICHIERS[`/site/${f}.png`] = path.join(BASE, "work/site", f + ".png");
const TYPES = { ".html": "text/html", ".json": "application/json", ".ttf": "font/ttf", ".woff2": "font/woff2", ".png": "image/png" };

async function page(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.route("**/*", r => {
    const u = new URL(r.request().url()), f = FICHIERS[u.pathname];
    if (u.hostname !== "film.local" || !f) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
  });
  await p.goto("http://film.local/");
  const total = await p.evaluate(() => window.ready);
  return { p, total };
}
async function image(p, t, fichier) {
  const d = await p.evaluate(t => { window.seek(t); return document.getElementById("c").toDataURL("image/png"); }, t);
  fs.writeFileSync(fichier, Buffer.from(d.split(",")[1], "base64"));
}
(async () => {
  const b = await chromium.launch();
  const at = process.argv.indexOf("--at");
  if (at > 0) {
    const { p } = await page(b); const dir = path.join(BASE, "work/motion/controle"); fs.mkdirSync(dir, { recursive: true });
    for (const t of process.argv[at + 1].split(",").map(Number)) await image(p, t, path.join(dir, `t${t.toFixed(2)}.png`));
  } else {
    const dir = path.join(BASE, "work/motion/calque"); fs.mkdirSync(dir, { recursive: true });
    const N = 6, pages = await Promise.all(Array.from({ length: N }, () => page(b)));
    const n = Math.round(pages[0].total * 30);
    await Promise.all(pages.map(async ({ p }, k) => {
      for (let i = k; i < n; i += N) await image(p, i / 30, path.join(dir, String(i).padStart(5, "0") + ".png"));
    }));
    console.log("images :", n);
  }
  await b.close();
})();
