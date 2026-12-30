// Tresseuses du Cameroun — « La tresseuse du jour » : modèle réutilisable (18 s, 9:16, 120 bpm, 36 temps).
// Tout le contenu vient de fiches/<nom>/fiche.json ; courante.json dit quelle fiche jouer (écrit par faire.sh).
// "exemple": true affiche un bandeau EXEMPLE. Fonction pure du temps : window.seek(t) peint l'image t.
import * as M from './lib/motion.js';
const { W, H, FORMAT, E, prog, lerp, clamp, springU, SPRING, shake, hash01, bump, font, layout, glyph, text, fill, rrect, fitSize, cover } = M;
const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', red: '#c0392b', wa: '#1faa53' };
const D = 'Display', UI = 'UI', S = FORMAT.safe;
const { fiche } = await (await fetch('./courante.json')).json();
const F = await (await fetch(`./fiches/${fiche}/fiche.json`)).json();
const PH = F.photos.slice(0, 4), ST = F.styles.slice(0, 4);
const T0 = 5, T1 = 18, TM = 15.4,   // TM : la caméra recule et montre toutes les photos
  PAS = (TM - T0) / PH.length;   // défilé des photos
const ORDRE = PH.map((_, i) => (i + 1) % PH.length);   // la photo de l'accroche repasse en dernier
const FCFA = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ' FCFA';

const HITS = [
  [0, 'accroche', 'impact'], [1, 'mot', 'thud'], [2, 'quartier', 'impact'],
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

// ---- effets
const expo = (a, b, p) => a * (b / a) ** p;   // zoom à vitesse perçue constante
// confettis en losanges (motif de la natte), lancés depuis (x, y)
function confettis(ctx, x, y, u, u0, n, force, seed) {
  const t = (u - u0) * 0.5; if (t < 0 || t > 2.6) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (hash01(i, seed) - 0.5) * 2.6, v = force * (0.45 + 0.75 * hash01(i, seed + 1)), f = (1 - Math.exp(-2.2 * t)) / 2.2;
    const px = x + Math.cos(a) * v * f + 26 * Math.sin(t * 5 + i), py = y + Math.sin(a) * v * f + 520 * t * t, sz = 14 + 18 * hash01(i, seed + 2);
    ctx.save(); ctx.globalAlpha = clamp((2.6 - t) * 1.5); ctx.translate(px, py); ctx.rotate(t * 5 * (hash01(i, seed + 3) - 0.5) * 2); ctx.scale(1, Math.cos(t * 9 + i * 2)); ctx.fillStyle = [C.gold, C.white, '#2fae6b', C.gold][i % 4];
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.7, 0); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.7, 0); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function onde(ctx, x, y, u, u0, col) {
  const p = prog(u, u0, u0 + 1.4); if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.globalAlpha = (1 - p) ** 1.5; ctx.lineWidth = 60 * (1 - p); ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, 1300 * E.outQuint(p), 0, M.TAU); ctx.stroke(); ctx.restore();
}
// reflet doré qui traverse l'image
function reflet(ctx, u, u0, d, y0, y1) {
  const p = prog(u, u0, u0 + d); if (p <= 0 || p >= 1) return;
  const x = lerp(-500, W + 500, p); ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip(); ctx.globalCompositeOperation = 'screen'; ctx.translate(x, 0); ctx.transform(1, 0, -0.35, 1, 300, 0);
  const g = ctx.createLinearGradient(-170, 0, 170, 0); g.addColorStop(0, 'rgba(255,205,110,0)'); g.addColorStop(0.5, 'rgba(255,225,160,.6)'); g.addColorStop(1, 'rgba(255,205,110,0)'); ctx.fillStyle = g; ctx.fillRect(-170, y0, 340, y1 - y0); ctx.restore();
}
// bord en zigzag : la nouvelle photo arrive derrière une natte dorée
function zigzag(ctx, x, sens) { const h = 160; ctx.beginPath(); ctx.moveTo(sens > 0 ? W + 400 : -400, -h); for (let y = -h, i = 0; y <= H + h; y += h, i++) ctx.lineTo(x + (i % 2 ? 60 : -60), y); ctx.lineTo(sens > 0 ? W + 400 : -400, H + h); ctx.closePath(); }
function mot(ctx, str, y, u, u0, size, col, bg) {
  const p = prog(u, u0, u0 + 0.45); if (p <= 0) return;
  const s = Math.min(size, fitSize(ctx, str, 800, D, 876, size, -0.02)), f = font(s, 800, D), w = layout(ctx, str, f, -0.02 * s).width + 60, h = s * 1.34, z = expo(3.2, 1, E.outQuint(p)) * (1 + 0.05 * bump(u, u0 + 0.6, 0.35));
  ctx.save(); ctx.globalAlpha = clamp(p * 3); ctx.translate(S.x + w / 2, y + h / 2); ctx.scale(z, z); ctx.rotate(-0.025);
  rrect(ctx, -w / 2, -h / 2, w, h, 22); ctx.fillStyle = bg; ctx.fill(); text(ctx, str, -w / 2 + 30, s * 0.35, f, col, 'left', -0.02 * s); ctx.restore();
}

