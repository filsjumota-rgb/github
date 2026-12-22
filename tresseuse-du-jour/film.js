// Tresseuses du Cameroun — « La tresseuse du jour » : modèle réutilisable (18 s, 9:16, 120 bpm, 36 temps).
// Tout le contenu vient de fiches/<nom>/fiche.json ; courante.json dit quelle fiche jouer (écrit par faire.sh).
// "exemple": true affiche un bandeau EXEMPLE. Fonction pure du temps : window.seek(t) peint l'image t.
import * as M from './lib/motion.js';
const { W, H, FORMAT, E, prog, lerp, clamp, springU, SPRING, shake, font, layout, glyph, text, fill, rrect, fitSize, cover } = M;
const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', red: '#c0392b', wa: '#1faa53' };
const D = 'Display', UI = 'UI', S = FORMAT.safe;
const { fiche } = await (await fetch('./courante.json')).json();
const F = await (await fetch(`./fiches/${fiche}/fiche.json`)).json();
const PH = F.photos.slice(0, 4), ST = F.styles.slice(0, 4);
const T0 = 5, T1 = 18, PAS = (T1 - T0) / PH.length;   // défilé des photos
const ORDRE = PH.map((_, i) => (i + 1) % PH.length);   // la photo de l'accroche repasse en dernier
const FCFA = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ' FCFA';

const HITS = [
  [0, 'accroche', 'impact'], [0.6, 'mot', 'pop', { pitch: 'A5' }], [1.4, 'quartier', 'pop', { pitch: 'E6' }],
  ...PH.map((_, i) => [T0 + i * PAS - 0.2, 'photo', 'whoosh', { len: 0.3, from: 700, to: 2200 }]),
  [T1, 'fiche', 'impact'], ...ST.map((_, i) => [19.4 + i * 0.8, 'prix', 'tick']),
  [27.4, 'natte', 'whoosh', { len: 0.4, from: 2600, to: 700 }], [28, 'fin', 'impact'],
  [29.4, 'adresse', 'type', { len: 0.8, n: 9 }], [31.4, 'cherche', 'bell', { pitch: 'A6' }],
];

