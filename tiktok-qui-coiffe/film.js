// Tresseuses du Cameroun — TikTok « Qui coiffe la tresseuse ? » (épisode 9 du dessin animé, Nouvel An).
// 31 décembre : Josiane coiffe tout le monde, puis enlève son foulard… personne ne l'a coiffée ! Elle cherche une tresseuse
// sur le site (vrais écrans, mode démo), trouve sa voisine Aïcha et arrive à temps au réveillon.
// Fonction pure du temps : window.seek(t) peint l'image t. 0,5 s par temps (u), 120 temps = 60 s. Plan : docs/shotlist.md.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';
import { drawClarisse } from './persos.js';
import { drawJosiane } from './josiane.js';
import { drawFull, POSE } from './body.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3', red: '#c0392b', wood: '#c98d5a', woodD: '#a8703f', rose: '#e2558f', orange: '#e07a2b', violet: '#6b2d8f' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

const HITS = []; // version sans son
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

// ---------------------------------------------------------------- outils de l'épisode 8
function calJour(ctx, x, y, k, rot, jour, sous) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  card(ctx, -120, -140, 240, 290, 22, C.white); ctx.shadowColor = 'transparent';
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.roundRect(-120, -140, 240, 76, [22, 22, 0, 0]); ctx.fill();
  text(ctx, 'DÉC', 0, -84, font(46, 800, DISPLAY), C.white, 'center');
  text(ctx, jour, 0, 60, font(140, 800, DISPLAY), C.ink, 'center', -4);
  text(ctx, sous, 0, 122, font(30, 700, UI), C.red, 'center');
  ctx.restore();
}
// gerbe de feu d'artifice : fusée puis étincelles qui retombent
function feu(ctx, x, y, R, u, u0, col) {
  const m = prog(u, u0 - 1, u0);
  if (m > 0 && m < 1) { ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; const yy = lerp(y + 700, y, E.outCubic(m)); ctx.beginPath(); ctx.moveTo(x, yy + 70 * (1 - m)); ctx.lineTo(x, yy); ctx.stroke(); ctx.restore(); }
  const p = prog(u, u0, u0 + 3.2);
  if (p <= 0 || p >= 1) return;
  const d = E.outQuint(p);
  ctx.save(); ctx.globalAlpha = Math.min(1, 1.6 * (1 - p)); ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * M.TAU, r = R * d * (i % 2 ? 1 : 0.68), dy = 120 * p * p;
    const c = Math.cos(a), s = Math.sin(a);
    ctx.strokeStyle = i % 2 ? col : '#fff3c4'; ctx.lineWidth = lerp(13, 5, p);
    ctx.beginPath(); ctx.moveTo(x + c * r * lerp(0.35, 0.85, p), y + s * r * lerp(0.35, 0.85, p) + dy * 0.8); ctx.lineTo(x + c * r, y + s * r + dy); ctx.stroke();
  }
  ctx.restore();
}
const FEUX = ['#f2b230', '#ff6b5e', '#6fd08c', '#7cc6ee', '#ff9ad0'];
function feux(ctx, u, u0, u1, ymin = 330, ymax = 800) {
  for (let i = 0; u0 + i * 0.75 < u1; i++) feu(ctx, 110 + hash01(i, 71) * (W - 220), lerp(ymin, ymax, hash01(i, 73)), 170 + 110 * hash01(i, 79), u, u0 + i * 0.75, FEUX[i % 5]);
}
// la terrasse du 31 : nuit, lumières de la ville, fanions et ballons
function terrasse(ctx, u, reve) {
  const g = ctx.createLinearGradient(0, 0, 0, 1500);
  if (reve) { g.addColorStop(0, '#2a1140'); g.addColorStop(1, '#6b2d5f'); } else { g.addColorStop(0, '#0b1a3a'); g.addColorStop(1, '#274a7c'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(u * 2 + i); ctx.beginPath(); ctx.arc(hash01(i, 3) * W, hash01(i, 5) * 1000, 4, 0, M.TAU); ctx.fillStyle = '#fff6c8'; ctx.fill(); }
  ctx.globalAlpha = 1;
  // collines et immeubles
  ctx.fillStyle = reve ? '#3f1a45' : '#16305a'; ctx.beginPath(); ctx.moveTo(0, 1240); ctx.quadraticCurveTo(270, 1060, 560, 1200); ctx.quadraticCurveTo(820, 1050, W, 1190); ctx.lineTo(W, 1500); ctx.lineTo(0, 1500); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const bh = 120 + hash01(i, 11) * 190, bx = i * 125 - 20;
    ctx.fillStyle = reve ? '#2c1236' : '#0e2142'; ctx.fillRect(bx, 1420 - bh, 104, bh);
    for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(bh / 50) - 1; b++) if (hash01(i * 9 + a, b + 2) > 0.4) { ctx.fillStyle = '#ffd98a'; ctx.fillRect(bx + 16 + a * 28, 1420 - bh + 20 + b * 46, 16, 22); }
  }
  // garde-corps et sol
  ctx.fillStyle = reve ? '#6e3f5c' : '#8a5a3c'; ctx.fillRect(0, 1400, W, 26); for (let i = 0; i < 14; i++) ctx.fillRect(i * 82 + 10, 1420, 14, 180);
  ctx.fillStyle = reve ? '#7d4a63' : '#c98d5a'; ctx.fillRect(0, 1590, W, H - 1590); ctx.fillStyle = reve ? '#6e3f5c' : '#a8703f'; ctx.fillRect(0, 1590, W, 14); ctx.fillRect(0, 1740, W, 4);
}
function fanions(ctx, u) {
  const fy = (x) => 455 + 50 * Math.sin(x / W * Math.PI);
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff3c4'; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, fy(x)); ctx.stroke();
  for (let i = 0; i < 12; i++) { const x = 20 + i * 90, y = fy(x + 30); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 62, y); ctx.lineTo(x + 31 + 5 * Math.sin(u * 2 + i), y + 66); ctx.closePath(); ctx.fillStyle = [C.gold, C.red, '#1f9a5a'][i % 3]; ctx.fill(); }
}
function confettis(ctx, u, u0) {
  if (u < u0) return;
  for (let i = 0; i < 70; i++) {
    const v = 150 + 130 * hash01(i, 21), y = -60 + ((u - u0) * v) - hash01(i, 25) * 900;
    if (y < -40 || y > H) continue;
    ctx.save(); ctx.translate(hash01(i, 27) * W + 40 * Math.sin(u * 1.5 + i), y); ctx.rotate(u * 2 + i); ctx.scale(1, Math.cos(u * 4 + i)); ctx.fillStyle = [C.gold, C.red, '#6fd08c', C.white, '#ff9ad0'][i % 5]; ctx.fillRect(-13, -8, 26, 16); ctx.restore();
  }
}
// chiffre géant du compte à rebours
function chiffre(ctx, str, u, u0, col = C.gold, y = 790) {
  const k = springU(u, u0, SPRING.snappy), o = 1 - E.inCubic(prog(u, u0 + 1, u0 + 1.3));
  if (k <= 0 || o <= 0) return;
  ctx.save(); ctx.globalAlpha = o; ctx.translate(W / 2, y - 150); ctx.scale(lerp(2.2, 1, clamp(k, 0, 1.1)), lerp(2.2, 1, clamp(k, 0, 1.1)));
  ctx.lineJoin = 'round'; ctx.lineWidth = 34; ctx.strokeStyle = C.ink; ctx.font = font(430, 800, DISPLAY); ctx.textAlign = 'center'; ctx.strokeText(str, 0, 150); ctx.fillStyle = col; ctx.fillText(str, 0, 150);
  ctx.restore();
}
// halo de rêve : bords mauves qui ondulent
function halo(ctx, u) {
  ctx.save(); ctx.fillStyle = 'rgba(226,190,255,.20)';
  for (let q = 0; q < 2; q++) {
    ctx.beginPath(); ctx.rect(0, 0, W, H);
    const n = 180; for (let i = 0; i <= n; i++) { const a = -i / n * M.TAU, r = 1 + 0.03 * Math.sin(a * 8 + u * 1.6 + q * 2); ctx.lineTo(W / 2 + Math.cos(a) * (610 - q * 70) * r, H / 2 + Math.sin(a) * (1040 - q * 70) * r); }
    ctx.closePath(); ctx.fill('evenodd');
  }
  ctx.restore();
}
function zzz(ctx, x, y, u, u0) {
  for (let i = 0; i < 4; i++) { const p = prog(u, u0 + i * 0.7, u0 + i * 0.7 + 2.4); if (p <= 0 || p >= 1) continue; ctx.save(); ctx.globalAlpha = Math.min(1, 3 * (1 - p)); ctx.translate(x + 120 * p + 20 * Math.sin(u * 3 + i), y - 260 * p); ctx.rotate(-0.15); text(ctx, 'Z', 0, 0, font(60 + 70 * p, 800, DISPLAY), C.violet, 'center'); ctx.restore(); }
}

