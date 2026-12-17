// Tresseuses du Cameroun — TikTok « Tata Kengne veut des tresses pour Noël » : sa tresseuse est complète, Ngono lui montre le site.
// Fonction pure du temps : window.seek(t) peint l'image t. 120 bpm, 0,5 s par temps (u), 120 temps = 60 s.
// Personnages : body.js (+ têtes chars.js / persos.js). Plan : docs/shotlist.md.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';
import { drawClarisse, drawTata } from './persos.js';
import { drawFull, POSE } from './body.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3', red: '#c0392b', wood: '#c98d5a', woodD: '#a8703f', rose: '#e2558f' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

const HITS = [
  [0, 'ouverture', 'impact'],
  [0.8, 'noël', 'bell', { pitch: 'E6' }],
  [4.5, 'foulard', 'whoosh', { len: 0.4, from: 2400, to: 600 }],
  [4.8, 'cheveux', 'thud'],
  [6.2, 'ça', 'pop', { pitch: 'C#7' }],
  [14, 'téléphone', 'impact'],
  [15.5, 'message', 'pop', { pitch: 'E6' }],
  [19, 'COMPLET', 'thud'],
  [22, 'chute', 'whoosh', { len: 0.5, from: 1200, to: 300 }],
  [22.8, 'canapé', 'thud'],
  [24.2, 'hiii', 'pop', { pitch: 'A5' }],
  [28, 'ngono', 'bell', { pitch: 'E6' }],
  [29, 'phrase ngono', 'pop', { pitch: 'E6' }],
  [33, 'phrase tata', 'pop', { pitch: 'A5' }],
  [36, 'regarde', 'pop', { pitch: 'C#7' }],
  [36.5, 'adresse', 'bell', { pitch: 'A6' }],
  [39.4, 'zoom', 'whoosh', { len: 0.4, from: 500, to: 2600 }],
  [40, 'site', 'impact'],
  [41.2, 'cadre', 'tick'], [47, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [48.2, 'cadre', 'tick'],
  [54, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [55.2, 'cadre', 'tick'],
  [60, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [61.2, 'cadre', 'tick'],
  [66, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [68.5, 'touche WhatsApp', 'blip', { pitch: 'A6' }],
  [69.4, 'message prêt', 'pop', { pitch: 'C#7' }],
  [74.5, 'chat 1', 'pop', { pitch: 'E6' }],
  [77, 'chat 2', 'pop', { pitch: 'A5' }],
  [80, 'chat 3', 'pop', { pitch: 'E6' }],
  [81, 'saut', 'bell', { pitch: 'A6' }],
  [84, 'le lendemain', 'impact'],
  [88, 'tic', 'tick'], [90, 'tac', 'tick'], [92, 'tic', 'tick'], [94, 'tac', 'tick'],
  [96, 'résultat', 'bell', { pitch: 'A6' }],
  [98, 'réveillon', 'impact'],
  [101, 'tous se retournent', 'whoosh', { len: 0.3, from: 800, to: 2000 }],
  [102, 'tata ?!', 'pop', { pitch: 'E6' }],
  [104.5, 'reine', 'bell', { pitch: 'A6' }],
  [104.6, 'couronne', 'pop', { pitch: 'C#7' }],
  [107, 'adresse', 'bell', { pitch: 'E6' }],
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
// ---------------------------------------------------------------- E : sur le vrai site (mode démo)  (u 40..74)
// Captures du site en mode démo (profil d'exemple), un cadre rouge sur ce qu'il faut regarder.
const ETAPES = [
  ['e1', 40, ['On choisit *sa ville*'], [0.0256, 0.3197, 0.9744, 0.5803]],
  ['e2', 47, ['On touche *une tresseuse*'], [0.0256, 0.0508, 0.9744, 0.956]],
  ['e3', 54, ['On compare *les prix*'], [0.0359, 0.3265, 0.9641, 0.5735]],
  ['e4', 60, ['On lit *les avis*'], [0.0256, 0.3138, 0.9744, 0.5862]],
  ['e5', 66, ['On écrit sur *WhatsApp*'], [0.0667, 0.4026, 0.5692, 0.4974]],
];
function sE(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 40, 12);
  fill(ctx, C.gold);
  braid(ctx, H - 90, 90, C.green, C.gold, u * 26);
  let k = 0; for (let i = 0; i < ETAPES.length; i++) if (u >= ETAPES[i][1]) k = i;
  const [, u0, cap] = ETAPES[k];
  caption(ctx, cap, S.y + 10, u, u0 + (k ? 0.1 : 0.4), { bg: k % 2 ? C.ink : C.green });
  const pk = springU(u, 39.8, SPRING.snappy);
  const pw = 760, ph = 1130, px = (W - pw) / 2, py = lerp(H + 100, S.y + 170, clamp(pk, 0, 1.1));
  phoneFrame(ctx, px, py, pw, ph, (c, x, y, w, h) => {
    // l'écran glisse d'une étape à la suivante
    for (const j of [k - 1, k]) {
      if (j < 0) continue;
      const [key, a, , box] = ETAPES[j], img = IMG[key];
      const sl = E.inOutCubic(prog(u, ETAPES[k][1] - 0.2, ETAPES[k][1] + 0.3));
      const dx = j === k ? (k ? (1 - sl) * w : 0) : -sl * w;
      if (j < k && sl >= 1) continue;
      if (!img) continue;
      const ih = w * img.height / img.width;
      c.drawImage(img, x + dx, y + 30, w, ih);
      // cadre rouge qui se dessine
      const fp = E.outCubic(prog(u, a + 1.2, a + 2));
      if (fp > 0 && j === k) {
        const bx = x + dx + box[0] * w - 8, by = y + 30 + box[1] * ih - 8, bw = (box[2] - box[0]) * w + 16, bh = (box[3] - box[1]) * ih + 16;
        c.save(); c.lineWidth = 9; c.strokeStyle = C.red; c.lineCap = 'round';
        const per = 2 * (bw + bh); c.setLineDash([per * fp, per]); rrect(c, bx, by, bw, bh, 18); c.stroke(); c.restore();
      }
      if (key === 'e5' && j === k) {
        const bx = x + box[0] * w, by = y + 30 + box[1] * ih, bw = (box[2] - box[0]) * w, bh = (box[3] - box[1]) * ih;
        const fin = E.outCubic(prog(u, 67.4, 68.2)), fout = E.inCubic(prog(u, 68.8, 69.4));
        if (fin > 0 && fout < 1) finger(c, bx + bw * 0.6 + lerp(200, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(300, 0, fin) + 300 * fout, 0.8);
        const zp = bump(u, 68.5, 0.35);
        if (zp > 0) { c.save(); c.fillStyle = `rgba(242,178,48,${0.5 * zp})`; rrect(c, bx, by, bw, bh, 18); c.fill(); c.restore(); }
        const mk = springU(u, 69.4, SPRING.bouncy);
        bubble(c, ['Bonjour Aïcha Tresses, je vous', 'ai trouvée sur Tresseuses du', 'Cameroun. Je voudrais me', 'faire tresser.'], x + 30, y + h - 330, w - 60, true, mk, 38);
      }
    }
  });
  // vignette de Tata qui regarde (de plus en plus intéressée)
  const mk = springU(u, 41, SPRING.bouncy);
  if (mk > 0) {
    const vx = W - 110, vy = S.y + 300, r = 95 * clamp(mk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(vx, vy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, drawTata, vx, vy + 44, 0.34, { hair: 'defait', mouth: u > 60 ? 'grin' : u > 50 ? 'smile' : u > 45 ? 'o' : 'flat', brow: u > 45 ? 1 : -1, happy: u > 69.5 ? 1 : 0, blink: blinkAt(u, 7), lookX: -0.7 });
    ctx.restore();
    ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = C.green; ctx.beginPath(); ctx.arc(vx, vy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  const q = E.inCubic(prog(u, 73.4, 74));
  if (q > 0) { ctx.fillStyle = '#efe7da'; ctx.fillRect(0, 0, W, H * q); }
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
  rise(ctx, 'Pour les fêtes, trouve ta tresseuse', W / 2, S.y + 470, font(fitSize(ctx, 'Pour les fêtes, trouve ta tresseuse', 800, DISPLAY, S.w, 60), 800, DISPLAY), C.white, u, 82.0, 0.6, 'center');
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
  // petits portraits des deux héroïnes
  const pk = springU(u, 85.6, SPRING.bouncy);
  if (pk > 0) for (const [fn, x, P] of [[drawTata, W / 2 - 150, { hair: 'tresses', crown: 1, happy: 1, mouth: 'grin' }], [drawAicha, W / 2 + 150, { happy: 1, mouth: 'grin' }]]) {
    const cy = uy + 420, r = 110 * clamp(pk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, fn, x, cy + 40, 0.42, { ...P, blink: blinkAt(u, 29) }); ctx.restore();
    ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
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

// ---------------------------------------------------------------- A : Tata devant le miroir  (u 0..14)
function sA(ctx, u) {
  ctx.save(); shake(ctx, u, 4.8, 12);
  bedroom(ctx, u);
  miroir(ctx);
  calNoel(ctx, 880, 1300, springU(u, 0.8, SPRING.bouncy), 0.06);
  const off = u > 4.75;
  const lift = E.inOutCubic(prog(u, 3.6, 4.5)) * (1 - E.inOutCubic(prog(u, 4.9, 5.5)));
  let pose = POSE.rest;
  if (u > 3.4) pose = mixPose(POSE.rest, POSE.joy, lift);
  if (u > 4.9) pose = mixPose(POSE.joy, POSE.hips, prog(u, 4.9, 5.6));
  if (u > 9.5) pose = mixPose(POSE.hips, POSE.hair, prog(u, 9.5, 10.2));
  const t = talkAt(u, 6.3, 9);
  stand(ctx, 'tata', 400, 1700, 0.74, {
    hair: off ? 'defait' : 'foulard', ...pose,
    brow: off ? -1 : 1, mouth: t > 0 ? 'talk' : off ? 'o' : 'smile', talk: t, happy: u < 3 ? 1 : 0,
    lookX: 0.5, blink: blinkAt(u, 3), breathe: Math.sin(u * 1.5), sway: u, tilt: 0.05 * Math.sin(u * 4) * (u > 9.5 ? 1 : 0),
  });
  foulardVole(ctx, prog(u, 4.6, 5.8));
  pouf(ctx, 400, 560, u, 4.75);
  if (u > 9.5) sweat(ctx, 400, 470, u, 9.5);
  if (u < 6.1) caption(ctx, ['Noël, c\'est dans *3 jours*…'], S.y + 20, u, 0.6, { bg: C.red, hi: C.gold });
  else say(ctx, ['Et moi je ressemble', 'à *ÇA* ?!'], W / 2, S.y + 20, springU(u, 6.2, SPRING.bouncy), 420, 420, { hi: C.red, size: 66 });
  ctx.restore();
  wipeBraid(ctx, u, 13.3, 14);
}

// ---------------------------------------------------------------- B : sa tresseuse est complète  (u 14..28)
function sB(ctx, u) {
  ctx.save(); shake(ctx, u, 14, 8); shake(ctx, u, 19, 14); shake(ctx, u, 22.8, 12);
  maison(ctx, u);
  const fall = E.inOutCubic(prog(u, 22, 22.8));
  const fainted = u > 22.8;
  stand(ctx, 'tata', 620, lerp(1700, 1660, fall), lerp(0.7, 0.66, fall), {
    hair: 'defait', ...(fainted ? POSE.joy : u > 19 ? mixPose(POSE.phone, POSE.hair, prog(u, 19.2, 19.8)) : POSE.phone),
    holdR: u < 19.2 ? 'phone' : null, sit: fall > 0.5, lean: -0.12 * fall, tilt: -0.25 * fall,
    brow: u > 19 ? -1 : 1, mouth: fainted ? 'o' : u > 19 ? 'worry' : 'smile', blink: fainted ? 1 : blinkAt(u, 41),
    breathe: Math.sin(u * 1.5), sway: u, lookY: u < 19 ? 0.6 : 0,
  });
  if (u > 19.5 && u < 22) sweat(ctx, 620, 500, u, 19.5);
  if (fainted) for (let i = 0; i < 5; i++) { const a = u * 3 + i / 5 * M.TAU; ctx.save(); ctx.translate(600 + Math.cos(a) * 150, 700 + Math.sin(a) * 40); ctx.fillStyle = C.gold; ctx.beginPath(); for (let j = 0; j < 10; j++) { const r2 = j % 2 ? 10 : 24, aa = -Math.PI / 2 + j * Math.PI / 5; ctx.lineTo(Math.cos(aa) * r2, Math.sin(aa) * r2); } ctx.fill(); ctx.restore(); }
  // le message de la tresseuse habituelle
  const mk = springU(u, 15.5, SPRING.bouncy) * (1 - E.inCubic(prog(u, 21.6, 22.1)));
  if (mk > 0.01) {
    const bw = 880, bx = (W - bw) / 2, by = S.y + 40;
    ctx.save(); ctx.translate(W / 2, by + 140); ctx.scale(clamp(mk, 0, 1.1), clamp(mk, 0, 1.1)); ctx.translate(-W / 2, -(by + 140));
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    card(ctx, bx, by, bw, 290, 34, C.white); ctx.shadowColor = 'transparent';
    text(ctx, 'Ma tresseuse', bx + 40, by + 66, font(40, 800, DISPLAY), C.green);
    text(ctx, 'Désolée Maman, je suis', bx + 40, by + 136, font(44, 500, UI), C.ink);
    text(ctx, 'complète jusqu\'au 2 janvier…', bx + 40, by + 200, font(44, 500, UI), C.ink);
    ctx.restore();
    tampon(ctx, W / 2 + 60, by + 430, springU(u, 19, SPRING.snappy) * clamp(mk), 'COMPLET');
  }
  if (u > 24) say(ctx, ['Hiii… je suis *finie* !'], W / 2, S.y + 60, springU(u, 24.2, SPRING.bouncy), 620, 560, { hi: C.red, size: 60 });
  ctx.restore();
}

// ---------------------------------------------------------------- D : Ngono a la solution  (u 28..40)
function sD(ctx, u) {
  maison(ctx, u);
  const roll = bump(u, 34.2, 0.9);
  stand(ctx, 'tata', 760, 1640, 0.7, {
    hair: 'defait', sit: true, ...(u > 33 && u < 36 ? POSE.hips : POSE.rest), brow: u > 36.6 ? 1 : -1,
    mouth: talkAt(u, 33, 35.6) > 0 ? 'talk' : u > 36.6 ? 'o' : 'flat', talk: talkAt(u, 33, 35.6),
    lookX: -0.8, lookY: -roll, blink: blinkAt(u, 45), breathe: Math.sin(u * 1.5), sway: u,
  });
  const ent = springU(u, 28, SPRING.bouncy);
  const t = talkAt(u, 29, 32.6) + talkAt(u, 36, 37);
  stand(ctx, 'clarisse', lerp(-300, 250, clamp(ent, 0, 1.05)), 1700, 0.66, {
    hair: 'chignon', outfit: 'maison', ...(u > 36 ? POSE.phone : POSE.rest), holdR: u > 36 ? 'phone' : null,
    mouth: t > 0 ? 'talk' : 'grin', talk: t, happy: u > 37 ? 1 : 0, lookX: 0.8, blink: blinkAt(u, 49),
    walk: u * Math.PI, walkAmt: 1 - clamp(ent), sway: 0.1 * Math.sin(u),
  });
  if (u < 32.9) say(ctx, ['Tata, tu te rappelles', 'comment j\'ai trouvé', '*ma tresseuse* ?'], 330, S.y + 40, springU(u, 29, SPRING.bouncy), 260, 740);
  else if (u < 35.9) say(ctx, ['Moi et les', '*téléphones*-là…'], 700, S.y + 80, springU(u, 33, SPRING.bouncy), 760, 640, { hi: C.red });
  else say(ctx, ['*Regarde* !'], 300, S.y + 60, springU(u, 36, SPRING.bouncy), 260, 740);
  const ak = springU(u, 36.5, SPRING.bouncy);
  if (ak > 0) {
    const url = 'tresseuses237.com', us = 88;
    ctx.save(); ctx.translate(W / 2, S.y + 520); ctx.rotate(-0.04); ctx.scale(clamp(ak, 0, 1.2), clamp(ak, 0, 1.2));
    const L = layout(ctx, url, font(us, 800, DISPLAY), -0.02 * us);
    card(ctx, -L.width / 2 - 30, -us * 0.9, L.width + 60, us * 1.25, 26, C.gold);
    text(ctx, url, 0, 0, font(us, 800, DISPLAY), C.ink, 'center', -0.02 * us);
    ctx.restore();
  }
  const q = E.inCubic(prog(u, 39.4, 40));
  if (q > 0) { ctx.beginPath(); ctx.arc(250, 1100, q * 2200, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- F : la discussion WhatsApp  (u 74..84)
function sF(ctx, u) {
  fill(ctx, '#efe7da');
  ctx.fillStyle = C.green; ctx.fillRect(0, 0, W, S.y + 150);
  ctx.save(); ctx.beginPath(); ctx.arc(150, S.y + 70, 62, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
  person(ctx, drawAicha, 150, S.y + 110, 0.32, { mouth: 'smile', blink: blinkAt(u, 11) }); ctx.restore();
  text(ctx, 'Aïcha Tresses', 240, S.y + 66, font(52, 800, DISPLAY), C.white);
  text(ctx, 'en ligne', 240, S.y + 116, font(36, 500, UI), C.mute);
  const msgs = [
    [74.5, true, ['Ma fille, je veux être', 'la plus belle', 'du réveillon !']],
    [77, false, ['Pas de problème Maman !', 'Demain 9 h, je viens', 'chez vous.']],
    [80, true, ['Que Dieu te bénisse !!!']],
  ];
  let y = S.y + 220;
  const bw = 680;
  msgs.forEach(([u0, me, lines]) => {
    const k = springU(u, u0, SPRING.bouncy);
    if (k <= 0) return;
    y += bubble(ctx, lines, me ? W - 60 - bw : 60, y, bw, me, k, 48) + 30;
  });
  const mt = talkAt(u, 74.5, 76.5) + talkAt(u, 80, 81), at = talkAt(u, 77, 79);
  const j = bump(u, 81.2, 0.5) + bump(u, 82.2, 0.5);
  const fy = Math.max(y + 360, 1420);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, H); ctx.clip();
  person(ctx, drawTata, 290, fy - 90 * j, 0.74, { hair: 'defait', mouth: mt > 0 ? 'talk' : u > 79 ? 'grin' : 'smile', talk: mt, brow: 1, happy: u > 81 ? 1 : 0, blink: blinkAt(u, 13), lookX: 0.6, sway: u });
  person(ctx, drawAicha, 800, fy, 0.8, { mouth: at > 0 ? 'talk' : 'smile', talk: at, happy: u > 81 ? 1 : 0, blink: blinkAt(u, 17), lookX: -0.6 });
  ctx.restore();
  wipeBraid(ctx, u, 83.3, 84);
}

// ---------------------------------------------------------------- G : la séance  (u 84..98)
function sG(ctx, u) {
  ctx.save(); shake(ctx, u, 84, 8);
  salon(ctx, u);
  const p = E.inOutCubic(prog(u, 87, 95));
  full(ctx, 'aicha', W / 2 + 190, 400, 0.8, { ...POSE.braid(u * 0.5), happy: 1, mouth: 'smile', lookY: 0.9, blink: blinkAt(u, 19), sway: 0.08 * Math.sin(u) });
  ctx.fillStyle = C.woodD; rrect(ctx, W / 2 - 200, 1330, 400, 50, 20); ctx.fill(); ctx.fillRect(W / 2 - 180, 1380, 26, 220); ctx.fillRect(W / 2 + 154, 1380, 26, 220);
  const MP = { sit: true, ...POSE.rest, mouth: 'smile', blink: blinkAt(u, 21), lookY: -0.2, happy: u > 95.5 ? 1 : 0 };
  const mA = { ...MP, hair: 'defait', sway: u }, mB = { ...MP, hair: 'tresses', sway: 0.3 * Math.sin(u) };
  const [under, over, a] = p < 0.5 ? [mA, mB, 2 * p] : [mB, mA, 2 - 2 * p];
  full(ctx, 'tata', W / 2, 860, 0.74, under);
  if (a > 0) { ctx.save(); ctx.globalAlpha = a; full(ctx, 'tata', W / 2, 860, 0.74, over); ctx.restore(); }
  // horloge en accéléré : 9 h → 14 h
  const cx = W - 140, cy = 620, r = 80;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke();
  const hrs = 9 + 5 * prog(u, 85, 95);
  for (const [len, ang, lw] of [[44, (hrs / 12) * M.TAU, 10], [64, (hrs % 1) * M.TAU, 6]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); ctx.restore();
  }
  if (u < 95.8) caption(ctx, ['Le lendemain, *9 h*…'], 1660, u, 84.3, { bg: C.green });
  else caption(ctx, ['*Magnifique* !'], 1660, u, 96, { bg: C.red });
  sparkles(ctx, W / 2, 760, u, 95.5);
  ctx.restore();
  wipeBraid(ctx, u, 97.3, 98);
}

// ---------------------------------------------------------------- H : le réveillon  (u 98..110)
function sH(ctx, u) {
  ctx.save(); shake(ctx, u, 98, 8);
  reveillon(ctx, u);
  const turn = E.inOutCubic(prog(u, 100.6, 101.2));
  const guests = [[110, 1120, 0.7, '#6e4229', C.gold, 1, C.red, C.gold], [320, 1080, 0.62, '#9a623f', null, 1, '#1f7a4a', C.white], [720, 1100, 0.62, '#5c3621', '#c0392b', -1, C.gold, C.red], [960, 1160, 0.7, '#7a4a2e', null, -1, '#3b6fb6', C.gold]];
  guests.forEach(([x, y, s, sk, wrap, dir, cl, dt], i) => invite(ctx, x, y + 6 * Math.sin(u * 2 + i), s, sk, lerp(0, dir, turn), wrap, cl, dt));
  const wp = E.outCubic(prog(u, 98, 100.6));
  const walking = u < 100.6;
  const crown = springU(u, 104.6, SPRING.bouncy);
  const tt = talkAt(u, 104.5, 106.5);
  stand(ctx, 'tata', W / 2, lerp(2000, 1840, wp), lerp(0.5, 0.64, wp), {
    hair: 'tresses', outfit: 'noel', ...(u > 104.3 ? POSE.joy : u > 101 ? POSE.hips : POSE.rest), crown: u > 104.6 ? crown : 0,
    mouth: tt > 0 ? 'talk' : 'grin', talk: tt, happy: u > 101 && tt === 0 ? 1 : 0, blush: 0.4,
    blink: blinkAt(u, 55), walk: u * Math.PI, walkAmt: walking ? 1 : 0, sway: 0.3 * Math.sin(u * 2), tilt: u > 101 && u < 104 ? 0.06 * Math.sin(u * 3) : 0,
    jump: 0.15 * bump(u, 105.2, 0.5),
  });
  sparkles(ctx, W / 2, 1100, u, 100.8, 12, 260);
  if (u > 104.5) sparkles(ctx, W / 2, 900, u, 104.6, 10, 180);
  if (u < 104.4) say(ctx, ['*Tata* ?!'], 300, 800, springU(u, 102, SPRING.bouncy), 320, 1040, { size: 76 });
  else if (u < 106.9) say(ctx, ["C'est *MOI* la", '*reine de Noël* !'], W / 2, 560, springU(u, 104.5, SPRING.bouncy), W / 2, 820, { hi: C.red });
  else say(ctx, ['*tresseuses237.com* !'], W / 2, 640, springU(u, 107, SPRING.bouncy), W / 2, 820, { bg: C.gold, col: C.ink, hi: C.ink, size: 68 });
  ctx.restore();
  const q = E.inCubic(prog(u, 109.4, 110));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill(); }
}

// ---------------------------------------------------------------- montage
M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 600, UI), font(40, 500, UI)],
  images: { e1: 'assets/shots/e1.png', e2: 'assets/shots/e2.png', e3: 'assets/shots/e3.png', e4: 'assets/shots/e4.png', e5: 'assets/shots/e5.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 14) sA(ctx, u);
    else if (u < 28) sB(ctx, u);
    else if (u < 40) sD(ctx, u);
    else if (u < 74) sE(ctx, u, IMG);
    else if (u < 84) sF(ctx, u);
    else if (u < 98) sG(ctx, u);
    else if (u < 110) sH(ctx, u);
    else s9(ctx, u - 28, IMG);
  },
});