function braid(ctx, y, h, col, bg, shift = 0) {
  ctx.fillStyle = bg; ctx.fillRect(0, y, W, h); ctx.fillStyle = col;
  const off = ((shift % h) + h) % h;
  for (let x = -2 * h + off; x < W + 2 * h; x += h) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + h / 2, y + h / 2); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + h / 2, y + h / 2); ctx.lineTo(x + h, y); ctx.lineTo(x + h, y + h); ctx.closePath(); ctx.fill();
  }
}
function photo(ctx, IMG, i, x, z) {
  const p = PH[i];
  cover(ctx, IMG['p' + i], x, 0, W, H, { fx: p.fx ?? 0.5, fy: p.fy ?? 0.5, zoom: (p.zoom ?? 1) * z });
}
function voile(ctx, y0, y1, a0, a1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(8,30,19,${a0})`); g.addColorStop(1, `rgba(8,30,19,${a1})`); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); }
// bandeau : fond coloré + texte, qui saute en place
function band(ctx, str, x, y, max, size, bg, col, k, align = 'left') {
  if (k <= 0) return 0;
  const s = Math.min(size, fitSize(ctx, str, 800, D, max - 60, size, -0.02)), f = font(s, 800, D), w = layout(ctx, str, f, -0.02 * s).width + 60, h = s * 1.4;
  const x0 = align === 'center' ? x - w / 2 : x, cx = align === 'center' ? x : x0;
  ctx.save(); ctx.translate(cx, y + h / 2); ctx.scale(clamp(k, 0, 1.1), clamp(k, 0, 1.1)); ctx.translate(-cx, -(y + h / 2));
  rrect(ctx, x0, y, w, h, 22); ctx.fillStyle = bg; ctx.fill();
  text(ctx, str, x0 + 30, y + h / 2 + s * 0.35, f, col, 'left', -0.02 * s); ctx.restore();
  return h;
}
function pin(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, -26, 24, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -26, 9, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.restore();
}

// ---- A : l'accroche (0..5)
function sA(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 0, 10);
  photo(ctx, IMG, 0, 0, lerp(1.14, 1.04, E.outCubic(prog(u, 0, 5)))); voile(ctx, 0, 1050, 0.82, 0);
  let y = S.y + 30;
  const k = (t) => springU(u, t, SPRING.snappy);
  y += band(ctx, 'Tu cherches', S.x, y, 936, 118, C.white, C.ink, Math.max(k(-1.4), 0.8)) + 14;
  y += band(ctx, 'une tresseuse', S.x, y, 936, 118, C.white, C.ink, k(0.4)) + 14;
  band(ctx, `à ${F.quartier} ?`, S.x, y, 936, 118, C.gold, C.ink, k(1.3));
  ctx.restore();
}
// ---- B : ses photos (5..18)
function sB(ctx, u, IMG) {
  const i = clamp(Math.floor((u - T0) / PAS), 0, PH.length - 1), u0 = T0 + i * PAS;
  const q = E.outQuint(prog(u, u0 - 0.01, u0 + 0.7)), z = lerp(1.02, 1.1, prog(u, u0, u0 + PAS));
  if (q < 1) photo(ctx, IMG, i ? ORDRE[i - 1] : 0, -W * q, i ? 1.1 : 1.04);
  photo(ctx, IMG, ORDRE[i], W * (1 - q), z);
  voile(ctx, 0, 520, 0.6, 0); voile(ctx, 1000, H, 0, 0.8);
  // repères de progression
  const n = PH.length, g = 14, w = (W - 2 * S.x - (n - 1) * g) / n;
  for (let j = 0; j < n; j++) { const x = S.x + j * (w + g); rrect(ctx, x, S.y, w, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); const p = prog(u, T0 + j * PAS, T0 + (j + 1) * PAS); if (p > 0) { rrect(ctx, x, S.y, Math.max(10, w * p), 10, 5); ctx.fillStyle = C.gold; ctx.fill(); } }
  band(ctx, 'La tresseuse du jour', S.x, S.y + 46, 800, 58, C.green, C.white, springU(u, T0 + 0.2, SPRING.snappy));
  const k = E.outQuint(prog(u, T0 + 0.6, T0 + 1.4));
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k; ctx.translate(0, 60 * (1 - k));
    const s = fitSize(ctx, F.nom, 800, D, S.w, 124, -0.02);
    text(ctx, F.nom, S.x, 1370, font(s, 800, D), C.white, 'left', -0.02 * s);
    pin(ctx, S.x + 24, 1452, 1, C.gold);
    const l = `${F.quartier}, ${F.ville}`; text(ctx, l, S.x + 68, 1456, font(fitSize(ctx, l, 700, UI, S.w - 80, 52), 700, UI), C.white); ctx.restore();
  }
}
// ---- C : ses prix (18..28)
function sC(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, T1, 10);
  fill(ctx, C.bg);
  const d = (4 - ST.length) * 130, ph = 640 + d; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, ph); ctx.clip();
  const p = PH[0]; cover(ctx, IMG.p0, 0, 0, W, ph, { fx: p.fx ?? 0.5, fy: Math.min(p.fy ?? 0.4, 0.4), zoom: lerp(1.0, 1.06, prog(u, T1, 28)) });
  voile(ctx, 200, ph, 0, 0.85); ctx.restore();
  braid(ctx, ph, 26, C.gold, C.green, u * 14);
  const s = fitSize(ctx, F.nom, 800, D, W - 2 * S.x, 104, -0.02);
  text(ctx, F.nom, S.x, 520 + d, font(s, 800, D), C.white, 'left', -0.02 * s);
  pin(ctx, S.x + 22, 594 + d, 0.9, C.gold); const l = `${F.quartier}, ${F.ville}`;
  text(ctx, l, S.x + 62, 598 + d, font(fitSize(ctx, l, 700, UI, 860, 46), 700, UI), C.white);
  text(ctx, 'Ses prix', S.x, 790 + d, font(76, 800, D), C.green);
  const rh = 138, x = S.x, w = W - 2 * S.x;
  ST.forEach((st, i) => {
    const k = E.outQuint(prog(u, 19.2 + i * 0.8, 20 + i * 0.8)); if (k <= 0) return;
    const y = 840 + d + i * (rh + 18);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(90 * (1 - k), 0);
    rrect(ctx, x, y, w, rh, 28); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#dfe5df'; ctx.stroke();
    rrect(ctx, x, y, 16, rh, [28, 0, 0, 28]); ctx.fillStyle = C.gold; ctx.fill();
    const pr = FCFA(st.prix), pw = layout(ctx, pr, font(56, 800, D), 0).width;
    text(ctx, pr, x + w - 34, y + rh / 2 + 19, font(56, 800, D), C.green, 'right');
    text(ctx, st.nom, x + 48, y + rh / 2 + 17, font(fitSize(ctx, st.nom, 700, UI, w - pw - 120, 48), 700, UI), C.ink);
    ctx.restore();
  });
  const y = 840 + d + ST.length * (rh + 18) + 34, k = prog(u, 19.6 + ST.length * 0.8, 20.6 + ST.length * 0.8);
  ctx.save(); ctx.globalAlpha = k;
  text(ctx, 'Prix indicatifs, mèches non comprises sauf mention.', S.x, y, font(35, 500, UI), C.grey);
  ctx.restore();
  if (F.domicile) band(ctx, 'Se déplace à domicile', S.x, y + 34, 800, 52, C.green, C.white, springU(u, 20.4 + ST.length * 0.8, SPRING.snappy));
  ctx.restore();
  // natte qui balaie vers la fin
  const q = E.inCubic(prog(u, 27.4, 28)); if (q > 0) { ctx.fillStyle = C.green; ctx.fillRect(0, H * (1 - q), W, H); if (q < 1) braid(ctx, H * (1 - q) - 60, 60, C.gold, C.green, u * 30); }
}
// ---- D : comment la contacter (28..36)
function sD(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 28, 12); fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30); braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  // photo ronde
  const r = 190 * clamp(springU(u, 27.7, SPRING.snappy), 0, 1.08), cy = S.y + 220;
  if (r > 1) { ctx.beginPath(); ctx.arc(W / 2, cy, r + 14, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, M.TAU); ctx.clip(); const p = PH[0]; cover(ctx, IMG.p0, W / 2 - r, cy - r, 2 * r, 2 * r, { fx: p.fx ?? 0.5, fy: p.fy ?? 0.4 }); ctx.restore(); }
  const a = 'Écris-lui sur WhatsApp', s = fitSize(ctx, a, 800, D, 900, 100, -0.02), pa = E.outQuint(prog(u, 28, 28.7));
  ctx.save(); ctx.globalAlpha = pa; text(ctx, a, W / 2, cy + 370 + 60 * (1 - pa), font(s, 800, D), C.white, 'center', -0.02 * s);
  text(ctx, 'depuis son profil, sur :', W / 2, cy + 450 + 60 * (1 - pa), font(50, 600, UI), C.cream, 'center'); ctx.restore();
  const url = 'tresseuses237.com', us = fitSize(ctx, url, 800, D, 850, 130, -0.02), f = font(us, 800, D), L = layout(ctx, url, f, -0.02 * us), ux = (W - L.width) / 2, uy = cy + 610;
  rrect(ctx, ux - 32, uy - us * 0.92, L.width + 64, us * 1.28, 28); ctx.fillStyle = C.gold; ctx.fill();
  L.glyphs.forEach((g, j) => { const p = E.outBack(prog(u, 29.4 + j * 0.09, 29.75 + j * 0.09), 2); if (p > 0) glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p); });
  // la recherche du site : « Quartier ou nom »
  const k = springU(u, 31.4, SPRING.bouncy);
  if (k > 0) {
    const w = 860, h = 130, x = (W - w) / 2, y = uy + 110;
    ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(clamp(k, 0, 1.08), clamp(k, 0, 1.08)); ctx.translate(-W / 2, -(y + h / 2));
    rrect(ctx, x, y, w, h, 65); ctx.fillStyle = C.white; ctx.fill();
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.strokeStyle = C.green; ctx.beginPath(); ctx.arc(x + 72, y + 58, 24, 0, M.TAU); ctx.moveTo(x + 90, y + 76); ctx.lineTo(x + 108, y + 94); ctx.stroke();
    const n = Math.floor(clamp((u - 32) / 1.6) * F.nom.length), str = F.nom.slice(0, n), ns = fitSize(ctx, F.nom, 700, UI, w - 210, 58);
    if (n) text(ctx, str, x + 142, y + h / 2 + ns * 0.35, font(ns, 700, UI), C.ink); else text(ctx, 'Quartier ou nom', x + 142, y + h / 2 + 18, font(50, 500, UI), '#9aa69f');
    ctx.restore();
    text(ctx, 'Gratuit pour les clientes', W / 2, y + h + 90, font(50, 700, UI), C.cream, 'center');
  }
  ctx.restore();
}
M.film({
  fonts: [font(100, 800, D), font(40, 700, UI), font(40, 600, UI), font(40, 500, UI)],
  images: Object.fromEntries(PH.map((p, i) => ['p' + i, `fiches/${fiche}/${p.fichier}`])),
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < T0) sA(ctx, u, IMG); else if (u < T1) sB(ctx, u, IMG); else if (u < 28) sC(ctx, u, IMG); else sD(ctx, u, IMG);
    if (F.exemple) { ctx.save(); ctx.translate(W - 118, 178); ctx.rotate(Math.PI / 4); ctx.fillStyle = C.red; ctx.fillRect(-300, -38, 600, 76); text(ctx, 'EXEMPLE', 0, 17, font(48, 800, D), C.white, 'center', 3); ctx.restore(); }
  },
});