// ---------------------------------------------------------------- outils de l'épisode 9
const josBuste = (c, P) => drawJosiane(c, { ...P, buste: true });
function horloge(ctx, x, y, r, h, k = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); clock(ctx, 0, 0, r, M.TAU * h); ctx.restore(); }
// salon d'Aïcha : murs verts, frise tressée, miroir, étagère (décor « salon ») et petite guirlande
function salonA(ctx, u) { salon(ctx, u); guirlande(ctx, u); }
function rideau(ctx, a) { nuit(ctx, a); }

// ---------------------------------------------------------------- A : Josiane coiffe tout le monde  (u 0..14)
function ngonoBuste(c, P) {
  c.beginPath(); c.moveTo(-190, 420); c.bezierCurveTo(-190, 250, -150, 200, -60, 190); c.lineTo(60, 190); c.bezierCurveTo(150, 200, 190, 250, 190, 420); c.closePath(); c.fillStyle = '#3b6fb6'; c.fill();
  drawClarisse(c, P);
}
const CLIENTES = [
  [0, 4.6, (c, P) => drawMireille(c, { ...P, top: '#17909a', topD: '#0f6d75' }), 'defait', 'knotless', 'Merci *Josiane* !'],
  [4.6, 9.2, ngonoBuste, 'defait', 'chignon', 'Tu es *la meilleure* !'],
  [9.2, 14, (c, P) => drawMireille(c, { ...P, top: '#e2558f', topD: '#c2407a' }), 'defait', 'knotless', '*Bonne année*, Josiane !'],
];
function sA(ctx, u) {
  const n = u < 4.6 ? 0 : u < 9.2 ? 1 : 2, [a, b, fn, h0, h1, mot] = CLIENTES[n], v = u - a, sw = a + 2;
  ctx.save(); for (const [t0] of CLIENTES) shake(ctx, u, t0 + 2, 9);
  salonJ(ctx, u);
  // la journée passe : l'horloge tourne de 8 h à 18 h
  const h = [8, 13, 18][n] - (n ? 5 * (1 - E.outCubic(prog(u, a, a + 1.2))) : 0);
  horloge(ctx, 300, 820, 120, h);
  calJour(ctx, 905, 1060, 0.85 * clamp(springU(u, 0.4, SPRING.bouncy), 0, 1.1), 0.04 * Math.sin(u), '31', 'Nouvel An !');
  const x = 500, Y = 1900, s = 0.85, fini = u > sw, fatigue = n === 2;
  stand(ctx, 'josiane', x, Y, s, { ...(fini ? mixPose(POSE.braid(u * 0.5), POSE.welcome, prog(u, sw, sw + 0.5)) : POSE.braid(u * 0.9)), hair: 'foulard', mouth: fatigue ? 'worry' : 'smile', happy: fini && !fatigue ? 1 : 0, brow: fatigue ? -1 : 0.4, blink: blinkAt(u, 43), lookY: fini ? 0 : 0.6, sway: u });
  chair(ctx, x, Y - 330 * s, s * 0.9, C.violet);
  const entre = n ? E.outBack(prog(u, a, a + 0.7), 1.2) : 1, sort = n < 2 ? E.inCubic(prog(u, b - 0.6, b)) : 0;
  person(ctx, fn, x + (1 - entre) * 900 - sort * 950, Y - 760 * s - 60 * Math.sin(Math.PI * clamp(n ? prog(u, a, a + 0.7) : 0)), s * 0.9, { hair: fini ? h1 : h0, outfit: 'maison', mouth: fini ? 'grin' : 'smile', happy: fini ? 1 : 0, blink: blinkAt(u, 31 + n), sway: 0.3 * Math.sin(u) });
  pouf(ctx, x, Y - 900 * s, u, sw - 0.3);
  if (fini) sparkles(ctx, x, 1130, u, sw, 10, 250);
  if (fatigue) sweat(ctx, x, 800, u, a + 0.6);
  ctx.restore();
  if (n === 0 && u < 2.3) caption(ctx, ['Qui coiffe', '*la tresseuse* ?'], S.y + 20, u, -1, { bg: C.red, hi: '#ffe08a', size: 104 });
  else if (u < sw + 0.3) caption(ctx, [[ '*8 h*, 1re cliente', '*13 h*, 5e cliente', '*18 h*, 9e cliente !'][n]], S.y + 60, u, a + 0.1, { bg: C.violet, hi: C.gold, size: 78 });
  if (u >= sw + 0.3) say(ctx, [mot], 600, S.y + 150, springU(u, sw + 0.3, SPRING.bouncy) * (n < 2 ? 1 - E.inCubic(prog(u, b - 0.5, b - 0.1)) : 1), x + 165, 930, { size: n === 2 ? 70 : 80, hi: C.red });
  wipeBraid(ctx, u, 13.2, 14);
}

