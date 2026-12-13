// Tresseuses du Cameroun — neige de fin d'année.
// Quelques flocons légers tombent en continu sur la page.
// - S'affiche seulement du 1er décembre au 6 janvier, puis s'arrête tout seul.
// - Ne bloque jamais les clics (pointer-events: none) et reste sous les fenêtres.
// - Peu de flocons, en pause quand la page est cachée : économe en batterie.
// - Respecte le réglage « réduire les animations » du téléphone.
(function () {
  const d = new Date();
  const m = d.getMonth(); // 0 = janvier, 11 = décembre
  const enSaison = m === 11 || (m === 0 && d.getDate() <= 6);
  if (!enSaison) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5";
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const mqSombre = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  let w = 0, h = 0, dpr = 1, flocons = [];

  function nombre() {
    // ~1 flocon pour 9 000 px², entre 25 et 70 : discret sur téléphone.
    return Math.max(25, Math.min(70, Math.round((w * h) / 9000)));
  }

  function nouveau(auHasard) {
    const r = 1 + Math.random() * 2.6;
    return {
      x: Math.random() * w,
      y: auHasard ? Math.random() * h : -10 - Math.random() * 40,
      r,
      vy: 0.35 + r * 0.22 + Math.random() * 0.3, // les gros tombent un peu plus vite
      vent: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      a: 0.55 + Math.random() * 0.4,
    };
  }

  function taille() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = nombre();
    while (flocons.length < n) flocons.push(nouveau(true));
    flocons.length = n;
  }

  let dernier = 0, actif = true;
  function image(t) {
    if (!actif) return;
    const dt = dernier ? Math.min((t - dernier) / 16.7, 3) : 1;
    dernier = t;
    ctx.clearRect(0, 0, w, h);
    const sombre = mqSombre && mqSombre.matches;
    // Mode sombre : flocons blancs. Mode clair : bleu glacé, sinon invisibles sur fond clair.
    ctx.fillStyle = sombre ? "#ffffff" : "#9fb8cc";
    for (const f of flocons) {
      f.phase += 0.01 * dt;
      f.y += f.vy * dt;
      f.x += Math.sin(f.phase) * f.vent * 0.5 * dt;
      if (f.y > h + 6) Object.assign(f, nouveau(false));
      if (f.x < -6) f.x = w + 6;
      else if (f.x > w + 6) f.x = -6;
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(image);
  }

  document.addEventListener("visibilitychange", () => {
    actif = !document.hidden;
    if (actif) { dernier = 0; requestAnimationFrame(image); }
  });
  window.addEventListener("resize", taille);

  function demarrer() {
    document.body.appendChild(canvas);
    taille();
    requestAnimationFrame(image);
  }
  if (document.body) demarrer();
  else document.addEventListener("DOMContentLoaded", demarrer);
})();
