// Tresseuses du Cameroun — TikTok « La cloche de Josiane » (épisode 7 du dessin animé).
// Trois jours avant Noël, Josiane rate une cliente : son téléphone est au fond du sac. Brenda lui montre la cloche
// (vrais écrans du site en mode démo) ; le lendemain, « Ding ! », elle répond tout de suite et son carnet se remplit.
// Fonction pure du temps : window.seek(t) peint l'image t. 120 bpm, 0,5 s par temps (u), 120 temps = 60 s. Plan : docs/shotlist.md.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';
import { drawClarisse } from './persos.js';
import { drawJosiane } from './josiane.js';
import { drawFull, POSE } from './body.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3', red: '#c0392b', wood: '#c98d5a', woodD: '#a8703f', rose: '#e2558f', orange: '#e07a2b', violet: '#6b2d8f' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

const HITS = [
  [0, 'ouverture', 'impact'],
  [6, 'bzz', 'blip', { pitch: 'E6' }], [8, 'bzz', 'blip', { pitch: 'E6' }], [10, 'bzz', 'blip', { pitch: 'E6' }],
  [13.4, 'zoom', 'whoosh', { len: 0.4, from: 500, to: 2400 }],
  [14, 'le soir', 'thud'], [16, 'chat', 'whoosh', { len: 0.3, from: 700, to: 2000 }],
  [17.4, 'message 1', 'pop', { pitch: 'E6' }], [20.4, 'message 2', 'pop', { pitch: 'A5' }],
  [25, 'raté', 'thud'],
  [29.4, 'glisse', 'whoosh', { len: 0.4, from: 2600, to: 600 }],
  [30.4, 'brenda entre', 'whoosh', { len: 0.4, from: 600, to: 1800 }],
  [32, 'cloche ?', 'pop', { pitch: 'A5' }], [35.4, 'ma cloche ?', 'pop', { pitch: 'C#7' }],
  [39.4, 'zoom', 'whoosh', { len: 0.4, from: 500, to: 2600 }],
  [40, 'site', 'impact'], [42.8, 'touche', 'tick'],
  [45.8, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [48.8, 'touche', 'tick'],
  [50.8, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [54, 'touche', 'tick'],
  [55.8, 'activées', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [56.4, 'activées', 'bell', { pitch: 'A6' }],
  [61, 'iphone', 'impact'], [61.8, 'étape', 'pop', { pitch: 'E6' }], [63.3, 'étape', 'pop', { pitch: 'A6' }], [64.8, 'étape', 'pop', { pitch: 'C#7' }],
  [69.4, 'glisse', 'whoosh', { len: 0.4, from: 2600, to: 600 }],
  [70, 'le lendemain', 'thud'],
  [74, 'ding', 'bell', { pitch: 'E6' }], [74.3, 'ding', 'bell', { pitch: 'A6' }],
  [80, 'chat', 'whoosh', { len: 0.3, from: 700, to: 2000 }],
  [81, 'cliente', 'pop', { pitch: 'E6' }], [83.4, 'josiane', 'pop', { pitch: 'A6' }], [86, 'cliente', 'pop', { pitch: 'C#7' }],
  [89.4, 'natte', 'whoosh', { len: 0.4, from: 2600, to: 700 }],
  [90, 'carnet', 'impact'],
  [92, 'réservé', 'tick'], [93, 'réservé', 'tick'], [94, 'réservé', 'tick'], [95, 'réservé', 'tick'], [96, 'réservé', 'tick'], [97, 'réservé', 'tick'],
  [98.6, 'complet', 'impact'], [101, 'joie', 'bell', { pitch: 'A6' }],
  [109.4, 'zoom', 'whoosh', { len: 0.4, from: 600, to: 2200 }],
  [110, 'fin', 'impact'], [110.9, 'cloche', 'bell', { pitch: 'E6' }],
  [111.4, 'adresse', 'type', { len: 0.8, n: 9 }],
  [113.4, 'gratuit', 'bell', { pitch: 'A6' }],
];
// ---------------------------------------------------------------- outils
function braid(ctx, y, h, col, bg, shift = 0) {
  ctx.fillStyle = bg; ctx.fillRect(0, y, W, h);
  ctx.fillStyle = col;
  const s = h, off = ((shift % s) + s) % s;
  for (let x = -2 * s + off; x < W + 2 * s; x += s) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s / 2, y + h / 2); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + s / 2, y + h / 2); ctx.lineTo(x + s, y); ctx.lineTo(x + s, y + h); ctx.closePath(); ctx.fill();
  }
}
function dropWord(ctx, str, x, base, size, color, u, u0, { stag = 0.03, cfg = SPRING.snappy, from = -140, align = 'left' } = {}) {
  const f = font(size, 800, DISPLAY), L = layout(ctx, str, f, -0.03 * size);
  const x0 = align === 'center' ? x - L.width / 2 : x;
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * stag, cfg);
    if (k <= 0 || g.ch === ' ') return;
    glyph(ctx, g.ch, x0 + g.cx, base + (1 - k) * from, f, color, 1, lerp(1.2, 1, clamp(k)));
  });
}
// Sous-titre façon narration : bandeau arrondi, mot par mot.
function caption(ctx, lines, y, u, u0, { bg = C.ink, col = C.white, hi = C.gold, size = 64 } = {}) {
  const k = springU(u, u0, SPRING.snappy);
  if (k <= 0) return;
  const f = font(size, 800, DISPLAY);
  const ws = lines.map((l) => layout(ctx, l.replace(/\*/g, ''), f, -0.02 * size).width);
  const bw = Math.max(...ws) + 70, bh = lines.length * size * 1.18 + 44;
  ctx.save(); ctx.translate(W / 2, y + bh / 2); ctx.scale(lerp(0.85, 1, clamp(k)), lerp(0.85, 1, clamp(k))); ctx.globalAlpha = clamp(k * 1.5);
  rrect(ctx, -bw / 2, -bh / 2, bw, bh, 28); ctx.fillStyle = bg; ctx.fill();
  lines.forEach((l, i) => {
    // *mot* = mot en or
    const parts = l.split('*'); let x = -ws[i] / 2; const by = -bh / 2 + 22 + size * 0.95 + i * size * 1.18;
    parts.forEach((p, j) => { if (!p) return; text(ctx, p, x, by, f, j % 2 ? hi : col, 'left', -0.02 * size); x += layout(ctx, p, f, -0.02 * size).width; });
  });
  ctx.restore();
}
function card(ctx, x, y, w, h, r = 34, col = C.white) { rrect(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
function finger(ctx, x, y, s = 1) {
  ctx.save(); ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(x, y, 46 * s, 0, M.TAU); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = C.white; ctx.stroke(); ctx.restore();
}
// Clignement naturel : fermé brièvement à des instants pseudo-aléatoires (pur, fonction de u).
function blinkAt(u, seed) {
  let b = 0;
  for (let i = 0; i < 30; i++) { const c = i * 3.1 + hash01(i, seed) * 2.2; b = Math.max(b, bump(u, c, 0.18)); }
  return b;
}
const talkAt = (u, a, b) => (u > a && u < b ? 0.5 + 0.5 * Math.sin(u * 9.5) : 0);
function person(ctx, fn, x, y, s, P) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); fn(ctx, P); ctx.restore(); }
// Téléphone : cadre noir arrondi ; draw(ctx, sx, sy, sw, sh) peint l'écran (déjà découpé).
function phoneFrame(ctx, x, y, w, h, draw) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
  rrect(ctx, x, y, w, h, 70); ctx.fillStyle = '#111'; ctx.fill(); ctx.restore();
  const p = 22;
  ctx.save(); rrect(ctx, x + p, y + p, w - 2 * p, h - 2 * p, 52); ctx.clip();
  ctx.fillStyle = C.bg; ctx.fillRect(x + p, y + p, w - 2 * p, h - 2 * p);
  draw(ctx, x + p, y + p, w - 2 * p, h - 2 * p);
  ctx.restore();
  rrect(ctx, x + w / 2 - 70, y + p + 14, 140, 34, 17); ctx.fillStyle = '#111'; ctx.fill();
}
function siteHeader(ctx, IMG, x, y, w) {
  const h = 150;
  ctx.fillStyle = C.green; ctx.fillRect(x, y, w, h);
  if (IMG.logo) ctx.drawImage(IMG.logo, x + 30, y + 58, 70, 70);
  text(ctx, 'Tresseuses du', x + 118, y + 92, font(40, 800, DISPLAY), C.white);
  text(ctx, 'Cameroun', x + 118, y + 134, font(40, 800, DISPLAY), C.white);
  braid(ctx, y + h, 18, C.gold, C.green, 0);
  return h + 18;
}
function notif(ctx, IMG, x, y, w, titre, corps) {
  const h = 220, r = 40;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  card(ctx, x, y, w, h, r, 'rgba(255,255,255,0.97)'); ctx.restore();
  const ix = x + 30, iy = y + 32, is = 72;
  rrect(ctx, ix, iy, is, is, 20); ctx.fillStyle = C.green; ctx.fill();
  if (IMG.logo) ctx.drawImage(IMG.logo, ix + 8, iy + 8, is - 16, is - 16);
  text(ctx, 'TRESSEUSES DU CAMEROUN', ix + is + 22, iy + 28, font(24, 600, UI), C.grey, 'left', 1);
  text(ctx, 'maintenant', x + w - 30, iy + 28, font(24, 500, UI), C.grey, 'right');
  text(ctx, titre, ix + is + 22, iy + 84, font(fitSize(ctx, titre, 800, DISPLAY, w - is - 90, 48), 800, DISPLAY), C.ink);
  text(ctx, corps, ix + is + 22, iy + 138, font(fitSize(ctx, corps, 500, UI, w - is - 90, 34), 500, UI), C.grey);
}
function bubble(ctx, lines, x, y, w, me, k, sz = 44) {
  if (k <= 0) return 0;
  const h = 40 + lines.length * sz * 1.3;
  ctx.save();
  const ax = me ? x + w : x;
  ctx.translate(ax, y + h); ctx.scale(clamp(k, 0, 1.15), clamp(k, 0, 1.15)); ctx.translate(-ax, -(y + h));
  ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  card(ctx, x, y, w, h, 30, me ? C.bubbleMe : C.white); ctx.shadowColor = 'transparent';
  lines.forEach((l, i) => text(ctx, l, x + 30, y + 22 + sz * 1.05 + i * sz * 1.3, font(sz, 500, UI), C.ink));
  ctx.restore();
  return h;
}