// ---------------------------------------------------------------- B : « Et… moi ?! »  (u 14..30)
function sB(ctx, u) {
  ctx.save(); shake(ctx, u, 18, 18); shake(ctx, u, 26.6, 8);
  const z = lerp(1, 1.16, E.inOutCubic(prog(u, 17.4, 18.2))) ;
  ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
  salonJ(ctx, u); horloge(ctx, 300, 820, 120, 18.25);
  rideau(ctx, 0.2);
  const nu = u > 17.7, ng = u > 21 && u < 25.6, idee = u > 26.4;
  const ngx = lerp(1300, 860, E.outCubic(prog(u, 20.8, 21.8))) + 500 * E.inCubic(prog(u, 25, 25.8));
  const jx = lerp(540, 380, E.inOutCubic(prog(u, 20.4, 21.4))) + 160 * E.inOutCubic(prog(u, 25.2, 26));
  chair(ctx, 900, 1560, 0.72, C.violet);
  if (u > 20.8 && u < 25.8) stand(ctx, 'clarisse-mariage', ngx, 1860, 0.78, { ...POSE.hips, hair: 'chignon', mouth: talkAt(u, 21.8, 24.4) > 0 ? 'talk' : 'grin', talk: talkAt(u, 21.8, 24.4), brow: 1, lookX: -0.8, blink: blinkAt(u, 53), sway: 0.3 * Math.sin(u * 2), walk: u * Math.PI * 1.2, walkAmt: u < 21.8 || u > 25 ? 1 : 0 });
  const jt = talkAt(u, 18.4, 20) + talkAt(u, 27.4, 29);
  stand(ctx, 'josiane', jx, 1900, 0.85, {
    ...(u < 16.6 ? POSE.hips : u < 17.7 ? mixPose(POSE.hips, POSE.joy, prog(u, 16.6, 17.2)) : u < 20.6 ? mixPose(POSE.joy, { armL: [2.3, 0.9], armR: [2.3, 0.9] }, prog(u, 17.7, 18.2)) : ng ? POSE.think : idee ? POSE.phone : POSE.rest),
    holdR: idee ? 'phone' : null, hair: nu ? 'defait' : 'foulard', mouth: jt > 0 ? 'talk' : idee ? 'grin' : nu ? (ng ? 'worry' : 'o') : 'smile', talk: jt, brow: nu && !idee ? -1 : 0.8, happy: u < 16.6 ? 1 : 0, lookX: ng ? 0.8 : 0, lookY: idee && u < 27.4 ? 0.6 : 0, blink: u > 17.7 && u < 19.5 ? 0 : blinkAt(u, 43), sway: u, blush: nu && !idee ? 1 : 0 });
  pouf(ctx, jx, 700, u, 17.5);
  const fo = prog(u, 17.7, 19.2);
  if (fo > 0 && fo < 1) { ctx.save(); ctx.translate(lerp(540, 1180, fo), lerp(660, 300, fo) - 260 * Math.sin(fo * Math.PI)); ctx.rotate(fo * 7); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-60 + i * 60, 0, 60, 100, (i - 1) * 0.4, 0, M.TAU); ctx.fillStyle = i % 2 ? '#b85f1c' : C.orange; ctx.fill(); } ctx.restore(); }
  if (nu && u < 26) sweat(ctx, jx, 640, u, 18);
  if (idee) bulb(ctx, jx + 330, 880, 0.9 * clamp(springU(u, 26.5, SPRING.bouncy), 0, 1.15));
  ctx.restore();
  if (u < 17.6) caption(ctx, ['*18 h 15.* Enfin fini !'], S.y + 60, u, 14.3, { bg: C.violet, hi: C.gold, size: 80 });
  else if (u < 20.8) say(ctx, ['Et… *MOI* ?!'], W / 2, S.y + 30, springU(u, 18.1, SPRING.bouncy), 560, 480, { size: 130, hi: C.red });
  else if (u < 25.2) say(ctx, ['Josiane ! La fête', 'commence *à 21 h* !'], 620, S.y + 60, springU(u, 21.8, SPRING.bouncy), 850, 860, { size: 84, hi: C.red });
  else if (u > 26.4) { say(ctx, ['Moi aussi,', 'je *cherche une tresseuse* !'], W / 2, S.y + 10, springU(u, 26.9, SPRING.bouncy), 560, 520, { size: 72 }); }
  const q = E.inCubic(prog(u, 29.4, 30));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, 1200, q * 2300, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- C : le vrai site (mode démo)  (u 30..56)