// ---- A : l'accroche (0..5) : très près des tresses, coupes en rythme, puis la caméra recule
function sA(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 0, 14); shake(ctx, u, 1, 10); shake(ctx, u, 2, 26);
  if (u < 2) { const i = Math.floor(u * 2), v = u * 2 - i; ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate((i % 2 ? 1 : -1) * 0.05 * (1 - v)); ctx.scale(1.14, 1.14); ctx.translate(-W / 2, -H / 2); photo(ctx, IMG, i % PH.length, 0, expo(2, 1.6, E.outCubic(v))); ctx.restore(); }
  else { const d = 1 + 0.06 * (1 - prog(u, 2, 3.2)); ctx.save(); M.zoomAbout(ctx, d, W / 2, H / 2); photo(ctx, IMG, 0, 0, expo(1.8, 1.05, E.outQuint(prog(u, 2, 4.6)))); ctx.restore(); }
  voile(ctx, 0, 1150, 0.7, 0); onde(ctx, W / 2, 760, u, 2, C.gold);
  mot(ctx, 'Tu cherches', S.y + 20, u, -0.4, 150, C.ink, C.white);
  mot(ctx, 'une tresseuse', S.y + 236, u, 1, 150, C.ink, C.white);
  mot(ctx, `à ${F.quartier} ?`, S.y + 440, u, 2, 150, C.ink, C.gold);
  confettis(ctx, W / 2, 1000, u, 2, 46, 2300, 11);
  ctx.restore();
}
// ---- B : ses photos (5..15,4), puis le mur de photos (15,4..18)
function sB(ctx, u, IMG) {
  const n = PH.length, i = clamp(Math.floor((u - T0) / PAS), 0, n - 1), u0 = T0 + i * PAS;
  ctx.save(); shake(ctx, u, u0, 9);
  const zDe = (j) => { const t = T0 + j * PAS; return expo(1.55, 1.1, E.outQuint(prog(u, t, t + 1.3))) * lerp(1, 0.95, prog(u, t + 1, t + PAS + 0.6)); };
  if (u < TM) {
    const q = E.inOutCubic(prog(u, u0 - 0.01, u0 + 0.6)), sens = i % 2 ? -1 : 1;
    if (q < 1) photo(ctx, IMG, i ? ORDRE[i - 1] : 0, 0, i ? Math.max(1, zDe(i - 1)) : 1.05);
    const x = sens > 0 ? lerp(W + 160, -160, q) : lerp(-160, W + 160, q);
    if (q < 1) { ctx.save(); ctx.translate(-sens * 70, 0); zigzag(ctx, x, sens); ctx.fillStyle = C.gold; ctx.fill(); ctx.translate(sens * 34, 0); zigzag(ctx, x, sens); ctx.fillStyle = C.green; ctx.fill(); ctx.restore(); }
    ctx.save(); if (q < 1) { zigzag(ctx, x, sens); ctx.clip(); } photo(ctx, IMG, ORDRE[i], 0, Math.max(1, zDe(i))); ctx.restore();
    reflet(ctx, u, u0 + 0.7, 1.3, 0, H);
  } else {
    // la dernière photo rétrécit et rejoint les autres : mur incliné, la caméra recule
    const p = E.inOutCubic(prog(u, TM, TM + 1.2)), z = expo(2.12, 0.98, p) * lerp(1, 0.96, prog(u, TM + 1.2, T1)), g = 26, cw = (W - g) / 2, ch = (H - g) / 2;
    fill(ctx, C.green); braid(ctx, 0, 90, C.gold, C.green, u * 40); braid(ctx, H - 90, 90, C.gold, C.green, -u * 40);
    const ax = lerp(cw / 2 + g / 2, 0, p), ay = lerp(ch / 2 + g / 2, 0, p);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.06 * p); ctx.scale(z, z); ctx.translate(ax, ay);
    const cells = [ORDRE[n - 1], ...ORDRE.slice(0, n - 1)];
    for (let j = 0; j < 4; j++) { const im = cells[j % n], q = PH[im], x = j % 2 ? g / 2 : -cw - g / 2, y = j > 1 ? g / 2 : -ch - g / 2; ctx.save(); rrect(ctx, x, y, cw, ch, 34 * p); ctx.clip(); cover(ctx, IMG['p' + im], x, y, cw, ch, { fx: q.fx ?? 0.5, fy: q.fy ?? 0.5, zoom: q.zoom ?? 1 }); ctx.restore(); }
    ctx.restore(); reflet(ctx, u, TM + 1, 1.5, 0, H);
  }
  voile(ctx, 0, 480, 0.55, 0); voile(ctx, 980, H, 0, 0.85);
  band(ctx, 'La tresseuse du jour', S.x, S.y + 10, 800, 64, C.green, C.white, springU(u, T0 + 0.3, SPRING.bouncy));
  // le nom : lettres qui tombent, puis reflet
  const s = fitSize(ctx, F.nom, 800, D, S.w, 150, -0.02), f = font(s, 800, D), L = layout(ctx, F.nom, f, -0.02 * s);
  L.glyphs.forEach((gl, j) => { const k = springU(u, T0 + 0.7 + j * 0.07, SPRING.bouncy); if (k > 0 && gl.ch !== ' ') glyph(ctx, gl.ch, S.x + gl.cx, 1360 - 420 * (1 - k), f, C.white, 1, 1); });
  const k = E.outQuint(prog(u, T0 + 1.7, T0 + 2.5));
  if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.translate(-80 * (1 - k), 0); pin(ctx, S.x + 24, 1450, 1.1, C.gold); const l = `${F.quartier}, ${F.ville}`; text(ctx, l, S.x + 70, 1455, font(fitSize(ctx, l, 700, UI, S.w - 80, 56), 700, UI), C.gold); ctx.restore(); }
  confettis(ctx, 460, 1300, u, T0 + 0.9, 40, 2000, 23);
  ctx.restore();
}
// ---- C : ses prix (18..28)
function sC(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, T1, 10);
  fill(ctx, C.bg);
  const d = (4 - ST.length) * 130, ph = 640 + d; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, ph); ctx.clip();
  const p = PH[0]; cover(ctx, IMG.p0, 0, 0, W, ph, { fx: p.fx ?? 0.5, fy: Math.min(p.fy ?? 0.4, 0.4), zoom: expo(1.45, 1, E.outQuint(prog(u, T1, T1 + 1.6))) * lerp(1, 1.06, prog(u, T1 + 1, 28)) });
  voile(ctx, 200, ph, 0, 0.85); ctx.restore();
  braid(ctx, ph, 26, C.gold, C.green, u * 14);
  reflet(ctx, u, 18.4, 1.6, 0, ph);
  const s = fitSize(ctx, F.nom, 800, D, W - 2 * S.x, 104, -0.02);
  text(ctx, F.nom, S.x, 520 + d, font(s, 800, D), C.white, 'left', -0.02 * s);
  pin(ctx, S.x + 22, 594 + d, 0.9, C.gold); const l = `${F.quartier}, ${F.ville}`;
  text(ctx, l, S.x + 62, 598 + d, font(fitSize(ctx, l, 700, UI, 860, 46), 700, UI), C.white);
  text(ctx, 'Ses prix', S.x, 790 + d, font(76, 800, D), C.green);
  const rh = 138, x = S.x, w = W - 2 * S.x;
  ST.forEach((st, i) => {
    const k = E.outQuint(prog(u, 19.2 + i * 0.8, 20 + i * 0.8)); if (k <= 0) return;
    const y = 840 + d + i * (rh + 18);
    const kb = clamp(springU(u, 19.2 + i * 0.8, SPRING.bouncy), 0, 1.12); ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate(W / 2, y + rh / 2); ctx.scale(lerp(0.7, 1, kb), kb); ctx.translate(-W / 2, -(y + rh / 2));
    rrect(ctx, x, y, w, rh, 28); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#dfe5df'; ctx.stroke();
    rrect(ctx, x, y, 16, rh, [28, 0, 0, 28]); ctx.fillStyle = C.gold; ctx.fill();
    const cp = E.outCubic(prog(u, 19.3 + i * 0.8, 20.7 + i * 0.8)), pr = FCFA(cp >= 1 ? st.prix : Math.round(st.prix * cp / 100) * 100), pw = layout(ctx, pr, font(56, 800, D), 0).width;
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
  ctx.save(); shake(ctx, u, 28, 18); fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30); braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  // rayons dorés qui tournent derrière la photo
  ctx.save(); ctx.translate(W / 2, S.y + 220); ctx.rotate(u * 0.12); ctx.globalAlpha = 0.16 * clamp((u - 28) * 2);
  for (let i = 0; i < 14; i++) { ctx.rotate(M.TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1700, -150); ctx.lineTo(1700, 150); ctx.closePath(); ctx.fillStyle = C.gold; ctx.fill(); } ctx.restore();
  onde(ctx, W / 2, S.y + 220, u, 28, C.gold);
  // photo ronde
  const r = 190 * clamp(springU(u, 27.7, SPRING.snappy), 0, 1.08), cy = S.y + 220;
  if (r > 1) { ctx.beginPath(); ctx.arc(W / 2, cy, r + 14, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, M.TAU); ctx.clip(); const p = PH[0]; cover(ctx, IMG.p0, W / 2 - r, cy - r, 2 * r, 2 * r, { fx: p.fx ?? 0.5, fy: p.fy ?? 0.4 }); ctx.restore(); }
  confettis(ctx, 200, 1100, u, 28.1, 36, 2400, 41); confettis(ctx, 880, 1100, u, 28.1, 36, 2400, 57);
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
