// Tresseuses du Cameroun — TikTok « dessin animé » : Mireille (cliente) trouve Aïcha (tresseuse) sur le site.
// Fonction pure du temps : window.seek(t) peint l'image t. 120 bpm, 0,5 s par temps (u), 120 temps = 60 s.
// Personnages en pied : body.js (+ têtes chars.js). Plan : docs/shotlist.md.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';
import { drawFull, POSE } from './body.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3', red: '#c0392b', wood: '#c98d5a', woodD: '#a8703f' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

const HITS = [
  [0, 'ouverture', 'impact'],
  [2, 'main cheveux', 'tick'],
  [3, 'calendrier', 'thud'],
  [5, 'pas de tresseuse', 'pop', { pitch: 'E5' }],
  [7, 'haussement', 'pop', { pitch: 'A5' }],
  [11, 'pas', 'tick'], [12, 'pas', 'tick'], [13, 'pas', 'tick'],
  [14, 'prend le téléphone', 'blip', { pitch: 'A6' }],
  [15.5, 'idée', 'bell', { pitch: 'E6' }],
  [17, 'adresse', 'pop', { pitch: 'C#7' }],
  [19.4, 'zoom', 'whoosh', { len: 0.4, from: 500, to: 2600 }],
  [20, 'site', 'impact'],
  [23, 'Douala tapé', 'type', { len: 0.6, n: 6 }],
  [25, 'Douala ok', 'bell', { pitch: 'A6' }],
  [28, 'fiche', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [30, 'prix', 'tick'],
  [34, 'profil Aïcha', 'thud'],
  [43.4, 'touche WhatsApp', 'blip', { pitch: 'A6' }],
  [44.8, 'message prêt', 'pop', { pitch: 'C#7' }],
  [48, 'salon', 'impact'],
  [49, 'vibre', 'tick'], [49.5, 'vibre', 'tick'],
  [49.2, 'notification', 'pop', { pitch: 'E6' }],
  [51, 'prend le téléphone', 'blip', { pitch: 'A6' }],
  [53, 'saut', 'bell', { pitch: 'E6' }],
  [58, 'chat 1', 'pop', { pitch: 'E6' }],
  [62, 'chat 2', 'pop', { pitch: 'A5' }],
  [66, 'chat 3', 'pop', { pitch: 'E6' }],
  [70, 'chat 4', 'pop', { pitch: 'A5' }],
  [72.4, 'transition', 'whoosh', { len: 0.4, from: 600, to: 3000 }],
  [74, 'samedi', 'impact'],
  [76.5, 'moto', 'whoosh', { len: 1.0, from: 300, to: 1400 }],
  [80, 'coucou', 'bell', { pitch: 'A6' }],
  [84, 'au salon', 'impact'],
  [88, 'tic', 'tick'], [90, 'tac', 'tick'], [92, 'tic', 'tick'], [94, 'tac', 'tick'],
  [97, 'résultat', 'bell', { pitch: 'A6' }],
  [100.5, 'saut', 'pop', { pitch: 'E6' }],
  [101.5, 'saut', 'pop', { pitch: 'A6' }],
  [104.5, 'paiement', 'coins'],
  [110, 'fin logo', 'impact'],
  [110.25, 'adresse', 'type', { len: 0.8, n: 9 }],
  [113, 'gratuit', 'bell', { pitch: 'E6' }],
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
function tag(ctx, u) { text(ctx, 'Histoire illustrée', W - 40, H - 120, font(28, 500, UI), 'rgba(19,40,29,.55)', 'right'); }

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
function street(ctx, u, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, 1300); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, C.cream);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(820, 520, 110, 0, M.TAU); ctx.fillStyle = '#ffb627'; ctx.fill();
  // immeubles (parallaxe)
  const B = [['#e0a96d', 210, 420], ['#8fb59a', 180, 520], ['#d77a55', 240, 380], ['#cfc7a6', 200, 470], ['#7aa0b8', 230, 410], ['#e0a96d', 190, 500], ['#8fb59a', 220, 440]];
  let x = -cam * 0.4 - 60;
  B.forEach(([c, w, h], i) => {
    const top = 1450 - h;
    ctx.fillStyle = c; ctx.fillRect(x, top, w - 14, h);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let r = 0; r < Math.floor(h / 110); r++) for (let k = 0; k < 2; k++) ctx.fillRect(x + 30 + k * (w / 2 - 10), top + 40 + r * 100, 50, 56);
    x += w;
  });
  // palmiers
  for (const px of [150, 700, 1250]) {
    const X = px - cam * 0.8;
    ctx.fillStyle = '#8a5a35'; ctx.save(); ctx.translate(X, 1460); ctx.rotate(0.05);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(20, -300, 0, -560); ctx.lineTo(16, -560); ctx.quadraticCurveTo(40, -300, 14, 0); ctx.fill();
    ctx.translate(8, -560);
    for (let i = 0; i < 7; i++) { ctx.save(); ctx.rotate(-Math.PI / 2 + (i - 3) * 0.5 + 0.06 * Math.sin(u * 1.5 + i)); ctx.fillStyle = i % 2 ? '#2f7d45' : '#3f9a55'; ctx.beginPath(); ctx.ellipse(110, 0, 120, 22, 0.25, 0, M.TAU); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  // trottoir + route
  ctx.fillStyle = '#d8cbb0'; ctx.fillRect(0, 1450, W, 220);
  ctx.fillStyle = '#b9ab8e'; ctx.fillRect(0, 1450, W, 10);
  ctx.fillStyle = '#4a4a48'; ctx.fillRect(0, 1670, W, H - 1670);
  ctx.fillStyle = C.gold; for (let i = -1; i < 8; i++) ctx.fillRect(((i * 200 - cam * 1.1) % 1600 + 1600) % 1600 - 200, 1780, 110, 14);
}
function shop(ctx, x) {
  // devanture du salon d'Aïcha
  ctx.fillStyle = C.green; ctx.fillRect(x, 860, 420, 600);
  ctx.fillStyle = C.gold; ctx.fillRect(x - 20, 790, 460, 110);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, 900, 460, 26); ctx.clip(); braid(ctx, 900, 26, C.gold, C.deep, 0); ctx.restore();
  text(ctx, 'Aïcha Tresses', x + 210, 866, font(58, 800, DISPLAY), C.ink, 'center', -1);
  ctx.fillStyle = '#d4e6ee'; ctx.fillRect(x + 40, 1080, 140, 380);
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x + 230, 1100, 150, 360);
}
function moto(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 14; ctx.strokeStyle = '#222';
  for (const wx of [-90, 90]) { ctx.beginPath(); ctx.arc(wx, 0, 48, 0, M.TAU); ctx.stroke(); }
  ctx.fillStyle = C.red; rrect(ctx, -110, -90, 220, 60, 24); ctx.fill();
  ctx.fillStyle = '#222'; ctx.fillRect(70, -150, 14, 70);
  // conducteur (silhouette)
  ctx.fillStyle = '#3b2a20'; rrect(ctx, -40, -250, 70, 170, 30); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -290, 42, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- A : chambre, Noël approche  (u 0..10)
function sA(ctx, u) {
  bedroom(ctx, u);
  calendar(ctx, 800, 640, springU(u, 3, SPRING.bouncy), 0.06 + 0.05 * wobble(u * 0.5 - 1.5, 2, 4));
  phoneObj(ctx, 920, 1230, 0.2);
  const ent = springU(u, -0.4, SPRING.bouncy);
  const shrug = E.inOutCubic(prog(u, 6.6, 7.2)) * (1 - E.inOutCubic(prog(u, 8.6, 9.2)));
  const pose = mixPose(mixPose(POSE.rest, POSE.hair, prog(u, 1.4, 2)), { armL: [1.2, -0.2], armR: [1.2, -0.2] }, shrug);
  full(ctx, 'mireille', lerp(-300, 380, clamp(ent, 0, 1.05)), 720, 0.88, {
    hair: 'defait', ...pose, brow: -1, mouth: u > 4 ? 'worry' : 'flat', lookX: u > 3.2 && u < 6.5 ? 0.9 : 0, lookY: u > 3.2 && u < 6.5 ? -0.2 : 0,
    blink: blinkAt(u, 3), breathe: Math.sin(u * 1.5), tilt: 0.1 * shrug + 0.04 * Math.sin(u * 2),
    walk: u * Math.PI, walkAmt: 1 - clamp(ent),
  });
  caption(ctx, ['Noël dans 3 jours…', 'et *pas de tresseuse* !'], S.y + 20, u, 4.8);
  tag(ctx, u);
}

// ---------------------------------------------------------------- B : elle prend son téléphone, idée  (u 10..20)
function sB(ctx, u) {
  bedroom(ctx, u);
  calendar(ctx, 800, 640, 1, 0.06);
  const wp = E.inOutCubic(prog(u, 10.2, 13.8));
  const walking = u > 10.2 && u < 13.8;
  const take = prog(u, 13.8, 14.4);
  if (take < 0.5) phoneObj(ctx, 920, 1230, 0.2);
  const pose = mixPose(POSE.rest, POSE.phoneUp, E.outCubic(take));
  const x = lerp(380, 640, wp);
  const k = springU(u, 15.5, SPRING.bouncy);
  full(ctx, 'mireille', x, 720, 0.88, {
    hair: 'defait', ...pose, holdR: take > 0.5 ? 'phone' : null,
    brow: u > 15.5 ? 1 : -1, mouth: u > 15.5 ? (u > 16.5 ? 'grin' : 'o') : 'flat', happy: u > 16.8 ? 1 : 0,
    lookY: take > 0.5 ? 0.6 : 0, lookX: walking ? 0.6 : 0,
    blink: blinkAt(u, 5), breathe: Math.sin(u * 1.5), jump: 0.25 * bump(u, 16.2, 0.5),
    walk: u * Math.PI, walkAmt: walking ? 1 : 0, lean: walking ? 0.03 : 0,
  });
  bulb(ctx, x + 150, 360, clamp(k, 0, 1.15));
  caption(ctx, ['Et si je cherchais', '*en ligne* ?'], S.y + 20, u, 15.6, { bg: C.green });
  // adresse qui jaillit
  const ak = springU(u, 17, SPRING.bouncy);
  if (ak > 0) {
    const url = 'tresseuses237.com', us = 88;
    ctx.save(); ctx.translate(W / 2, 1450); ctx.rotate(-0.04); ctx.scale(clamp(ak, 0, 1.2), clamp(ak, 0, 1.2));
    const L = layout(ctx, url, font(us, 800, DISPLAY), -0.02 * us);
    card(ctx, -L.width / 2 - 30, -us * 0.9, L.width + 60, us * 1.25, 26, C.gold);
    text(ctx, url, 0, 0, font(us, 800, DISPLAY), C.ink, 'center', -0.02 * us);
    ctx.restore();
  }
  tag(ctx, u);
  const q = E.inCubic(prog(u, 19.4, 20));
  if (q > 0) { ctx.beginPath(); ctx.arc(x, 900, q * 1500, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- E : chez Aïcha, la notification  (u 48..58)
function sE(ctx, u, IMG) {
  salon(ctx, u);
  const vib = 10 * (M.ring(u * 0.5 - 24.5, 9, 9) + M.ring(u * 0.5 - 24.75, 9, 9));
  const take = prog(u, 51, 51.6);
  if (take < 0.5) phoneObj(ctx, 960 + vib, 950, 0);
  const ent = springU(u, 47.8, SPRING.bouncy);
  const pose = take > 0 ? mixPose(POSE.hips, POSE.phone, E.outCubic(take)) : POSE.hips;
  const jumping = bump(u, 53.3, 0.55);
  const P2 = jumping > 0.05 ? mixPose(POSE.phone, { armL: [2.4, -0.3], armR: POSE.phone.armR }, jumping) : pose;
  full(ctx, 'aicha', lerp(W + 300, 520, clamp(ent, 0, 1.05)), 720, 0.88, {
    ...P2, holdR: take > 0.5 ? 'phone' : null,
    brow: u > 49.2 ? 1 : 0, mouth: u > 52 ? 'grin' : u > 49.2 ? 'o' : 'smile', happy: u > 52.3 ? 1 : 0,
    lookX: u > 49.2 && u < 51 ? 0.9 : 0, lookY: take > 0.5 ? 0.5 : 0,
    blink: blinkAt(u, 9), breathe: Math.sin(u * 1.5), jump: 0.3 * jumping,
    walk: u * Math.PI, walkAmt: 1 - clamp(ent),
  });
  const k = springU(u, 49.2, SPRING.bouncy), out = E.inCubic(prog(u, 54.5, 55.2));
  const nw = 900;
  if (out < 1) notif(ctx, IMG, (W - nw) / 2 + vib, lerp(-260, S.y + 180, clamp(k, 0, 1.2)) - out * 700, nw, 'Une cliente veut vous écrire !', 'Elle a touché « WhatsApp » sur votre profil.');
  caption(ctx, ['Chez *Aïcha*, la tresseuse…'], S.y + 10, u, 48.2, { bg: C.green });
  tag(ctx, u);
  const w = E.inOutCubic(prog(u, 57.3, 58));
  if (w > 0) { const top = lerp(H, -140, w); ctx.fillStyle = C.green; ctx.fillRect(0, top + 120, W, H); braid(ctx, top, 120, C.gold, C.green, u * 30); }
}

// ---------------------------------------------------------------- G : samedi, dans la rue  (u 74..84)
function sG(ctx, u) {
  ctx.save(); shake(ctx, u, 74, 8);
  const cam = lerp(0, 260, E.inOutCubic(prog(u, 74, 82)));
  street(ctx, u, cam);
  const sx = 1180 - cam;
  shop(ctx, sx - 420);
  // Aïcha à la porte, qui salue
  const ak = prog(u, 78.5, 79.3);
  full(ctx, 'aicha', sx - 120, 990, 0.42, { ...(u > 79.3 ? POSE.wave(u * 0.5) : POSE.rest), mouth: u > 80 ? 'grin' : 'smile', happy: u > 80 ? 1 : 0, blink: blinkAt(u, 31), lookX: -0.6 });
  // Mireille marche (pas sur le temps)
  const wp = prog(u, 74, 81.5);
  const mx = lerp(-120, sx - 380, E.outCubic(wp));
  const walking = u < 81.5;
  full(ctx, 'mireille', mx, 1060, 0.5, {
    hair: 'defait', ...(u > 81.8 ? POSE.wave(u * 0.5 + 0.3) : POSE.rest), mouth: u > 80 ? 'grin' : 'smile', happy: u > 81 ? 1 : 0,
    blink: blinkAt(u, 33), lookX: 0.7, walk: u * Math.PI, walkAmt: walking ? 1 : 0, lean: walking ? 0.04 : 0,
  });
  // moto qui passe
  const mp = prog(u, 76, 79.5);
  if (mp > 0 && mp < 1) moto(ctx, lerp(-300, W + 300, mp), 1770);
  caption(ctx, ['*Samedi*, 10 h,', 'à Bonamoussadi'], S.y + 20, u, 74.3, { bg: C.ink });
  tag(ctx, u);
  ctx.restore();
}

// ---------------------------------------------------------------- H : la séance de tresses  (u 84..100)
function sH(ctx, u) {
  ctx.save(); shake(ctx, u, 84, 8);
  salon(ctx, u);
  const p = E.inOutCubic(prog(u, 87, 97));
  // Aïcha debout derrière, tresse
  full(ctx, 'aicha', W / 2 + 170, 400, 0.8, { ...POSE.braid(u * 0.5), happy: 1, mouth: 'smile', lookY: 0.9, blink: blinkAt(u, 19), sway: 0.08 * Math.sin(u) });
  // chaise
  ctx.fillStyle = C.ink; rrect(ctx, W / 2 - 200, 1330, 400, 50, 20); ctx.fill(); ctx.fillRect(W / 2 - 14, 1380, 28, 220); ctx.fillRect(W / 2 - 150, 1590, 300, 22);
  // Mireille assise : l'afro devient knotless
  const MP = { sit: true, ...POSE.rest, mouth: 'smile', blink: blinkAt(u, 21), lookY: -0.2, happy: u > 96 ? 1 : 0 };
  // fondu sans transparence du corps : la coiffure du dessous est opaque, celle du dessus se fond
  const mA = { ...MP, hair: 'defait' }, mB = { ...MP, hair: 'knotless', sway: 0.06 * Math.sin(u) };
  const [under, over, a] = p < 0.5 ? [mA, mB, 2 * p] : [mB, mA, 2 - 2 * p];
  full(ctx, 'mireille', W / 2, 860, 0.8, under);
  if (a > 0) { ctx.save(); ctx.globalAlpha = a; full(ctx, 'mireille', W / 2, 860, 0.8, over); ctx.restore(); }
  // horloge en accéléré
  const cx = W - 160, cy = 620, r = 80;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke();
  const hrs = 10 + 4 * prog(u, 85, 97);
  for (const [len, ang, lw] of [[44, (hrs / 12) * M.TAU, 10], [64, (hrs % 1) * M.TAU, 6]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); ctx.restore();
  }
  caption(ctx, ['Aïcha lui fait', 'des *knotless*…'], 1640, u, 84.3, { bg: C.green });
  const sp = prog(u, 97, 99.5);
  if (sp > 0 && sp < 1) for (let i = 0; i < 10; i++) {
    const a = i / 10 * M.TAU, d = 280 + 220 * sp, x = W / 2 + Math.cos(a) * d, y = 900 + Math.sin(a) * d * 0.8;
    ctx.save(); ctx.globalAlpha = 1 - sp; ctx.translate(x, y); ctx.rotate(sp * 3); ctx.fillStyle = C.gold;
    ctx.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? 8 : 26, aa = j * Math.PI / 4; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.fill(); ctx.restore();
  }
  tag(ctx, u);
  ctx.restore();
}

// ---------------------------------------------------------------- I : ravie, elle paie directement  (u 100..110)
function sI(ctx, u) {
  salon(ctx, u);
  const j = bump(u, 100.7, 0.5) + bump(u, 101.7, 0.5);
  const give = E.outCubic(prog(u, 103.6, 104.4)) * (1 - E.inCubic(prog(u, 106.5, 107)));
  const wave = u > 107.2;
  const mPose = wave ? POSE.wave(u * 0.5) : give > 0 ? mixPose(POSE.joy, POSE.give, give) : mixPose(POSE.rest, POSE.joy, clamp(prog(u, 100, 100.4)));
  const aPose = wave ? POSE.wave(u * 0.5 + 0.4) : mixPose(POSE.hips, { armL: [1.15, 0.25], armR: [0.12, 0.1] }, give);
  full(ctx, 'aicha', 770, 760, 0.8, { ...aPose, happy: 1, mouth: talkAt(u, 104.6, 106) > 0 ? 'talk' : 'grin', talk: talkAt(u, 104.6, 106), blink: blinkAt(u, 23), lookX: -0.7, holdL: give > 0.9 && u > 104.6 ? 'billet' : null });
  full(ctx, 'mireille', 310, 760, 0.8, {
    hair: 'knotless', ...mPose, holdR: give > 0.5 && u < 104.6 ? 'billet' : null,
    happy: 1, mouth: 'grin', blush: 1, jump: 0.45 * j, lookX: give > 0 ? 0.7 : 0, blink: blinkAt(u, 25),
    sway: 0.18 * wobble(u * 0.5 - 51, 1.2, 1.5),
  });
  caption(ctx, ['Ravie, elle paie', '*directement* Aïcha'], S.y + 20, u, 103.2, { bg: C.green });
  rise(ctx, 'Espèces ou Mobile Money, entre elles.', W / 2, 1720, font(44, 600, UI), C.ink, u, 104.8, 0.6, 'center');
  tag(ctx, u);
  const q = E.inCubic(prog(u, 109.4, 110));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill(); }
}

function s3(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 12, 14);
  fill(ctx, C.gold);
  braid(ctx, H - 90, 90, C.green, C.gold, u * 26);
  caption(ctx, ['Elle choisit *Douala*'], S.y + 10, u, 12.3, { bg: C.green });
  caption(ctx, ['… et voit les *styles* et les *prix*'], S.y + 10, u, 19.6, { bg: C.ink });
  const pk = springU(u, 11.8, SPRING.snappy);
  const pw = 760, ph = 1130, px = (W - pw) / 2, py = lerp(H + 100, S.y + 170, clamp(pk, 0, 1.1));
  phoneFrame(ctx, px, py, pw, ph, (c, x, y, w, h) => {
    const scroll = E.inOutCubic(prog(u, 19.5, 21)) * 520;
    let yy = y + 40 - scroll;
    yy += siteHeader(c, IMG, x, yy, w) + 20;
    const v = IMG.ville;
    if (v) {
      const vw = w - 20, vh = vw * v.height / v.width, vx = x + 10, sx = vw / v.width;
      c.drawImage(v, vx, yy, vw, vh);
      const bx = vx + 50 * sx, by = yy + 76 * sx, bw = 1070 * sx, bh = 130 * sx;
      const tp = prog(u, 15, 15.6);
      if (tp > 0) {
        c.fillStyle = C.white; c.fillRect(bx + 20 * sx, by + 12 * sx, 820 * sx, bh - 24 * sx);
        text(c, 'Douala'.slice(0, Math.ceil(tp * 6)), bx + 50 * sx, by + 84 * sx, font(58 * sx, 500, UI), C.ink);
        const ok = prog(u, 16.8, 17.1);
        if (ok > 0) { c.save(); c.lineWidth = 5; c.strokeStyle = C.green; c.globalAlpha = ok; rrect(c, bx, by, bw, bh, 20 * sx); c.stroke(); c.restore(); }
      }
      const fin = E.outCubic(prog(u, 14, 14.8)), fout = E.inCubic(prog(u, 15.3, 16));
      if (fin > 0 && fout < 1) finger(c, bx + bw * 0.7 + lerp(200, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(300, 0, fin) + 300 * fout, 0.8);
      yy += vh + 10;
    }
    const f = IMG.fiche;
    if (f) {
      const fw = w - 40, fh = fw * f.height / f.width;
      const fk = springU(u, 19.8, SPRING.snappy);
      c.save(); c.globalAlpha = clamp(fk); c.drawImage(f, x + 20, yy + (1 - clamp(fk)) * 120, fw, fh); c.restore();
      const hp = E.outCubic(prog(u, 22, 22.6)), sx = fw / f.width;
      if (hp > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = C.gold; rrect(c, x + 20 + 40 * sx, yy + 466 * sx, 490 * sx * hp, 78 * sx, 12); c.fill(); c.restore(); }
    }
  });
  const q = E.inCubic(prog(u, 25.4, 26));
  if (q > 0) { ctx.fillStyle = C.green; ctx.fillRect(W * (1 - q), 0, W * q + 2, H); }
  ctx.restore();
}


function s4(ctx, u, IMG) {
  fill(ctx, C.green);
  braid(ctx, H - 90, 90, C.gold, C.green, u * 26);
  caption(ctx, ['Elle trouve *Aïcha*'], S.y + 10, u, 26.3, { bg: C.deep });
  caption(ctx, ['Elle lui écrit sur *WhatsApp*'], S.y + 10, u, 36.3, { bg: C.ink });
  const pw = 760, ph = 1130, px = (W - pw) / 2, py = S.y + 170;
  const ek = E.outCubic(prog(u, 25.8, 26.5));
  phoneFrame(ctx, lerp(W + 50, px, ek), py, pw, ph, (c, x, y, w, h) => {
    let yy = y + 40;
    yy += siteHeader(c, IMG, x, yy, w) + 10;
    const p = IMG.profil; if (!p) return;
    const iw = w - 10, sx = iw / p.width, ih = p.height * sx;
    c.drawImage(p, x + 5, yy, iw, ih);
    // prix des styles du profil d'exemple, écrits comme sur le site
    const by = yy + 568 * sx, bx = x + 5 + 99 * sx, bw = 542 * sx, bh = 122 * sx;   // bouton « Écrire sur WhatsApp » (≈ y 1790 + 668)
    const zp = bump(u, 39.05, 0.35);
    if (zp > 0) { c.save(); c.fillStyle = `rgba(242,178,48,${0.45 * zp})`; rrect(c, bx, by, bw, bh, 18); c.fill(); c.restore(); }
    const rp = prog(u, 39.05, 40.2);
    if (rp > 0 && rp < 1) { c.save(); c.globalAlpha = 1 - rp; c.lineWidth = 8; c.strokeStyle = C.gold; const g = 6 + rp * 40; rrect(c, bx - g, by - g, bw + 2 * g, bh + 2 * g, 18 + g); c.stroke(); c.restore(); }
    const fin = E.outCubic(prog(u, 38.2, 39)), fout = E.inCubic(prog(u, 39.5, 40.2));
    if (fin > 0 && fout < 1) finger(c, bx + bw * 0.6 + lerp(200, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(300, 0, fin) + 300 * fout, 0.8);
    // le vrai message prérempli par le site
    const mk = springU(u, 39.9, SPRING.bouncy);
    bubble(c, ['Bonjour Aïcha Tresses, je vous', 'ai trouvée sur Tresseuses du', 'Cameroun. Je voudrais me', 'faire tresser.'], x + 40, by + bh + 60, w - 80, true, mk, 38);
  });
  // vignette de Mireille qui regarde, en bas à gauche
  const mk = springU(u, 27, SPRING.bouncy);
  if (false && mk > 0) {
    ctx.save(); ctx.beginPath(); ctx.arc(W - 125, 800, 105 * clamp(mk, 0, 1.1), 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, drawMireille, W - 125, 838, 0.42, { hair: 'defait', mouth: u > 30 ? 'smile' : 'o', brow: 1, happy: u > 40 ? 1 : 0, blink: blinkAt(u, 7) });
    ctx.restore();
    ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(W - 125, 800, 105 * clamp(mk, 0, 1.1), 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  const q = E.inCubic(prog(u, 43.4, 44));
  if (q > 0) { ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H * q); }
}


function s6(ctx, u, IMG) {
  fill(ctx, '#efe7da');
  // en-tête de discussion
  ctx.fillStyle = C.green; ctx.fillRect(0, 0, W, S.y + 150);
  ctx.save(); ctx.beginPath(); ctx.arc(150, S.y + 70, 62, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
  person(ctx, drawAicha, 150, S.y + 110, 0.32, { mouth: 'smile', blink: blinkAt(u, 11) }); ctx.restore();
  text(ctx, 'Aïcha Tresses', 240, S.y + 66, font(52, 800, DISPLAY), C.white);
  text(ctx, 'en ligne', 240, S.y + 116, font(36, 500, UI), C.mute);
  const msgs = [
    [50, true, ['Vous faites les knotless ?', "C'est combien ?"]],
    [53, false, ['Oui ! 15 000 F,', 'mèches comprises.']],
    [56, true, ['Samedi 10 h, ça vous va ?']],
    [59, false, ['Parfait, à samedi', 'à Bonamoussadi !']],
  ];
  let y = S.y + 230;
  const bw = 720;
  msgs.forEach(([u0, me, lines]) => {
    const k = springU(u, u0, SPRING.bouncy);
    if (k <= 0) return;
    const h = bubble(ctx, lines, me ? W - 60 - bw : 60, y, bw, me, k, 50);
    y += h + 34;
  });
  // les deux visages en bas qui réagissent
  const mt = talkAt(u, 50, 52) + talkAt(u, 56, 58), at = talkAt(u, 53, 55) + talkAt(u, 59, 61);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y + 10, W, H); ctx.clip();
  person(ctx, drawMireille, 290, Math.max(y + 330, 1380), 0.8, { hair: 'defait', mouth: mt > 0 ? 'talk' : u > 59.5 ? 'grin' : 'smile', talk: mt, happy: u > 59.5 ? 1 : 0, blink: blinkAt(u, 13), lookX: 0.6 });
  person(ctx, drawAicha, 800, Math.max(y + 330, 1380), 0.8, { mouth: at > 0 ? 'talk' : 'smile', talk: at, happy: u > 60 ? 1 : 0, blink: blinkAt(u, 17), lookX: -0.6 });
  ctx.restore();
  const w = E.inOutCubic(prog(u, 61.3, 62));
  if (w > 0) { const top = lerp(H, -140, w); ctx.fillStyle = C.green; ctx.fillRect(0, top + 120, W, H); braid(ctx, top, 120, C.gold, C.green, u * 30); }
}


function rise(ctx, str, x, base, f, color, u, u0, dur = 0.6, align = 'left') {
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, base - 200, W, 240); ctx.clip();
  text(ctx, str, x, base + (1 - p) * 120, f, color, align);
  ctx.restore();
}


function s9(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 82, 14);
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  const lk = springU(u, 81.6, SPRING.bouncy);
  if (IMG.logo && lk > 0) {
    const s = 230 * lk, lx = W / 2, ly = S.y + 260;
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, s / 2 + 12, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.restore();
    ctx.drawImage(IMG.logo, lx - s / 2, ly - s / 2, s, s);
  }
  rise(ctx, 'Tresseuses du Cameroun', W / 2, S.y + 470, font(60, 800, DISPLAY), C.white, u, 82.0, 0.6, 'center');
  const url = 'tresseuses237.com';
  const us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 140, -0.02);
  const f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us);
  const ux = (W - L.width) / 2, uy = S.y + 700;
  card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  const shown = Math.floor(prog(u, 81.8, 83.4) * url.length + 1.0001);
  L.glyphs.forEach((g, j) => {
    if (j >= shown) return;
    const p = E.outBack(prog(u, 81.8 + j * 0.094, 81.8 + j * 0.094 + 0.35), 2);
    glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p);
  });
  const ck = springU(u, 84.9, SPRING.bouncy);
  if (ck > 0) {
    text(ctx, 'Gratuit pour les clientes', W / 2, uy + 180, font(fitSize(ctx, 'Gratuit pour les clientes', 800, DISPLAY, S.w, 72) * ck, 800, DISPLAY), C.white, 'center');
    text(ctx, 'Tresseuses : inscription gratuite', W / 2, uy + 260, font(48 * ck, 600, UI), C.mute, 'center');
  }
  text(ctx, 'Personnages fictifs', W / 2, H - 170, font(28, 500, UI), 'rgba(207,227,214,.7)', 'center');
  // petits portraits des deux héroïnes
  const pk = springU(u, 85.6, SPRING.bouncy);
  if (false && pk > 0) for (const [fn, x, P] of [[drawMireille, W / 2 - 150, { hair: 'knotless', happy: 1, mouth: 'grin' }], [drawAicha, W / 2 + 150, { happy: 1, mouth: 'grin' }]]) {
    const cy = uy + 420, r = 110 * clamp(pk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, fn, x, cy + 40, 0.42, { ...P, blink: blinkAt(u, 29) }); ctx.restore();
    ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  
  ctx.restore();
}


// ---------------------------------------------------------------- montage
// Les scènes du site (C, D), la discussion (F) et la fin (J) reprennent le code de tiktok-histoire avec le temps décalé.
M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 600, UI), font(40, 500, UI)],
  images: { ville: 'assets/shots/ville.png', fiche: 'assets/shots/fiche.png', profil: 'assets/shots/profil.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 10) sA(ctx, u);
    else if (u < 20) sB(ctx, u);
    else if (u < 34) s3(ctx, u - 8, IMG);
    else if (u < 48) s4(ctx, 26 + (u - 34) * 18 / 14, IMG);
    else if (u < 58) sE(ctx, u, IMG);
    else if (u < 74) s6(ctx, 50 + (u - 58) * 12 / 16, IMG);
    else if (u < 84) sG(ctx, u);
    else if (u < 100) sH(ctx, u);
    else if (u < 110) sI(ctx, u);
    else s9(ctx, u - 28, IMG);
  },
});