const ETAPES = [
  ['k1', 30, ['On touche *Je cherche*'], [0.264, 0.314, 32.2]],
  ['k2', 34.2, ['On choisit *sa ville*']],
  ['k3', 38, ['Tiens… *ma voisine Aïcha* !'], [0.263, 0.334, 41]],
  ['k4', 42.8, ['On regarde *ses photos*…']],
  ['k5', 47, ['…et *ses prix*']],
  ['k6', 51.2, ['On lui écrit sur *WhatsApp* !'], [0.309, 0.449, 53.6]],
];
function sD(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 30, 12);
  fill(ctx, C.gold); braid(ctx, H - 90, 90, C.green, C.gold, u * 26);
  let k = 0; for (let i = 0; i < ETAPES.length; i++) if (u >= ETAPES[i][1]) k = i;
  const [, u0, cap] = ETAPES[k];
  caption(ctx, cap, S.y + 10, u, u0 + (k ? 0.1 : 0.3), { bg: k === 5 ? C.red : k % 2 ? C.ink : C.green, size: 64 });
  const pk = springU(u, 29.8, SPRING.snappy), pw = 760, ph = 1130, px = (W - pw) / 2, py = lerp(H + 100, S.y + 170, clamp(pk, 0, 1.1));
  phoneFrame(ctx, px, py, pw, ph, (c, x, y, w, h) => {
    for (const j of [k - 1, k]) {
      if (j < 0) continue;
      const [key, t0, , fing] = ETAPES[j], img = IMG[key];
      const sl = E.inOutCubic(prog(u, ETAPES[k][1] - 0.2, ETAPES[k][1] + 0.3)), dx = j === k ? (k ? (1 - sl) * w : 0) : -sl * w;
      if ((j < k && sl >= 1) || !img) continue;
      const z = j === k ? lerp(1, 1.06, E.inOutCubic(prog(u, t0 + 0.6, t0 + 3.6))) : 1, ih = w * img.height / img.width;
      c.save(); c.translate(x + dx + w / 2, y + 30); c.scale(z, z); c.drawImage(img, -w / 2, 0, w, ih); c.restore();
      if (fing && j === k) {
        const [fx, fy, tap] = fing, fin = E.outCubic(prog(u, tap - 1.3, tap - 0.2)), fout = E.inCubic(prog(u, tap + 0.5, tap + 1.1));
        if (fin > 0 && fout < 1) finger(c, x + dx + w / 2 + (fx * w - w / 2) * z + lerp(260, 0, fin) + 260 * fout, y + 30 + fy * ih * z + lerp(320, 0, fin) + 320 * fout, 0.8 * (1 - 0.15 * bump(u, tap, 0.25)));
      }
    }
  });
  medal(ctx, drawJosiane, W - 110, S.y + 300, 95 * clamp(springU(u, 31, SPRING.bouncy), 0, 1.1), { hair: 'defait', mouth: u > 38 && u < 42.8 ? 'o' : u > 42.8 ? 'grin' : 'smile', brow: 1, happy: u > 53.8 ? 1 : 0, sway: u, blink: blinkAt(u, 7), lookX: -0.7 }, C.violet, 0.31, 0.42);
  if (u > 53.8) sparkles(ctx, W / 2, 900, u, 53.8, 12, 320);
  ctx.restore();
  const q = E.inCubic(prog(u, 55.4, 56));
  if (q > 0) { ctx.fillStyle = '#e7efe9'; ctx.fillRect(0, 0, W, H * q); }
}