// ---------------------------------------------------------------- personnages en pied
function full(ctx, who, x, y, s, P) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawFull(ctx, who, P); ctx.restore(); }
// mélange de deux poses (bras)
function mixPose(a, b, t) {
  t = clamp(t);
  const m = (p, q) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  return { armL: m(a.armL, b.armL), armR: m(a.armR, b.armR) };
}
function bulb(ctx, x, y, k) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  for (let i = 0; i < 8; i++) { const a = i / 8 * M.TAU; ctx.save(); ctx.rotate(a); ctx.fillStyle = C.gold; rrect(ctx, -6, -150, 12, 36, 6); ctx.fill(); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, -10, 70, 0, M.TAU); ctx.fillStyle = '#ffd75e'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.stroke();
  rrect(ctx, -32, 52, 64, 44, 10); ctx.fillStyle = C.grey; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function calendar(ctx, x, y, k, rot) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  card(ctx, -110, -130, 220, 260, 20, C.white);
  ctx.fillStyle = C.red; rrect(ctx, -110, -130, 220, 70, [20, 20, 0, 0]); ctx.fill();
  text(ctx, 'DÉC', 0, -80, font(42, 800, DISPLAY), C.white, 'center');
  text(ctx, '24', 0, 70, font(130, 800, DISPLAY), C.ink, 'center', -4);
  ctx.restore();
}
function phoneObj(ctx, x, y, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rrect(ctx, -34, -60, 68, 120, 14); ctx.fillStyle = '#111'; ctx.fill();
  rrect(ctx, -27, -50, 54, 98, 8); ctx.fillStyle = C.green; ctx.fill();
  ctx.restore();
}
function tag(ctx, u) {}

// ---- décors
function bedroom(ctx, u) {
  fill(ctx, C.cream);
  // fenêtre avec soleil de Douala
  rrect(ctx, 70, 560, 300, 380, 20); ctx.fillStyle = '#9fd4e8'; ctx.fill();
  ctx.beginPath(); ctx.arc(270, 650, 50, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill();
  ctx.fillStyle = '#7fae5a'; ctx.fillRect(70, 860, 300, 80);
  ctx.lineWidth = 16; ctx.strokeStyle = C.woodD; rrect(ctx, 70, 560, 300, 380, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(220, 560); ctx.lineTo(220, 940); ctx.moveTo(70, 750); ctx.lineTo(370, 750); ctx.stroke();
  // guirlande de Noël
  ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.beginPath();
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 470 + 40 * Math.sin(x / 120));
  ctx.stroke();
  for (let i = 0; i < 10; i++) { const x = 50 + i * 110, y = 482 + 40 * Math.sin(x / 120); ctx.beginPath(); ctx.arc(x, y, 14, 0, M.TAU); ctx.fillStyle = [C.gold, C.red, C.green][i % 3]; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(u * 3 + i); ctx.fill(); ctx.globalAlpha = 1; }
  // plinthe + sol
  ctx.fillStyle = C.wood; ctx.fillRect(0, 1600, W, H - 1600);
  ctx.fillStyle = C.woodD; ctx.fillRect(0, 1600, W, 18);
  for (let i = 0; i < 6; i++) { ctx.fillRect(0, 1660 + i * 50, W, 3); }
  // petite table + plante
  ctx.fillStyle = C.woodD; ctx.fillRect(820, 1260, 200, 26); ctx.fillRect(840, 1286, 18, 330); ctx.fillRect(982, 1286, 18, 330);
  ctx.fillStyle = '#b5532f'; rrect(ctx, 40, 1450, 120, 150, 16); ctx.fill();
  ctx.fillStyle = '#3f8f4e'; for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(100, 1450); ctx.rotate(-0.9 + i * 0.45 + 0.05 * Math.sin(u + i)); ctx.beginPath(); ctx.ellipse(0, -90, 26, 90, 0, 0, M.TAU); ctx.fill(); ctx.restore(); }
}
function salon(ctx, u) {
  fill(ctx, '#e7efe9');
  // frise tressée en haut du mur
  braid(ctx, 430, 40, C.gold, C.green, 0);
  // grand miroir doré
  rrect(ctx, 260, 560, 560, 760, 280); ctx.fillStyle = '#d4e6ee'; ctx.fill(); ctx.lineWidth = 22; ctx.strokeStyle = C.gold; ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = C.white; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(360, 760); ctx.lineTo(460, 660); ctx.moveTo(380, 860); ctx.lineTo(520, 720); ctx.stroke(); ctx.restore();
  // étagère avec mèches
  ctx.fillStyle = C.woodD; ctx.fillRect(850, 820, 200, 20); ctx.fillRect(850, 1040, 200, 20);
  const cols = ['#2a1a12', '#6b3b1f', C.gold, '#2a1a12', '#8b4a2b'];
  for (let i = 0; i < 4; i++) { rrect(ctx, 862 + i * 46, 690, 38, 130, 10); ctx.fillStyle = cols[i]; ctx.fill(); }
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(890 + i * 60, 1005, 32, 0, M.TAU); ctx.fillStyle = [C.green, C.gold, C.red][i]; ctx.fill(); }
  // sol
  ctx.fillStyle = '#d9c2a0'; ctx.fillRect(0, 1600, W, H - 1600);
  ctx.fillStyle = '#c4a983'; ctx.fillRect(0, 1600, W, 16);
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 100 + 40, 1616, 3, H);
}

function rise(ctx, str, x, base, f, color, u, u0, dur = 0.6, align = 'left') {
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, base - 200, W, 240); ctx.clip();
  text(ctx, str, x, base + (1 - p) * 120, f, color, align);
  ctx.restore();
}



