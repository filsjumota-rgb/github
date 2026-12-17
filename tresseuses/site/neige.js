// Tresseuses du Cameroun — décor de fin d'année.
// 1. Un bonnet de Père Noël posé sur le logo, en haut de la page.
// 2. De vrais flocons de neige (cristaux à 6 branches) qui tombent doucement.
// - Actif seulement du 1er décembre au 6 janvier, puis s'arrête tout seul.
// - Ne bloque jamais les clics (pointer-events: none) et reste sous les fenêtres.
// - Peu de flocons, dessinés une seule fois puis réutilisés, en pause quand la
//   page est cachée : économe en batterie sur les petits téléphones.
// - Respecte le réglage « réduire les animations » (le bonnet reste, la neige non).
(function () {
  const d = new Date();
  const m = d.getMonth(); // 0 = janvier, 11 = décembre
  const enSaison = m === 11 || (m === 0 && d.getDate() <= 6);
  if (!enSaison) return;

  // ---------- 1. Bonnet de Père Noël sur le logo ----------
  const BONNET =
    '<svg viewBox="0 0 64 56" aria-hidden="true">' +
    '<path d="M8 40 C14 20 28 6 44 8 C52 9 57 16 58 26 C55 21 50 19 46 22 C44 30 46 36 48 40 Z" fill="#d62828"/>' +
    '<path d="M44 8 C52 9 57 16 58 26 C55 21 50 19 46 22 C45 16 44 12 44 8 Z" fill="#a4161a"/>' +
    '<rect x="3" y="37" width="50" height="12" rx="6" fill="#fbfbf8"/>' +
    '<circle class="pompon" cx="58" cy="28" r="6" fill="#fbfbf8"/>' +
    "</svg>";
  function poserBonnet() {
    const brand = document.querySelector(".brand");
    const logo = brand && brand.querySelector(".logo");
    if (!logo || brand.querySelector(".bonnet-noel")) return;
    const style = document.createElement("style");
    style.textContent =
      ".brand{position:relative}" +
      ".bonnet-noel{position:absolute;left:0;top:0;pointer-events:none;" +
      "transform-origin:30% 80%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}" +
      ".bonnet-noel svg{display:block;width:100%;height:auto;transform-origin:30% 85%;" +
      "animation:bonnet-danse 2.6s ease-in-out infinite}" +
      // Le pompon clignote comme une petite guirlande (blanc -> or -> blanc)
      ".bonnet-noel .pompon{transform-box:fill-box;transform-origin:center;animation:pompon-brille 1.3s ease-in-out infinite}" +
      "@keyframes bonnet-danse{0%,100%{transform:rotate(0)}15%{transform:rotate(-9deg)}30%{transform:rotate(7deg)}" +
      "45%{transform:rotate(-4deg)}60%{transform:rotate(2deg)}70%{transform:rotate(0)}}" +
      "@keyframes pompon-brille{0%,100%{fill:#fbfbf8;transform:scale(1)}50%{fill:#ffd447;transform:scale(1.25)}}" +
      "@media (prefers-reduced-motion:reduce){.bonnet-noel svg,.bonnet-noel .pompon{animation:none}}";
    document.head.appendChild(style);
    const b = document.createElement("span");
    b.className = "bonnet-noel";
    b.innerHTML = BONNET;
    brand.appendChild(b);
    function placer() {
      // Le bonnet suit la taille réelle du logo (qui change selon l'écran).
      const L = logo.offsetWidth || 52;
      b.style.width = Math.round(L * 0.86) + "px";
      b.style.left = Math.round(logo.offsetLeft - L * 0.12) + "px";
      b.style.top = Math.round(logo.offsetTop - L * 0.4) + "px";
      b.style.transform = "rotate(-14deg)";
    }
    placer();
    window.addEventListener("resize", placer);
    if (!logo.complete) logo.addEventListener("load", placer);
  }

  // ---------- 2. Flocons de neige ----------
  function neige() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5";
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqSombre = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    let w = 0, h = 0, dpr = 1, flocons = [];
    let sprites = { sombre: null, clair: null };

    // Dessine un cristal à 6 branches (avec petites ramifications) une seule fois.
    function cristal(couleur, contour) {
      const S = 64, c = document.createElement("canvas");
      c.width = c.height = S;
      const g = c.getContext("2d");
      g.translate(S / 2, S / 2);
      g.lineCap = "round";
      function branches(largeur, teinte) {
        g.strokeStyle = teinte;
        g.lineWidth = largeur;
        for (let i = 0; i < 6; i++) {
          g.save();
          g.rotate((i * Math.PI) / 3);
          g.beginPath();
          g.moveTo(0, 0); g.lineTo(0, -26);
          g.moveTo(0, -11); g.lineTo(-7, -18); g.moveTo(0, -11); g.lineTo(7, -18);
          g.moveTo(0, -19); g.lineTo(-5, -24); g.moveTo(0, -19); g.lineTo(5, -24);
          g.stroke();
          g.restore();
        }
      }
      if (contour) branches(6.5, contour); // léger contour pour rester visible sur fond clair
      branches(3.2, couleur);
      g.fillStyle = couleur;
      g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fill();
      return c;
    }
    function sprite() {
      const sombre = mqSombre && mqSombre.matches;
      const cle = sombre ? "sombre" : "clair";
      if (!sprites[cle]) {
        sprites[cle] = sombre
          ? cristal("rgba(255,255,255,.95)", null)
          : cristal("#ffffff", "rgba(120,150,175,.55)");
      }
      return sprites[cle];
    }

    function nombre() {
      // Peu de flocons : entre 14 et 34 selon la taille de l'écran.
      return Math.max(14, Math.min(34, Math.round((w * h) / 16000)));
    }
    function nouveau(auHasard) {
      const t = 9 + Math.random() * 13; // taille affichée : 9 à 22 px
      return {
        x: Math.random() * w,
        y: auHasard ? Math.random() * h : -t - Math.random() * 60,
        t,
        vy: 0.25 + (t / 22) * 0.45 + Math.random() * 0.15, // chute lente
        vent: 0.3 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.012,
        a: 0.6 + Math.random() * 0.35,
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
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const sp = sprite();
      for (const f of flocons) {
        f.phase += 0.008 * dt;
        f.y += f.vy * dt;
        f.x += Math.sin(f.phase) * f.vent * 0.45 * dt;
        f.rot += f.vrot * dt;
        if (f.y > h + f.t) Object.assign(f, nouveau(false));
        if (f.x < -f.t) f.x = w + f.t;
        else if (f.x > w + f.t) f.x = -f.t;
        const c = Math.cos(f.rot) * dpr, s = Math.sin(f.rot) * dpr;
        ctx.setTransform(c, s, -s, c, f.x * dpr, f.y * dpr);
        ctx.globalAlpha = f.a;
        ctx.drawImage(sp, -f.t / 2, -f.t / 2, f.t, f.t);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(image);
    }

    document.addEventListener("visibilitychange", () => {
      actif = !document.hidden;
      if (actif) { dernier = 0; requestAnimationFrame(image); }
    });
    window.addEventListener("resize", taille);
    document.body.appendChild(canvas);
    taille();
    requestAnimationFrame(image);
  }

  function demarrer() { poserBonnet(); neige(); }
  if (document.body) demarrer();
  else document.addEventListener("DOMContentLoaded", demarrer);
})();