// ---------------------------------------------------------------- D : la réponse d'Aïcha  (u 56..66)
function sE(ctx, u) {
  ctx.save(); shake(ctx, u, 60.4, 10);
  salonA(ctx, u);
  const ok = u > 60.4;
  stand(ctx, 'aicha', 540, 1960, 0.64, { ...(ok ? POSE.wave(u * 0.35) : POSE.phoneUp), holdR: ok ? null : 'phone', mouth: u > 58.6 && !ok ? 'o' : 'grin', happy: ok ? 1 : 0, brow: 1, lookY: ok ? 0 : 0.7, blink: blinkAt(u, 21), sway: u });
  caption(ctx, ['Chez *Aïcha*, tresseuse'], S.y + 30, u, 56.2, { bg: C.green, hi: C.gold, size: 66 });
  waChat(ctx, 60, S.y + 170, W - 120, springU(u, 56.5, SPRING.snappy), 'Josiane', [
    { me: false, w: 850, lines: ["Bonsoir Aïcha ! J'ai coiffé tout", 'le monde… sauf moi. Une place', 'ce soir ?'], k: springU(u, 57, SPRING.bouncy), size: 45 },
    { me: true, w: 640, lines: ['Josiane ?! Viens vite !'], k: springU(u, 60.2, SPRING.bouncy), size: 50 },
    { me: false, w: 440, lines: ['Merci, ma sœur'], k: springU(u, 62.4, SPRING.bouncy), size: 46 },
  ], 650);
  if (ok) sparkles(ctx, 540, 1330, u, 60.6, 10, 260);
  ctx.restore();
  wipeBraid(ctx, u, 65.3, 66);
}