// ---------------------------------------------------------------- outils propres à ce film
// Bulle de parole avec pointe vers (tx, ty). Mots entre * en couleur hi.
function say(ctx, lines, cx, y, k, tx, ty, { bg = C.white, col = C.ink, hi = C.green, size = 58 } = {}) {
  if (k <= 0) return;
  const f = font(size, 800, DISPLAY);
  const ws = lines.map((l) => layout(ctx, l.replace(/\*/g, ''), f, -0.02 * size).width);
  const bw = Math.max(...ws) + 80, bh = lines.length * size * 1.2 + 50;
  const x = clamp(cx - bw / 2, 30, W - 30 - bw);
  ctx.save();
  ctx.translate(tx, ty); ctx.scale(clamp(k, 0, 1.15), clamp(k, 0, 1.15)); ctx.translate(-tx, -ty);
  ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  ctx.fillStyle = bg;
  const bx = clamp(tx, x + 60, x + bw - 60), by = ty < y ? y : y + bh;
  ctx.beginPath(); ctx.moveTo(bx - 34, by); ctx.lineTo(tx, ty); ctx.lineTo(bx + 34, by); ctx.closePath(); ctx.fill();
  rrect(ctx, x, y, bw, bh, 36); ctx.fill();
  ctx.shadowColor = 'transparent';
  lines.forEach((l, i) => {
    const parts = l.split('*'); let xx = x + (bw - ws[i]) / 2; const yy = y + 25 + size * 0.95 + i * size * 1.2;
    parts.forEach((p, j) => { if (!p) return; text(ctx, p, xx, yy, f, j % 2 ? hi : col, 'left', -0.02 * size); xx += layout(ctx, p, f, -0.02 * size).width; });
  });
  ctx.restore();
}
// Personnage posé au sol : pieds à la hauteur Y quelle que soit l'échelle.
function stand(ctx, who, x, Y, s, P) { full(ctx, who, x, Y - 1100 * s, s, P); }
function calendar2(ctx, x, y, k, rot) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  card(ctx, -120, -120, 240, 240, 20, C.white);
  ctx.fillStyle = C.red; rrect(ctx, -120, -120, 240, 70, [20, 20, 0, 0]); ctx.fill();
  text(ctx, 'SAMEDI', 0, -70, font(40, 800, DISPLAY), C.white, 'center');
  text(ctx, 'MARIAGE', 0, 30, font(44, 800, DISPLAY), C.ink, 'center', -1);
  text(ctx, 'de ma sœur', 0, 80, font(30, 600, UI), C.grey, 'center');
  ctx.restore();
}
// la robe du mariage sur un cintre (même tissu vert et or que la famille)
function robeCintre(ctx, x, y, sw) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(14, -64, 0, -76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(0, -40); ctx.lineTo(110, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(80, 120); ctx.quadraticCurveTo(150, 300, 160, 420); ctx.quadraticCurveTo(0, 440, -160, 420); ctx.quadraticCurveTo(-150, 300, -80, 120); ctx.closePath();
  ctx.fillStyle = C.green; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = C.gold;
  for (let r = 0; r < 9; r++) for (let c = -4; c <= 4; c++) { ctx.beginPath(); ctx.arc(c * 40 + (r % 2) * 20, 20 + r * 48, 9, 0, M.TAU); ctx.fill(); }
  ctx.restore(); ctx.restore();
}
function sweat(ctx, x, y, u, u0) {
  for (let i = 0; i < 3; i++) {
    const p = ((u - u0) * 0.9 + i / 3) % 1;
    if (u < u0) return;
    const a = -0.9 + i * 0.9, d = 60 + 90 * p;
    ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(x + Math.sin(a) * d * 1.4, y - Math.cos(a) * d + 60 * p * p);
    ctx.fillStyle = '#7cc6ee'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(16, 4, 0, 12); ctx.quadraticCurveTo(-16, 4, 0, -22); ctx.fill(); ctx.restore();
  }
}
function sparkles(ctx, cx, cy, u, u0, n = 10, R = 300) {
  const sp = prog(u, u0, u0 + 2.5);
  if (sp <= 0 || sp >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = i / n * M.TAU + 0.3, d = R + 220 * sp, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
    ctx.save(); ctx.globalAlpha = 1 - sp; ctx.translate(x, y); ctx.rotate(sp * 3); ctx.fillStyle = C.gold;
    ctx.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? 8 : 26, aa = j * Math.PI / 4; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.fill(); ctx.restore();
  }
}
function wipeBraid(ctx, u, a, b) {
  const w = E.inOutCubic(prog(u, a, b));
  if (w > 0) { const top = lerp(H, -140, w); ctx.fillStyle = C.green; ctx.fillRect(0, top + 120, W, H); braid(ctx, top, 120, C.gold, C.green, u * 30); }
}
// salle de séjour de la famille
function maison(ctx, u) {
  fill(ctx, '#f3e3c3');
  ctx.fillStyle = '#e8d2a6'; for (let i = 0; i < 11; i++) ctx.fillRect(i * 100 + 20, 0, 40, 1600);
  // cadre photo + horloge murale
  rrect(ctx, 120, 560, 230, 180, 12); ctx.fillStyle = C.woodD; ctx.fill(); rrect(ctx, 138, 578, 194, 144, 6); ctx.fillStyle = '#9fd4e8'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(150, 710); ctx.lineTo(220, 630); ctx.lineTo(280, 690); ctx.lineTo(320, 650); ctx.lineTo(320, 710); ctx.closePath(); ctx.fillStyle = '#3f8f4e'; ctx.fill();
  // fenêtre à rideaux
  rrect(ctx, 700, 540, 260, 330, 16); ctx.fillStyle = '#9fd4e8'; ctx.fill();
  ctx.fillStyle = C.rose; ctx.beginPath(); ctx.moveTo(680, 520); ctx.quadraticCurveTo(760, 700, 700, 900); ctx.lineTo(680, 900); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(980, 520); ctx.quadraticCurveTo(900, 700, 960, 900); ctx.lineTo(980, 900); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.woodD; ctx.fillRect(670, 510, 320, 16);
  // canapé
  rrect(ctx, 60, 1250, 960, 260, 60); ctx.fillStyle = '#b5532f'; ctx.fill();
  rrect(ctx, 100, 1150, 880, 180, 50); ctx.fillStyle = '#c96a40'; ctx.fill();
  // sol carrelé
  ctx.fillStyle = '#d9c2a0'; ctx.fillRect(0, 1600, W, H - 1600);
  ctx.fillStyle = '#c4a983'; ctx.fillRect(0, 1600, W, 14);
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 100 + 40, 1614, 3, H);
  ctx.fillRect(0, 1760, W, 3);
}
// tente du mariage
function tente(ctx, u) {
  const g = ctx.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, '#8fd0ea'); g.addColorStop(1, '#e8f6fb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // toit blanc + volant festonné vert et or
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-40, 520); ctx.lineTo(W / 2, 140); ctx.lineTo(W + 40, 520); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(i * 135, 520, 68, 0, Math.PI); ctx.fillStyle = i % 2 ? C.gold : C.green; ctx.fill(); }
  // poteaux
  ctx.fillStyle = '#e6e6e6'; ctx.fillRect(30, 520, 26, 1100); ctx.fillRect(W - 56, 520, 26, 1100);
  // guirlande lumineuse
  ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.beginPath();
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 680 + 50 * Math.sin(x / 170)); ctx.stroke();
  for (let i = 0; i < 12; i++) { const x = 40 + i * 92, y = 694 + 50 * Math.sin(x / 170); ctx.beginPath(); ctx.arc(x, y, 13, 0, M.TAU); ctx.fillStyle = '#ffd75e'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(u * 3 + i); ctx.fill(); ctx.globalAlpha = 1; }
  // sol : herbe + tapis rouge au centre
  ctx.fillStyle = '#7fae5a'; ctx.fillRect(0, 1380, W, H - 1380);
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(W / 2 - 120, 1380); ctx.lineTo(W / 2 + 120, 1380); ctx.lineTo(W / 2 + 320, H); ctx.lineTo(W / 2 - 320, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 120, 1380, 240, 8);
}
// invité(e) en silhouette simple, tissu de la famille ; look = direction du regard (-1..1)
function invite(ctx, x, y, s, skin, look, wrap, cloth = C.green, dots = C.gold) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -90, 120, 180, 360, 70); ctx.fillStyle = cloth; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = dots; for (let r = 0; r < 8; r++) for (let c = -2; c <= 2; c++) { ctx.beginPath(); ctx.arc(c * 40 + (r % 2) * 20, 150 + r * 44, 8, 0, M.TAU); ctx.fill(); } ctx.restore();
  ctx.beginPath(); ctx.arc(0, 40, 78, 0, M.TAU); ctx.fillStyle = skin; ctx.fill();
  if (wrap) { ctx.fillStyle = wrap; ctx.beginPath(); ctx.ellipse(0, -30, 92, 60, 0, Math.PI, M.TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(30, -80, 60, 40, 0.4, 0, M.TAU); ctx.fill(); }
  else { ctx.fillStyle = '#1b1311'; ctx.beginPath(); ctx.ellipse(0, -10, 84, 50, 0, Math.PI, M.TAU); ctx.fill(); }
  ctx.fillStyle = '#1b1311'; ctx.beginPath(); ctx.arc(-26 + 14 * look, 38, 9, 0, M.TAU); ctx.arc(26 + 14 * look, 38, 9, 0, M.TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- décors et objets propres à Noël
function calNoel(ctx, x, y, k, rot) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  card(ctx, -110, -130, 220, 260, 20, C.white);
  ctx.fillStyle = C.red; rrect(ctx, -110, -130, 220, 70, [20, 20, 0, 0]); ctx.fill();
  text(ctx, 'DÉC', 0, -80, font(42, 800, DISPLAY), C.white, 'center');
  text(ctx, '21', 0, 50, font(120, 800, DISPLAY), C.ink, 'center', -4);
  text(ctx, 'Noël : J-3', 0, 104, font(30, 700, UI), C.red, 'center');
  ctx.restore();
}
function miroir(ctx) {
  rrect(ctx, 600, 560, 380, 560, 190); ctx.fillStyle = '#d4e6ee'; ctx.fill(); ctx.lineWidth = 20; ctx.strokeStyle = C.gold; ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = C.white; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(680, 760); ctx.lineTo(760, 680); ctx.moveTo(690, 850); ctx.lineTo(800, 740); ctx.stroke(); ctx.restore();
}
function foulardVole(ctx, p) {
  if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.translate(lerp(420, 1150, p), lerp(560, 80, p) + 500 * p * p - 300 * p); ctx.rotate(p * 7);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-60 + i * 60, 0, 60, 100, (i - 1) * 0.4, 0, M.TAU); ctx.fillStyle = i % 2 ? '#4e1f6a' : '#6b2d8f'; ctx.fill(); }
  ctx.restore();
}
function pouf(ctx, x, y, u, u0) {
  const pp = prog(u, u0, u0 + 0.75);
  if (pp > 0 && pp < 1) for (let i = 0; i < 8; i++) { const a = i / 8 * M.TAU; ctx.save(); ctx.globalAlpha = 1 - pp; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (130 + 130 * pp), y + Math.sin(a) * (100 + 100 * pp), 52 * (1 - pp * 0.5), 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.restore(); }
}
function sapin(ctx, x, y, s, u) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = C.woodD; ctx.fillRect(-30, 520, 60, 90);
  rrect(ctx, -80, 590, 160, 90, 14); ctx.fillStyle = C.red; ctx.fill();
  for (let i = 0; i < 4; i++) {
    const w = 170 + i * 70, top = -60 + i * 150;
    ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, top + 230); ctx.lineTo(-w, top + 230); ctx.closePath(); ctx.fillStyle = i % 2 ? '#1f7a4a' : '#17663d'; ctx.fill();
  }
  const balls = [[-60, 120], [70, 160], [-120, 300], [20, 280], [140, 330], [-170, 460], [-40, 440], [100, 470], [200, 520], [-230, 540]];
  balls.forEach(([bx, by], i) => { ctx.beginPath(); ctx.arc(bx, by, 22, 0, M.TAU); ctx.fillStyle = [C.red, C.gold, '#e9f2ff'][i % 3]; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(u * 3 + i); ctx.fill(); ctx.globalAlpha = 1; });
  // étoile
  ctx.save(); ctx.translate(0, -80); ctx.rotate(0.1 * Math.sin(u * 2)); ctx.fillStyle = C.gold; ctx.beginPath();
  for (let j = 0; j < 10; j++) { const rr2 = j % 2 ? 26 : 62, aa = -Math.PI / 2 + j * Math.PI / 5; ctx.lineTo(Math.cos(aa) * rr2, Math.sin(aa) * rr2); } ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.restore();
}
function reveillon(ctx, u) {
  fill(ctx, '#3b1d2a');
  ctx.fillStyle = '#4a2534'; for (let i = 0; i < 11; i++) ctx.fillRect(i * 100 + 20, 0, 40, 1500);
  // fenêtre de nuit avec étoiles
  rrect(ctx, 90, 470, 300, 360, 16); ctx.fillStyle = '#152a4a'; ctx.fill();
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(120 + hash01(i, 3) * 240, 500 + hash01(i, 5) * 300, 5, 0, M.TAU); ctx.fillStyle = '#fff6c8'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(u * 2 + i); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.lineWidth = 14; ctx.strokeStyle = C.woodD; rrect(ctx, 90, 470, 300, 360, 16); ctx.stroke();
  // guirlande lumineuse
  ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.beginPath();
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 380 + 50 * Math.sin(x / 170)); ctx.stroke();
  for (let i = 0; i < 12; i++) { const x = 40 + i * 92, y = 394 + 50 * Math.sin(x / 170); ctx.beginPath(); ctx.arc(x, y, 14, 0, M.TAU); ctx.fillStyle = [C.gold, C.red, '#6fd08c'][i % 3]; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(u * 4 + i * 1.7); ctx.fill(); ctx.globalAlpha = 1; }
  sapin(ctx, 830, 560, 0.85, u);
  // sol
  ctx.fillStyle = '#6b3b2a'; ctx.fillRect(0, 1460, W, H - 1460);
  ctx.fillStyle = '#5a3022'; ctx.fillRect(0, 1460, W, 16);
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(W / 2 - 120, 1460); ctx.lineTo(W / 2 + 120, 1460); ctx.lineTo(W / 2 + 320, H); ctx.lineTo(W / 2 - 320, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 120, 1460, 240, 8);
}
function tampon(ctx, x, y, k, str) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.18); const s = lerp(2.4, 1, clamp(k)); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 2);
  const f = font(110, 800, DISPLAY), L = layout(ctx, str, f, 2);
  ctx.lineWidth = 12; ctx.strokeStyle = C.red; rrect(ctx, -L.width / 2 - 40, -110, L.width + 80, 150, 20); ctx.stroke();
  text(ctx, str, 0, 0, f, C.red, 'center', 2);
  ctx.restore();
}