// ---------------------------------------------------------------- E : chacune son tour  (u 66..80)
function sF(ctx, u) {
  const sw = 73;
  ctx.save(); shake(ctx, u, sw, 14);
  const z = lerp(1, 1.12, E.outBack(prog(u, sw - 0.1, sw + 0.7), 1.4)); ctx.translate(500, 1000); ctx.scale(z, z); ctx.translate(-500, -1000);
  salonA(ctx, u);
  horloge(ctx, 170, 800, 100, lerp(18.6, 20.75, E.inOutCubic(prog(u, 67, 73))));
  const x = 520, Y = 1900, s = 0.85, fini = u > sw, at = talkAt(u, 67.4, 70);
  stand(ctx, 'aicha', x, Y, s, { ...(fini ? mixPose(POSE.braid(u * 0.5), POSE.welcome, prog(u, sw, sw + 0.5)) : POSE.braid(u * 0.9)), mouth: at > 0 ? 'talk' : 'grin', talk: at, happy: fini ? 1 : 0, lookY: fini ? 0 : 0.6, blink: blinkAt(u, 21), sway: u });
  chair(ctx, x, Y - 330 * s, s * 0.9, C.green);
  person(ctx, josBuste, x, Y - 760 * s, s * 0.9, { hair: fini ? 'nouveau' : 'defait', mouth: talkAt(u, 74, 76) > 0 ? 'talk' : fini ? 'grin' : 'smile', talk: talkAt(u, 74, 76), happy: u > sw + 0.3 ? 1 : 0, blink: blinkAt(u, 43), sway: 0.5 * Math.sin(u) });
  pouf(ctx, x, Y - 860 * s, u, sw - 0.3);
  if (fini) sparkles(ctx, x, 1130, u, sw, 14, 300);
  if (u > 76) sparkles(ctx, x, 1130, u, 76, 14, 300);
  ctx.restore();
  if (u < sw) say(ctx, ['Ce soir, *assieds-toi* !', "C'est toi la cliente !"], W / 2, S.y + 30, springU(u, 67.2, SPRING.bouncy), 560, 740, { size: 80, hi: C.green });
  else say(ctx, ['Oh… je suis *belle* !'], W / 2, S.y + 50, springU(u, sw + 0.8, SPRING.bouncy), 500, 660, { size: 92, hi: C.violet });
  fadeSlide(ctx, u, 79.4, 80, '#0b1a3a');
}

// ---------------------------------------------------------------- F : le réveillon  (u 80..108)
function sG(ctx, u) {
  const A = 97, an = u > A;
  ctx.save(); for (const b of [94, 95, 96]) shake(ctx, u, b, 7); shake(ctx, u, A, 18); shake(ctx, u, 84, 8);
  terrasse(ctx, u, false);
  if (an) feux(ctx, u, A + 0.1, 109, 340, 860);
  fanions(ctx, u);
  const ent = E.outCubic(prog(u, 81.4, 84)), vue = u > 83.6 && u < 93.4;
  const p = (who, x, Y, s, ph, P) => stand(ctx, who, x, Y, s, { ...(an || u < 83 ? dance(u, ph) : vue ? POSE.welcome : POSE.hips), mouth: vue && u < 85 ? 'o' : 'grin', happy: an ? 1 : 0, brow: 1, lookX: vue ? (x < W / 2 ? 0.8 : -0.8) : 0, blink: blinkAt(u, 50 + ph), sway: 0.3 * Math.sin(u * 2 + ph), jump: an ? 0.28 * Math.abs(Math.sin(u * Math.PI + ph)) : 0, ...P });
  p('clarisse-mariage', 900, 1770, 0.6, 1, { hair: 'chignon' });
  p('brenda-noel', 180, 1770, 0.6, 2, { hair: 'knotless' });
  const et = talkAt(u, 84.8, 87.6), jt = talkAt(u, 88.8, 91.6);
  if (u > 88) p('aicha', lerp(1300, 850, E.outCubic(prog(u, 88, 89.6))), 1900, 0.7, 3, {});
  p('estelle-fete', 215, 1910, 0.7, 4, { hair: 'knotless', ...(et > 0 ? { mouth: 'talk', talk: et } : {}) });
  stand(ctx, 'josiane-fete', lerp(1350, W / 2 + 10, ent), 1970, 0.86, { ...(an ? dance(u, 0) : jt > 0 ? POSE.welcome : POSE.hips), hair: 'nouveau', mouth: jt > 0 ? 'talk' : 'grin', talk: jt, happy: an || (u > 84 && u < 86.5) ? 1 : 0, brow: 1, lookX: u > 87.6 && u < 88.6 ? 0.8 : 0, blink: blinkAt(u, 43), sway: 0.6 * Math.sin(u * 2), jump: an ? 0.25 * Math.abs(Math.sin(u * Math.PI)) : 0, walk: u * Math.PI * 1.2, walkAmt: u < 83.8 ? 1 : 0 });
  if (u > 83.8 && u < 88) sparkles(ctx, W / 2, 1150, u, 83.8, 14, 320);
  if (u < 84.2) caption(ctx, ['*21 h*, au réveillon'], S.y + 40, u, 80.3, { bg: C.green, hi: C.gold, size: 78 });
  else if (u < 88.2) say(ctx, ["Josiane ! Qui t'a", '*coiffée* comme ça ?!'], 470, S.y + 190, springU(u, 84.6, SPRING.bouncy), 250, 1070, { size: 80, hi: C.red });
  else if (u < 92.6) { say(ctx, ['Aïcha ! Elle est', 'sur *tresseuses237.com*'], W / 2, S.y + 190, springU(u, 88.6, SPRING.bouncy), 560, 910, { size: 74, hi: C.green }); }
  else if (u < 93.95) caption(ctx, ['*23 h 59*…'], S.y + 40, u, 92.8, { bg: C.green, hi: C.gold, size: 78 });
  chiffre(ctx, '3', u, 94, C.gold, 800); chiffre(ctx, '2', u, 95, C.gold, 800); if (!an) chiffre(ctx, '1', u, 96, C.gold, 800);
  if (an) {
    confettis(ctx, u, A);
    const k = springU(u, A, SPRING.bouncy), sz = fitSize(ctx, 'BONNE ANNÉE', 800, DISPLAY, W - 130, 170);
    ctx.save(); ctx.translate(W / 2, S.y + 170); ctx.scale(clamp(k, 0, 1.12), clamp(k, 0, 1.12)); ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.strokeStyle = C.ink; ctx.lineWidth = 28;
    ctx.font = font(sz, 800, DISPLAY); ctx.strokeText('BONNE ANNÉE', 0, 0); ctx.fillStyle = C.white; ctx.fillText('BONNE ANNÉE', 0, 0);
    ctx.font = font(230, 800, DISPLAY); ctx.strokeText('2027', 0, 220); ctx.fillStyle = C.gold; ctx.fillText('2027', 0, 220); ctx.restore();
  }
  ctx.restore();
  const q = E.inCubic(prog(u, 107.4, 108));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill(); }
}