// ---------------------------------------------------------------- invités de la fête (fond)
const GUESTS = [[110, 1120, 0.7, '#6e4229', C.gold, 1, C.red, C.gold], [960, 1160, 0.7, '#7a4a2e', null, -1, '#3b6fb6', C.gold]];
function guests(ctx, u, look = 0) {
  GUESTS.forEach(([x, y, s, sk, wrap, dir, cl, dt], i) => invite(ctx, x, y + 8 * Math.sin(u * Math.PI + i), s, sk, look * dir, wrap, cl, dt));
}
// pas de danse sur le temps : bras alternés
function dance(u, ph = 0) {
  const k = 0.5 + 0.5 * Math.sin(u * Math.PI + ph);
  return mixPose(POSE.hips, POSE.joy, k);
}
// adresse du site qui saute
function urlPop(ctx, k, y) {
  if (k <= 0) return;
  const url = 'tresseuses237.com', us = 88;
  ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-0.04); ctx.scale(clamp(k, 0, 1.2), clamp(k, 0, 1.2));
  const L = layout(ctx, url, font(us, 800, DISPLAY), -0.02 * us);
  card(ctx, -L.width / 2 - 30, -us * 0.9, L.width + 60, us * 1.25, 26, C.gold);
  text(ctx, url, 0, 0, font(us, 800, DISPLAY), C.ink, 'center', -0.02 * us);
  ctx.restore();
}