// ---------------------------------------------------------------- fin  (u 111..120)
function sH(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 111, 14);
  fill(ctx, C.green);
  feux(ctx, u, 111.6, 121, 260, 360);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30); braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  const lk = springU(u, 110.8, SPRING.bouncy);
  if (IMG.logo && lk > 0) { const s = 210 * lk, ly = S.y + 180; ctx.beginPath(); ctx.arc(W / 2, ly, s / 2 + 12, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.drawImage(IMG.logo, W / 2 - s / 2, ly - s / 2, s, s); }
  const t1 = "Et vous, qui vous coiffe ?", fs = fitSize(ctx, t1, 800, DISPLAY, S.w, 104);
  rise(ctx, t1, W / 2, S.y + 460, font(fs, 800, DISPLAY), C.gold, u, 111, 0.6, 'center');
  rise(ctx, 'Trouvez votre tresseuse', W / 2, S.y + 460 + fs * 1.1, font(fs * 0.76, 800, DISPLAY), C.white, u, 111.2, 0.6, 'center');
  const url = 'tresseuses237.com', us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 130, -0.02), f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us), ux = (W - L.width) / 2, uy = S.y + 770;
  card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  L.glyphs.forEach((g, j) => { const p = E.outBack(prog(u, 111 + j * 0.06, 111.35 + j * 0.06), 2); if (p > 0) glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p); });
  const ck = springU(u, 112.9, SPRING.bouncy);
  if (ck > 0) {
    text(ctx, 'Photos, prix et WhatsApp direct', W / 2, uy + 160, font(54 * clamp(ck, 0, 1.1), 700, UI), C.white, 'center');
    text(ctx, 'Tresseuses : inscription gratuite', W / 2, uy + 240, font(44 * clamp(ck, 0, 1.1), 600, UI), C.gold, 'center');
  }
  const pk = springU(u, 113.4, SPRING.bouncy);
  if (pk > 0) {
    const cy = uy + 440, r = 115 * clamp(pk, 0, 1.1);
    medal(ctx, drawAicha, W / 2 - 160, cy, r, { happy: 1, mouth: 'grin', blink: blinkAt(u, 29) }, C.gold, 0.4, 0.42);
    medal(ctx, drawJosiane, W / 2 + 160, cy, r, { hair: 'nouveau', happy: 1, mouth: 'grin', blink: blinkAt(u, 31) }, C.gold, 0.4, 0.42);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- montage
const SC = [[14, sA], [30, sB], [56, sD], [66, sE], [80, sF], [108, sG], [1e9, (c, u, I) => sH(c, u + 3, I)]];
M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 700, UI), font(40, 600, UI), font(40, 500, UI)],
  images: { ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`k${i}`, `assets/shots/k${i}.png`])), logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) { IMGS = IMG; SC.find(([f]) => u < f)[1](ctx, u, IMG); },
});