// ---------------------------------------------------------------- objets de ce film
function chair(ctx, x, y, s, col = C.red) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#333'; ctx.fillRect(-12, 160, 24, 200); rrect(ctx, -120, 350, 240, 26, 13); ctx.fill();
  rrect(ctx, -170, 90, 340, 90, 40); ctx.fillStyle = col; ctx.fill();
  rrect(ctx, -150, -230, 300, 340, 60); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, -120, -200, 60, 260, 30); ctx.fill();
  ctx.restore();
}
function clock(ctx, x, y, r, ang) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = C.ink; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * M.TAU; ctx.fillStyle = C.ink; ctx.fillRect(x + Math.cos(a) * r * 0.8 - 4, y + Math.sin(a) * r * 0.8 - 4, 8, 8); }
  ctx.lineCap = 'round'; ctx.strokeStyle = C.ink;
  ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ang / 12) * r * 0.5, y - Math.cos(ang / 12) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = C.red; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ang) * r * 0.75, y - Math.cos(ang) * r * 0.75); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 12, 0, M.TAU); ctx.fillStyle = C.ink; ctx.fill();
}
// salon de Mama Josiane : murs orange pâle, frise violette, miroir rond, chaise vide
function salonJ(ctx, u) {
  fill(ctx, '#f7e2cc');
  braid(ctx, 430, 40, C.orange, C.violet, 0);
  ctx.beginPath(); ctx.arc(300, 820, 200, 0, M.TAU); ctx.fillStyle = '#d4e6ee'; ctx.fill(); ctx.lineWidth = 20; ctx.strokeStyle = C.violet; ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = C.white; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(220, 790); ctx.lineTo(300, 710); ctx.stroke(); ctx.restore();
  // affiche « Tresses » au mur
  rrect(ctx, 760, 560, 220, 280, 14); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = C.orange; ctx.stroke();
  text(ctx, 'TRESSES', 870, 620, font(40, 800, DISPLAY), C.violet, 'center');
  ctx.save(); ctx.strokeStyle = '#1b1311'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(810 + i * 20, 660); ctx.quadraticCurveTo(800 + i * 20, 740, 812 + i * 20, 810); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#d9c2a0'; ctx.fillRect(0, 1600, W, H - 1600);
  ctx.fillStyle = '#c4a983'; ctx.fillRect(0, 1600, W, 16);
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 100 + 40, 1616, 3, H);
}
// séance de tresses : tresseuse debout derrière, cliente assise devant (buste)
function seance(ctx, u, who, cli, hair0, hair1, swap, x, Y, s) {
  stand(ctx, who, x, Y, s, { ...POSE.braid(u * 0.5), mouth: 'smile', happy: u > swap ? 1 : 0, blink: blinkAt(u, who === 'aicha' ? 21 : 23), lookY: 0.6, sway: u });
  chair(ctx, x, Y - 330 * s, s * 0.9, who === 'aicha' ? C.green : C.violet);
  const hair = u < swap ? hair0 : hair1;
  person(ctx, cli, x, Y - 760 * s, s * 0.9, { hair, outfit: 'maison', mouth: u > swap ? 'grin' : 'smile', happy: u > swap + 0.3 ? 1 : 0, blink: blinkAt(u, 31), sway: 0.3 * Math.sin(u) });
  pouf(ctx, x, Y - 900 * s, u, swap - 0.3);
}
function statusCard(ctx, k, y) {
  if (k <= 0) return;
  const w = 820, h = 300, x = (W - w) / 2;
  ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(clamp(k, 0, 1.15), clamp(k, 0, 1.15)); ctx.translate(-W / 2, -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  card(ctx, x, y, w, h, 40, C.white); ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.arc(x + 90, y + 90, 52, 0, M.TAU); ctx.lineWidth = 8; ctx.strokeStyle = '#25d366'; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(x + 90, y + 90, 44, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
  person(ctx, drawJosiane, x + 90, y + 115, 0.17, { mouth: 'smile' }); ctx.restore();
  text(ctx, 'Mon statut', x + 170, y + 80, font(44, 800, DISPLAY), C.ink);
  text(ctx, "à l'instant", x + 170, y + 124, font(32, 500, UI), C.grey);
  card(ctx, x + 40, y + 170, w - 80, 96, 22, '#e9f5ee');
  text(ctx, 'Mon profil : tresseuses237.com', x + 70, y + 232, font(42, 700, UI), C.green);
  ctx.restore();
}

// ---------------------------------------------------------------- outils propres à l'épisode 4
// Conversation WhatsApp (dessinée) : bandeau vert foncé avec le nom, fond beige, bulles.
function waChat(ctx, x, y, w, k, nom, msgs, h = 520) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(clamp(k, 0, 1.12), clamp(k, 0, 1.12)); ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  card(ctx, x, y, w, h, 36, '#efeae2'); ctx.shadowColor = 'transparent';
  ctx.save(); rrect(ctx, x, y, w, h, 36); ctx.clip();
  ctx.fillStyle = '#075e54'; ctx.fillRect(x, y, w, 110);
  ctx.beginPath(); ctx.arc(x + 70, y + 55, 34, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill();
  text(ctx, nom, x + 124, y + 70, font(44, 700, UI), C.white);
  let yy = y + 140;
  for (const m of msgs) {
    if (m.k <= 0) continue;
    const bw = m.w || w - 120;
    const bh = bubble(ctx, m.lines, m.me ? x + w - 30 - bw : x + 30, yy, bw, m.me, m.k, m.size || 40);
    yy += bh + 24;
  }
  ctx.restore(); ctx.restore();
}
// la tête seule dans un médaillon
function medal(ctx, fn, x, y, r, P, ring = C.gold, sc = 0.28, off = 0.63) {
  if (r <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
  person(ctx, fn, x, y + r * off, sc * r / 95, P); ctx.restore();
  ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = ring; ctx.beginPath(); ctx.arc(x, y, r, 0, M.TAU); ctx.stroke(); ctx.restore();
}
function fadeSlide(ctx, u, a, b, col) {
  const w = E.inOutCubic(prog(u, a, b));
  if (w > 0) { ctx.fillStyle = col; ctx.fillRect(W * (1 - w), 0, W * w, H); }
}

// grande étoile dorée
function star(ctx, x, y, r, k, col = C.gold) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(clamp(k, 0, 1.2), clamp(k, 0, 1.2)); ctx.rotate(0.15 * (1 - clamp(k)));
  ctx.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? r * 0.45 : r, a = -Math.PI / 2 + j * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#c98a10'; ctx.stroke(); ctx.restore();
}
function fiveStars(ctx, cx, y, r, u, u0, gap = 0.25) {
  for (let i = 0; i < 5; i++) star(ctx, cx + (i - 2) * r * 2.3, y, r, springU(u, u0 + i * gap, SPRING.bouncy));
}
// un morceau d'une capture, posé sur une carte (ex. la carte de Josiane dans la liste)
function shotCard(ctx, img, sx, sy, sw, sh, cx, cy, w, k) {
  if (!img || k <= 0) return;
  const h = w * sh / sw;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.03); ctx.scale(clamp(k, 0, 1.12), clamp(k, 0, 1.12));
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  card(ctx, -w / 2 - 20, -h / 2 - 20, w + 40, h + 40, 34, C.white); ctx.shadowColor = 'transparent';
  ctx.save(); rrect(ctx, -w / 2, -h / 2, w, h, 20); ctx.clip(); ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h); ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- outils de l'épisode 6
// feuille de partage du téléphone (dessinée, générique) par-dessus l'écran
function shareSheet(c, x, y, w, h, u, u0) {
  const k = E.outCubic(prog(u, u0, u0 + 0.6));
  if (k <= 0) return;
  c.fillStyle = `rgba(0,0,0,${0.45 * k})`; c.fillRect(x, y, w, h);
  const sh = 520, sy = y + h - sh * k;
  rrect(c, x, sy, w, sh + 40, 40); c.fillStyle = C.white; c.fill();
  c.fillStyle = '#ccc'; rrect(c, x + w / 2 - 50, sy + 18, 100, 10, 5); c.fill();
  text(c, 'Partager le lien', x + 40, sy + 90, font(40, 800, DISPLAY), C.ink);
  text(c, 'tresseuses237.com/#t/…', x + 40, sy + 136, font(30, 500, UI), C.grey);
  const tiles = [['WhatsApp', '#25d366', 'W'], ['Facebook', '#1877f2', 'f'], ['Messages', '#34c759', '✉'], ['Copier', '#8e8e93', '⧉']];
  tiles.forEach(([lab, col, ic], i) => {
    const kk = springU(u, u0 + 0.5 + i * 0.15, SPRING.bouncy);
    if (kk <= 0) return;
    const tx = x + 40 + i * (w - 80) / 4 + (w - 80) / 8, ty = sy + 260;
    c.save(); c.translate(tx, ty); c.scale(clamp(kk, 0, 1.15), clamp(kk, 0, 1.15));
    rrect(c, -62, -62, 124, 124, 30); c.fillStyle = col; c.fill();
    if (i < 2) text(c, ic, 0, 26, font(72, 800, DISPLAY), C.white, 'center');
    else { c.strokeStyle = C.white; c.lineWidth = 8; rrect(c, -28, -22, 56, 44, 8); c.stroke(); }
    c.restore();
    text(c, lab, tx, ty + 110, font(28, 600, UI), C.ink, 'center');
  });
}
// carte « publication » façon fil d'actualité (dessinée, sans logo)
function postCard(ctx, x, y, w, k, u) {
  if (k <= 0) return;
  const h = 640;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(clamp(k, 0, 1.12), clamp(k, 0, 1.12)); ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  card(ctx, x, y, w, h, 36, C.white); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.arc(x + 80, y + 80, 46, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
  person(ctx, drawJosiane, x + 80, y + 108, 0.15, { mouth: 'grin', happy: 1 }); ctx.restore();
  text(ctx, 'Josiane Tresses', x + 150, y + 72, font(42, 800, DISPLAY), C.ink);
  text(ctx, "à l'instant · Public", x + 150, y + 114, font(28, 500, UI), C.grey);
  text(ctx, 'Vos tresses pour Noël ?', x + 40, y + 200, font(40, 700, UI), C.ink);
  text(ctx, 'Voici mon profil, photos et prix :', x + 40, y + 252, font(40, 500, UI), C.ink);
  card(ctx, x + 40, y + 290, w - 80, 200, 24, '#f0f2f5');
  card(ctx, x + 40, y + 290, 200, 200, 24, C.green);
  if (IMGS.logo) ctx.drawImage(IMGS.logo, x + 80, y + 330, 120, 120);
  text(ctx, 'TRESSEUSES237.COM', x + 270, y + 350, font(26, 600, UI), C.grey);
  text(ctx, 'Josiane Tresses', x + 270, y + 400, font(38, 800, DISPLAY), C.ink);
  text(ctx, 'Biyem-Assi, Yaoundé', x + 270, y + 446, font(30, 500, UI), C.grey);
  ctx.fillStyle = '#e4e6eb'; ctx.fillRect(x + 40, y + 530, w - 80, 3);
  ['J\'aime', 'Commenter', 'Partager'].forEach((t2, i) => text(ctx, t2, x + w * (i + 0.5) / 3, y + 600, font(32, 600, UI), C.grey, 'center'));
  ctx.restore();
}
let IMGS = {};

// ---------------------------------------------------------------- outils de l'épisode 7
function cloche(ctx, x, y, s, ang = 0, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * clamp(k, 0, 1.2), s * clamp(k, 0, 1.2)); ctx.rotate(ang);
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#a06a08';
  ctx.beginPath(); ctx.arc(18 * Math.sin(ang * 3), 98, 24, 0, M.TAU); ctx.fillStyle = '#c98a10'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -92, 18, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-100, 80); ctx.quadraticCurveTo(-66, 50, -66, -10); ctx.quadraticCurveTo(-66, -82, 0, -82); ctx.quadraticCurveTo(66, -82, 66, -10); ctx.quadraticCurveTo(66, 50, 100, 80); ctx.closePath();
  ctx.fillStyle = C.gold; ctx.fill(); ctx.stroke();
  ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(-40, 10); ctx.quadraticCurveTo(-42, -40, -14, -56); ctx.stroke();
  ctx.restore();
}
const sonne = (u, u0, d = 4) => (u < u0 || u > u0 + d ? 0 : 0.42 * Math.sin((u - u0) * 13) * (1 - (u - u0) / d));
function ondes(ctx, x, y, u, u0, r0, col) {
  for (let i = 0; i < 3; i++) {
    const p = prog(u, u0 + i * 0.35, u0 + i * 0.35 + 1.4);
    if (p <= 0 || p >= 1) continue;
    ctx.save(); ctx.globalAlpha = 1 - p; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.strokeStyle = col;
    for (const sd of [0, Math.PI]) { ctx.beginPath(); ctx.arc(x, y, r0 + 110 * p, sd - 0.5, sd + 0.5); ctx.stroke(); }
    ctx.restore();
  }
}
function sac(ctx, x, y, s, vib) {
  ctx.save(); ctx.translate(x + vib, y); ctx.rotate(vib * 0.006); ctx.scale(s, s);
  ctx.lineWidth = 18; ctx.strokeStyle = '#8b3f1f'; ctx.beginPath(); ctx.arc(0, -110, 78, Math.PI, 0); ctx.stroke();
  rrect(ctx, -150, -115, 300, 235, 44); ctx.fillStyle = '#b5532f'; ctx.fill();
  rrect(ctx, -150, -115, 300, 80, [44, 44, 14, 14]); ctx.fillStyle = '#8b3f1f'; ctx.fill();
  rrect(ctx, -24, -58, 48, 46, 10); ctx.fillStyle = C.gold; ctx.fill();
  ctx.restore();
}
function table(ctx, x, y) {
  ctx.fillStyle = C.woodD; ctx.fillRect(x - 95, y + 20, 20, 1900 - y); ctx.fillRect(x + 75, y + 20, 20, 1900 - y);
  rrect(ctx, x - 135, y, 270, 34, 12); ctx.fillStyle = C.wood; ctx.fill();
}
function nuit(ctx, a) { if (a > 0) { ctx.fillStyle = `rgba(20,24,64,${a})`; ctx.fillRect(0, 0, W, H); } }
function guirlande(ctx, u) {
  ctx.lineWidth = 5; ctx.strokeStyle = '#2b4a3a'; ctx.beginPath();
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 500 + 30 * Math.sin(x / 120)); ctx.stroke();
  for (let i = 0; i < 12; i++) { const x = 40 + i * 92, y = 516 + 30 * Math.sin(x / 120); ctx.beginPath(); ctx.arc(x, y, 14, 0, M.TAU); ctx.fillStyle = [C.gold, C.red, '#3fae68'][i % 3]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(u * 3 + i * 1.7); ctx.fill(); ctx.globalAlpha = 1; }
}

// ---------------------------------------------------------------- A : le téléphone au fond du sac  (u 0..14)
function sA(ctx, u) {
  ctx.save(); shake(ctx, u, 0, 8);
  salonJ(ctx, u); guirlande(ctx, u);
  seance(ctx, u, 'josiane', drawMireille, 'defait', 'defait', 999, 400, 1880, 0.8);
  const on = [6, 8, 10].some((b) => u >= b && u < b + 1.1);
  // la table et le sac se rapprochent quand le téléphone vibre
  sac(ctx, 860, 1520, lerp(0.95, 1.12, E.outCubic(prog(u, 5.4, 6.4))), on ? 9 * Math.sin(u * 55) : 0);
  for (const b of [6, 8, 10]) if (u >= b && u < b + 1.8) {
    const p = prog(u, b, b + 1.8);
    ctx.save(); ctx.globalAlpha = 1 - E.inCubic(p); ctx.translate(860 + 46 * Math.sin(b), 1330 - 130 * p); ctx.rotate(-0.12);
    text(ctx, 'bzzz', 0, 0, font(76, 800, DISPLAY), C.violet, 'center'); ctx.restore();
  }
  caption(ctx, ["Noël, c'est dans *3 jours*…"], S.y + 40, u, 0.3, { bg: C.red, hi: '#ffe08a', size: 62 });
  if (u > 5.8) caption(ctx, ['Son téléphone ?', '*Au fond du sac.*'], S.y + 200, u, 6, { bg: C.violet, hi: C.gold, size: 70 });
  ctx.restore();
  const q = E.inCubic(prog(u, 13.4, 14));
  if (q > 0) { ctx.beginPath(); ctx.arc(860, 1500, q * 2300, 0, M.TAU); ctx.fillStyle = '#4b3a63'; ctx.fill(); }
}

// ---------------------------------------------------------------- B : la cliente ratée  (u 14..30)
function sB(ctx, u) {
  ctx.save(); shake(ctx, u, 14, 6); shake(ctx, u, 25, 10);
  salonJ(ctx, u); guirlande(ctx, u); nuit(ctx, 0.42);
  const triste = u > 20.8, jt = talkAt(u, 25, 28.6);
  stand(ctx, 'josiane', 540, 1960, lerp(0.66, 0.8, E.inOutCubic(prog(u, 24.2, 25))), {
    ...(u > 24.8 ? POSE.think : POSE.phone), holdR: u > 24.8 ? null : 'phone',
    mouth: jt > 0 ? 'talk' : triste ? 'o' : 'smile', talk: jt, brow: triste ? -1 : 0, lookY: u < 24.8 ? 0.7 : 0.3, blink: blinkAt(u, 43), sway: u,
  });
  caption(ctx, ['Le soir…'], S.y + 40, u, 14.3, { bg: C.violet, hi: C.gold, size: 62 });
  const out = 1 - E.inCubic(prog(u, 24.2, 24.8));
  waChat(ctx, 70, S.y + 190, W - 140, springU(u, 16, SPRING.snappy) * out, 'Une cliente', [
    { me: false, w: 800, lines: ['Bonjour, je vous ai trouvée sur', 'Tresseuses du Cameroun. Vous êtes', "libre aujourd'hui ?          14 h 12"], k: springU(u, 17.4, SPRING.bouncy), size: 40 },
    { me: false, w: 800, lines: ["Pas grave, j'ai trouvé une autre", 'tresseuse. Merci !            16 h 40'], k: springU(u, 20.4, SPRING.bouncy), size: 40 },
  ], 580);
  if (u > 25) { say(ctx, ["Oh non… j'ai *raté*", 'une cliente !'], 540, S.y + 250, springU(u, 25, SPRING.bouncy), 540, 820, { size: 80, hi: C.red }); sweat(ctx, 540, 960, u, 25); }
  ctx.restore();
  fadeSlide(ctx, u, 29.4, 30, '#f7e2cc');
}

// ---------------------------------------------------------------- C : Brenda  (u 30..40)
function sC(ctx, u) {
  ctx.save(); shake(ctx, u, 35.4, 8);
  salonJ(ctx, u); guirlande(ctx, u); nuit(ctx, 0.14);
  const jt = talkAt(u, 35.4, 37.6), bt = talkAt(u, 32, 35), ent = E.outCubic(prog(u, 30.2, 32));
  stand(ctx, 'josiane', 310, 1900, 0.8, { ...(u > 35.2 ? POSE.think : POSE.phone), holdR: u > 35.2 ? null : 'phone', mouth: jt > 0 ? 'talk' : u > 35 ? 'o' : 'smile', talk: jt, brow: u > 35 ? 1 : -1, lookX: 0.7, blink: blinkAt(u, 43), sway: u });
  stand(ctx, 'brenda', lerp(W + 300, 780, ent), 1900, 0.8, { ...(u > 37.6 ? POSE.phoneUp : POSE.hips), holdR: u > 37.6 ? 'phone' : null, hair: 'knotless', mouth: bt > 0 ? 'talk' : 'grin', talk: bt, happy: u > 36 ? 1 : 0, lookX: -0.7, blink: blinkAt(u, 51), sway: 0.3 * Math.sin(u * 2), walk: u * Math.PI * 1.2, walkAmt: u < 32 ? 1 : 0 });
  caption(ctx, ['Son amie *Brenda* passe la voir'], S.y + 40, u, 30.3, { bg: C.green, hi: C.gold, size: 58 });
  if (u >= 32 && u < 35.2) say(ctx, ['Tu as activé ta *cloche*', 'sur le site ?'], 640, S.y + 250, springU(u, 32, SPRING.bouncy), 780, 760, { size: 66 });
  else if (u >= 35.4) { say(ctx, ['*Ma cloche* ?'], 380, S.y + 260, springU(u, 35.4, SPRING.bouncy), 310, 760, { size: 86, hi: C.red }); cloche(ctx, 840, S.y + 330, 1.05, sonne(u, 36, 4), springU(u, 36, SPRING.bouncy)); }
  ctx.restore();
  const q = E.inCubic(prog(u, 39.4, 40));
  if (q > 0) { ctx.beginPath(); ctx.arc(840, S.y + 330, q * 2300, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- D : le vrai site, puis l'iPhone  (u 40..70)
const ETAPES = [
  ['s0', 40, ['On touche *Je suis tresseuse*'], [0.756, 0.32, 42.8]],
  ['s2', 46, ['*Oui, me prévenir*,', 'puis *Autoriser*'], [0.27, 0.925, 48.8]],
  ['s1', 51, ['Pas de fenêtre ?', 'Touchez *la cloche*'], [0.5, 0.566, 54]],
  ['s3', 56, ["C'est *activé* !"]],
];
function sD(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 40, 12); shake(ctx, u, 61, 8);
  fill(ctx, C.gold);
  braid(ctx, H - 90, 90, C.green, C.gold, u * 26);
  if (u < 61) {
    let k = 0; for (let i = 0; i < ETAPES.length; i++) if (u >= ETAPES[i][1]) k = i;
    const [, u0, cap] = ETAPES[k];
    caption(ctx, cap, S.y + 10, u, u0 + (k ? 0.1 : 0.4), { bg: k % 2 ? C.ink : C.green, size: 60 });
    const pk = springU(u, 39.8, SPRING.snappy) * (1 - E.inCubic(prog(u, 60.4, 61)));
    const pw = 760, ph = 1130, px = (W - pw) / 2, py = lerp(H + 100, S.y + 240, clamp(pk, 0, 1.1));
    phoneFrame(ctx, px, py, pw, ph, (c, x, y, w, h) => {
      for (const j of [k - 1, k]) {
        if (j < 0) continue;
        const [key, t0, , fing] = ETAPES[j], img = IMG[key];
        const sl = E.inOutCubic(prog(u, ETAPES[k][1] - 0.2, ETAPES[k][1] + 0.3));
        const dx = j === k ? (k ? (1 - sl) * w : 0) : -sl * w;
        if ((j < k && sl >= 1) || !img) continue;
        // la fenêtre « Oui, me prévenir » est en bas de l'écran : on cadre le bas de la capture
        const ih = w * img.height / img.width, bas = key === 's2' ? h - 30 - ih : 0;
        const z = j === k ? lerp(1, 1.05, E.inOutCubic(prog(u, t0 + 1, t0 + 4))) : 1;
        const oy = y + 30 + bas * (key === 's2' ? z : 1);
        c.save(); c.translate(x + dx + w / 2, oy); c.scale(z, z); c.drawImage(img, -w / 2, 0, w, ih); c.restore();
        if (fing && j === k) {
          const [fx, fy, tap] = fing;
          const fin = E.outCubic(prog(u, tap - 1.4, tap - 0.2)), fout = E.inCubic(prog(u, tap + 0.6, tap + 1.2));
          const tx = x + dx + w / 2 + (fx * w - w / 2) * z, ty = oy + fy * ih * z, press = 1 - 0.15 * bump(u, tap, 0.25);
          if (fin > 0 && fout < 1) finger(c, tx + lerp(260, 0, fin) + 260 * fout, ty + lerp(320, 0, fin) + 320 * fout, 0.8 * press);
        }
      }
    });
    if (u > 56.2) cloche(ctx, W / 2, py + 960, 1.25, sonne(u, 56.4, 4), springU(u, 56.3, SPRING.bouncy) * (1 - E.inCubic(prog(u, 60.4, 61))));
    if (u > 56.4) sparkles(ctx, W / 2, py + 960, u, 56.4, 10, 160);
  } else {
    caption(ctx, ['*Sur iPhone*, une étape avant :'], S.y + 40, u, 61.1, { bg: C.ink, size: 58 });
    const L = [[['Ouvrez le site', 'dans *Safari*'], 61.8], [['Touchez *Partager*'], 63.3], [["*Sur l'écran", "*d'accueil*, puis ouvrez", "la nouvelle icône"], 64.8]];
    let y = S.y + 230;
    L.forEach(([ls, t0], i) => {
      const kk = springU(u, t0, SPRING.bouncy), h = 90 + ls.length * 78;
      if (kk > 0) {
        ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(clamp(kk, 0, 1.1), clamp(kk, 0, 1.1)); ctx.translate(-W / 2, -(y + h / 2));
        card(ctx, 90, y, W - 180, h, 40, C.white);
        ctx.beginPath(); ctx.arc(190, y + h / 2, 58, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill();
        text(ctx, String(i + 1), 190, y + h / 2 + 24, font(70, 800, DISPLAY), C.white, 'center');
        ls.forEach((l, j) => { let xx = 290; const vert0 = l.startsWith('*') && !l.slice(1).includes('*'); l.split('*').forEach((p2, m) => { if (!p2) return; text(ctx, p2, xx, y + 100 + j * 78, font(60, 800, DISPLAY), m % 2 || vert0 ? C.green : C.ink); xx += layout(ctx, p2, font(60, 800, DISPLAY), 0).width; }); });
        if (i === 1) { ctx.save(); ctx.translate(900, y + h / 2 + 6); ctx.strokeStyle = '#1277ff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-32, -14); ctx.lineTo(-32, 42); ctx.lineTo(32, 42); ctx.lineTo(32, -14); ctx.lineTo(14, -14); ctx.moveTo(0, 16); ctx.lineTo(0, -48); ctx.moveTo(-18, -30); ctx.lineTo(0, -48); ctx.lineTo(18, -30); ctx.stroke(); ctx.restore(); }
        ctx.restore();
      }
      y += h + 36;
    });
    const ck = springU(u, 66.6, SPRING.bouncy);
    if (ck > 0) { ctx.save(); ctx.translate(W / 2, y + 80); ctx.scale(clamp(ck, 0, 1.1), clamp(ck, 0, 1.1)); text(ctx, 'Et là, activez la cloche', 60, 20, font(62, 800, DISPLAY), C.ink, 'center'); ctx.restore(); cloche(ctx, 130, y + 80, 0.6, sonne(u, 66.6, 3), ck); }
  }
  ctx.restore();
  const q = E.inCubic(prog(u, 69.4, 70));
  if (q > 0) { ctx.fillStyle = '#f7e2cc'; ctx.fillRect(0, 0, W, H * q); }
}

// cliente assise : la tête de persos.js posée sur un haut bleu
function clienteBleue(ctx, P) {
  ctx.beginPath(); ctx.moveTo(-46, 168); ctx.quadraticCurveTo(-170, 190, -180, 300); ctx.lineTo(-170, 470); ctx.lineTo(170, 470); ctx.lineTo(180, 300); ctx.quadraticCurveTo(170, 190, 46, 168); ctx.closePath();
  ctx.fillStyle = '#3b6fb6'; ctx.fill();
  drawClarisse(ctx, P);
}

// ---------------------------------------------------------------- E : « Ding ! »  (u 70..90)
function sE(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 74, 14);
  salonJ(ctx, u); guirlande(ctx, u);
  const chat = u >= 79.6;
  if (!chat) {
    seance(ctx, u, 'josiane', clienteBleue, 'bonnet', 'bonnet', 999, 400, 1880, 0.8);
    table(ctx, 880, 1470);
    const v = u > 74 && u < 76.4 ? 7 * Math.sin(u * 55) : 0;
    ctx.save(); ctx.translate(880 + v, 1380); ctx.scale(1.5, 1.5); phoneObj(ctx, 0, 0, 0.08); ctx.restore();
  } else {
    const jt = talkAt(u, 83.4, 85.4);
    stand(ctx, 'josiane', 540, 1960, 0.62, { ...(u > 86.4 ? POSE.joy : POSE.phoneUp), holdR: u > 86.4 ? null : 'phone', mouth: jt > 0 ? 'talk' : 'grin', talk: jt, happy: u > 86 ? 1 : 0, brow: 1, lookY: u > 86.4 ? 0 : 0.7, blink: blinkAt(u, 43), sway: u, jump: 0.6 * bump(u, 86.8, 0.5) });
  }
  caption(ctx, [chat ? 'Elle répond *tout de suite*' : 'Le lendemain, téléphone *à côté*'], S.y + 40, u, chat ? 80 : 70.3, { bg: C.green, hi: C.gold, size: 58 });
  if (u >= 74 && !chat) {
    const out = 1 - E.inCubic(prog(u, 79, 79.6)), kk = springU(u, 74.2, SPRING.bouncy);
    ondes(ctx, 880, 1380, u, 74, 110, C.red);
    const dk = springU(u, 74, SPRING.bouncy) * (1 - E.inCubic(prog(u, 77.6, 78.2)));
    if (dk > 0) { ctx.save(); ctx.translate(850, 1190); ctx.rotate(-0.1); ctx.scale(clamp(dk, 0, 1.2), clamp(dk, 0, 1.2)); text(ctx, 'Ding !', 0, 0, font(130, 800, DISPLAY), C.red, 'center', -2); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = out;
    notif(ctx, IMG, 50, lerp(-260, S.y + 210, clamp(kk, 0, 1.12)), W - 100, 'Une cliente veut vous écrire !', 'Elle a touché « WhatsApp » sur votre profil.'); ctx.restore();
  }
  if (chat) waChat(ctx, 70, S.y + 190, W - 140, springU(u, 80, SPRING.snappy), 'Une cliente', [
    { me: false, w: 800, lines: ['Bonjour, je vous ai trouvée sur', 'Tresseuses du Cameroun. Une place', 'avant Noël ?'], k: springU(u, 81, SPRING.bouncy), size: 40 },
    { me: true, w: 640, lines: ['Oui ! Demain à 10 h ?'], k: springU(u, 83.4, SPRING.bouncy), size: 44 },
    { me: false, w: 480, lines: ['Parfait, merci !'], k: springU(u, 86, SPRING.bouncy), size: 44 },
  ], 640);
  if (u > 86.4) sparkles(ctx, 540, 1150, u, 86.4, 10, 260);
  ctx.restore();
  wipeBraid(ctx, u, 89.3, 90);
}

// ---------------------------------------------------------------- F : le carnet se remplit  (u 90..110)
const RDV = [['23 déc.', '15 h', 'Vanilles'], ['23 déc.', '18 h', 'Nattes'], ['24 déc.', '8 h', 'Nattes enfant'], ['24 déc.', '10 h', 'Knotless'], ['24 déc.', '14 h', 'Fulani'], ['24 déc.', '17 h', 'Tresses collées']];
function sF(ctx, u) {
  ctx.save(); shake(ctx, u, 90, 10); shake(ctx, u, 98.6, 14);
  salonJ(ctx, u); guirlande(ctx, u);
  const pas = u > 99;
  const bt = talkAt(u, 104, 107);
  stand(ctx, 'josiane', 290, 1960, 0.62, { ...(pas ? dance(u) : POSE.welcome), mouth: 'grin', happy: pas ? 1 : 0, brow: 1, lookX: 0.4, lookY: pas ? 0 : -0.6, blink: blinkAt(u, 43), sway: u, jump: pas ? 0.25 * Math.abs(Math.sin(u * Math.PI)) : 0 });
  stand(ctx, 'brenda', 800, 1960, 0.62, { ...(pas ? dance(u, Math.PI) : POSE.hips), hair: 'knotless', mouth: bt > 0 ? 'talk' : 'grin', talk: bt, happy: 1, lookX: -0.4, blink: blinkAt(u, 51), sway: 0.3 * Math.sin(u * 2), jump: pas ? 0.25 * Math.abs(Math.sin(u * Math.PI)) : 0 });
  const k = springU(u, 90.2, SPRING.snappy), x = 110, y = S.y + 20, w = W - 220, h = 790;
  if (k > 0) {
    ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(clamp(k, 0, 1.1), clamp(k, 0, 1.1)); ctx.translate(-W / 2, -(y + h / 2));
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; card(ctx, x, y, w, h, 30, '#fffaf0'); ctx.shadowColor = 'transparent';
    ctx.save(); rrect(ctx, x, y, w, h, 30); ctx.clip(); ctx.fillStyle = C.red; ctx.fillRect(x, y, w, 130); ctx.restore();
    text(ctx, 'Mon carnet de Noël', W / 2, y + 88, font(66, 800, DISPLAY), C.white, 'center');
    for (let i = 0; i < 9; i++) { rrect(ctx, x + 60 + i * 90, y - 22, 16, 50, 8); ctx.fillStyle = C.ink; ctx.fill(); }
    RDV.forEach(([d, he, st], i) => {
      const yy = y + 205 + i * 100, p = E.outQuint(prog(u, 92 + i, 92.5 + i));
      ctx.fillStyle = '#e6d9bd'; ctx.fillRect(x + 40, yy + 30, w - 80, 3);
      if (p <= 0) return;
      ctx.save(); ctx.globalAlpha = p; ctx.translate(-50 * (1 - p), 0);
      text(ctx, d, x + 50, yy, font(42, 700, UI), C.grey); text(ctx, he, x + 220, yy, font(46, 800, DISPLAY), C.violet); text(ctx, st, x + 350, yy, font(46, 800, DISPLAY), C.ink);
      ctx.strokeStyle = C.green; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + w - 95, yy - 16); ctx.lineTo(x + w - 75, yy + 4); ctx.lineTo(x + w - 40, yy - 38); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    tampon(ctx, W / 2, y + 490, springU(u, 98.6, SPRING.snappy), 'COMPLET');
  }
  if (pas) sparkles(ctx, W / 2, 1000, u, 101, 14, 320);
  if (u > 103.8) say(ctx, ['Merci la *cloche* !'], 700, 925, springU(u, 104, SPRING.bouncy), 800, 1150, { size: 72 });
  ctx.restore();
  const q = E.inCubic(prog(u, 109.4, 110));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill(); }
}

// ---------------------------------------------------------------- fin  (u 110..120)
function sG(ctx, u) {
  ctx.save(); shake(ctx, u, 110, 14);
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30); braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  cloche(ctx, W / 2, S.y + 150, 1.5, sonne(u, 110.9, 6), springU(u, 110, SPRING.bouncy));
  ondes(ctx, W / 2, S.y + 150, u, 110.9, 190, C.gold);
  const t2 = 'Activez votre cloche !', fs = fitSize(ctx, t2, 800, DISPLAY, S.w, 100);
  rise(ctx, 'Tresseuses :', W / 2, S.y + 460, font(fs * 0.8, 800, DISPLAY), C.white, u, 110.0, 0.6, 'center');
  rise(ctx, t2, W / 2, S.y + 460 + fs * 1.15, font(fs, 800, DISPLAY), C.gold, u, 110.2, 0.6, 'center');
  rise(ctx, 'Ne ratez plus vos clientes', W / 2, S.y + 460 + fs * 2.2, font(fs * 0.72, 800, DISPLAY), C.white, u, 110.5, 0.6, 'center');
  const url = 'tresseuses237.com', us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 130, -0.02);
  const f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us), ux = (W - L.width) / 2, uy = S.y + 890;
  card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  L.glyphs.forEach((g, j) => { const p = E.outBack(prog(u, 111.4 + j * 0.09, 111.75 + j * 0.09), 2); if (p > 0) glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p); });
  const ck = springU(u, 113.4, SPRING.bouncy);
  if (ck > 0) text(ctx, 'Inscription gratuite', W / 2, uy + 150, font(60 * clamp(ck, 0, 1.1), 800, DISPLAY), C.white, 'center');
  const pk = springU(u, 113.8, SPRING.bouncy);
  if (pk > 0) {
    const cy = uy + 340, r = 115 * clamp(pk, 0, 1.1);
    medal(ctx, drawJosiane, W / 2 - 160, cy, r, { happy: 1, mouth: 'grin', blink: blinkAt(u, 31) }, C.gold, 0.5, 0.42);
    medal(ctx, drawMireille, W / 2 + 160, cy, r, { happy: 1, mouth: 'grin', hair: 'knotless', blink: blinkAt(u, 29) }, C.gold, 0.5, 0.42);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- montage
M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 700, UI), font(40, 600, UI), font(40, 500, UI)],
  images: { s0: 'assets/shots/s0.png', s1: 'assets/shots/s1.png', s2: 'assets/shots/s2.png', s3: 'assets/shots/s3.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    IMGS = IMG;
    if (u < 14) sA(ctx, u);
    else if (u < 30) sB(ctx, u);
    else if (u < 40) sC(ctx, u);
    else if (u < 70) sD(ctx, u, IMG);
    else if (u < 90) sE(ctx, u, IMG);
    else if (u < 110) sF(ctx, u);
    else sG(ctx, u);
  },
});
