// Tresseuses du Cameroun — TikTok « Le mariage de demain » : Ngono (cliente) trouve une tresseuse la veille du mariage.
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
  [1.5, 'message', 'pop', { pitch: 'E6' }],
  [3.5, 'choc', 'thud'],
  [5, 'demain', 'pop', { pitch: 'A5' }],
  [10, 'bonnet', 'whoosh', { len: 0.4, from: 2400, to: 600 }],
  [10.3, 'cheveux', 'thud'],
  [12, 'au secours', 'pop', { pitch: 'C#7' }],
  [18, 'tata', 'impact'],
  [20.5, 'phrase tata', 'pop', { pitch: 'E5' }],
  [24, 'honte', 'whoosh', { len: 0.5, from: 1200, to: 300 }],
  [30, 'abessolo', 'bell', { pitch: 'E6' }],
  [33, 'adresse', 'pop', { pitch: 'C#7' }],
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
  [84, 'le soir', 'impact'],
  [88, 'tic', 'tick'], [90, 'tac', 'tick'], [92, 'tic', 'tick'], [94, 'tac', 'tick'],
  [96, 'résultat', 'bell', { pitch: 'A6' }],
  [98, 'mariage', 'impact'],
  [101, 'tous se retournent', 'whoosh', { len: 0.3, from: 800, to: 2000 }],
  [102, "c'est qui", 'pop', { pitch: 'E6' }],
  [104.5, 'tata fière', 'pop', { pitch: 'A5' }],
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
// ---------------------------------------------------------------- E : sur le vrai site (mode démo)  (u 40..74)
// Captures du site en mode démo (profil d'exemple), un cadre rouge sur ce qu'il faut regarder.
const ETAPES = [
  ['e1', 40, ['Elle choisit *sa ville*'], [0.0256, 0.3197, 0.9744, 0.5803]],
  ['e2', 47, ['Elle touche *une tresseuse*'], [0.0256, 0.0508, 0.9744, 0.956]],
  ['e3', 54, ['Elle compare *les prix*'], [0.0359, 0.3265, 0.9641, 0.5735]],
  ['e4', 60, ['Elle lit *les avis*'], [0.0256, 0.3138, 0.9744, 0.5862]],
  ['e5', 66, ['Elle écrit sur *WhatsApp*'], [0.0667, 0.4026, 0.5692, 0.4974]],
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
  // vignette de Ngono qui regarde
  const mk = springU(u, 41, SPRING.bouncy);
  if (mk > 0) {
    const vx = W - 110, vy = S.y + 300, r = 95 * clamp(mk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(vx, vy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, drawClarisse, vx, vy + 38, 0.38, { hair: 'defait', mouth: u > 55 ? 'grin' : u > 46 ? 'smile' : 'o', brow: 1, happy: u > 69.5 ? 1 : 0, blink: blinkAt(u, 7), lookX: -0.7 });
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
  // petits portraits des deux héroïnes
  const pk = springU(u, 85.6, SPRING.bouncy);
  if (pk > 0) for (const [fn, x, P] of [[drawClarisse, W / 2 - 150, { hair: 'chignon', happy: 1, mouth: 'grin' }], [drawAicha, W / 2 + 150, { happy: 1, mouth: 'grin' }]]) {
    const cy = uy + 420, r = 110 * clamp(pk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, fn, x, cy + 40, 0.42, { ...P, blink: blinkAt(u, 29) }); ctx.restore();
    ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  text(ctx, 'Histoire illustrée', W / 2, 140, font(30, 500, UI), C.mute, 'center');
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
function invite(ctx, x, y, s, skin, look, wrap) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -90, 120, 180, 360, 70); ctx.fillStyle = C.green; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = C.gold; for (let r = 0; r < 8; r++) for (let c = -2; c <= 2; c++) { ctx.beginPath(); ctx.arc(c * 40 + (r % 2) * 20, 150 + r * 44, 8, 0, M.TAU); ctx.fill(); } ctx.restore();
  ctx.beginPath(); ctx.arc(0, 40, 78, 0, M.TAU); ctx.fillStyle = skin; ctx.fill();
  if (wrap) { ctx.fillStyle = wrap; ctx.beginPath(); ctx.ellipse(0, -30, 92, 60, 0, Math.PI, M.TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(30, -80, 60, 40, 0.4, 0, M.TAU); ctx.fill(); }
  else { ctx.fillStyle = '#1b1311'; ctx.beginPath(); ctx.ellipse(0, -10, 84, 50, 0, Math.PI, M.TAU); ctx.fill(); }
  ctx.fillStyle = '#1b1311'; ctx.beginPath(); ctx.arc(-26 + 14 * look, 38, 9, 0, M.TAU); ctx.arc(26 + 14 * look, 38, 9, 0, M.TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- A : la tresseuse annule  (u 0..18)
function sA(ctx, u) {
  ctx.save(); shake(ctx, u, 3.5, 12); shake(ctx, u, 10.3, 10);
  bedroom(ctx, u);
  robeCintre(ctx, 850, 640, 0.05 * Math.sin(u * 1.2));
  calendar2(ctx, 210, 1060, springU(u, 5, SPRING.bouncy), -0.06);
  const off = u > 10.25;                          // le bonnet est parti
  const lift = E.inOutCubic(prog(u, 9.2, 10)) * (1 - E.inOutCubic(prog(u, 10.4, 11)));
  let pose = POSE.phone;
  if (u > 9) pose = mixPose(POSE.phone, POSE.joy, lift);
  if (u > 10.4) pose = mixPose(POSE.joy, POSE.hair, prog(u, 10.4, 11));
  const choc = u > 3.5;
  stand(ctx, 'clarisse', 480, 1700, 0.8, {
    hair: off ? 'defait' : 'bonnet', outfit: 'maison', ...pose, holdR: u < 9.2 ? 'phone' : null,
    brow: choc ? (u > 10.3 ? -1 : 1) : 0, mouth: u > 10.3 ? 'worry' : choc ? 'o' : 'smile',
    lookY: u < 3.5 ? 0.7 : 0, lookX: u > 12 ? 0.3 * Math.sin(u * 3) : 0, blink: blinkAt(u, 3), breathe: Math.sin(u * 1.5),
    tilt: 0.05 * Math.sin(u * 4) * (u > 11 ? 1 : 0), sway: u,
  });
  // le bonnet s'envole
  const bp = prog(u, 10.2, 11.4);
  if (bp > 0 && bp < 1) { ctx.save(); ctx.translate(lerp(480, 1150, bp), lerp(640, 120, bp) + 500 * bp * bp - 300 * bp); ctx.rotate(bp * 7); ctx.beginPath(); ctx.ellipse(0, 0, 110, 90, 0, 0, M.TAU); ctx.fillStyle = C.rose; ctx.fill(); ctx.restore(); }
  // nuage « pouf » au moment où les cheveux apparaissent
  const pp = prog(u, 10.25, 11);
  if (pp > 0 && pp < 1) for (let i = 0; i < 8; i++) { const a = i / 8 * M.TAU; ctx.save(); ctx.globalAlpha = 1 - pp; ctx.beginPath(); ctx.arc(480 + Math.cos(a) * (120 + 120 * pp), 620 + Math.sin(a) * (90 + 90 * pp), 50 * (1 - pp * 0.5), 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.restore(); }
  if (u > 11) sweat(ctx, 480, 560, u, 11);
  // le message de la tresseuse
  const mk = springU(u, 1.5, SPRING.bouncy) * (1 - E.inCubic(prog(u, 4.3, 4.8)));
  if (mk > 0.01) {
    const bw = 860, bx = (W - bw) / 2, by = S.y + 40;
    ctx.save(); ctx.translate(W / 2, by + 120); ctx.scale(clamp(mk, 0, 1.1), clamp(mk, 0, 1.1)); ctx.translate(-W / 2, -(by + 120));
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    card(ctx, bx, by, bw, 250, 34, C.white); ctx.shadowColor = 'transparent';
    text(ctx, 'Ma tresseuse', bx + 40, by + 66, font(40, 800, DISPLAY), C.green);
    text(ctx, 'Désolée ma chérie, je suis', bx + 40, by + 136, font(44, 500, UI), C.ink);
    text(ctx, 'au village pour les fêtes…', bx + 40, by + 200, font(44, 500, UI), C.ink);
    ctx.restore();
  }
  if (u < 7.2) caption(ctx, ['Le mariage de ma sœur,', "c'est *DEMAIN*…"], S.y + 20, u, 4.8);
  else if (u < 11.8) caption(ctx, ['… et ma tresseuse', "vient d'*annuler* !"], S.y + 20, u, 7.2, { bg: C.red, hi: C.gold });
  else caption(ctx, ['*Au secours* !!'], S.y + 20, u, 12, { bg: C.ink });
  tag(ctx, u);
  ctx.restore();
  wipeBraid(ctx, u, 17.3, 18);
}

// ---------------------------------------------------------------- C : Tata Kengne  (u 18..30)
function sC(ctx, u) {
  ctx.save(); shake(ctx, u, 18, 8);
  maison(ctx, u);
  const ent = springU(u, 18.2, SPRING.bouncy);
  const talk = talkAt(u, 20.4, 23.4);
  stand(ctx, 'tata', lerp(W + 300, 760, clamp(ent, 0, 1.05)), 1700, 0.72, {
    ...POSE.hips, brow: -1, mouth: talk > 0 ? 'talk' : 'flat', talk, lookX: -0.8, blink: blinkAt(u, 41), breathe: Math.sin(u * 1.5),
    walk: u * Math.PI, walkAmt: 1 - clamp(ent), tilt: talk > 0 ? 0.05 * Math.sin(u * 5) : 0,
  });
  const shrink = E.inOutCubic(prog(u, 24, 25.2));
  stand(ctx, 'clarisse', 290, 1700, lerp(0.72, 0.5, shrink), {
    hair: 'defait', outfit: 'maison', ...mixPose(POSE.hair, POSE.rest, shrink), brow: -1, mouth: 'worry', blush: shrink,
    lookX: 0.8, lookY: shrink * 0.5, blink: blinkAt(u, 43), breathe: Math.sin(u * 1.5), sway: u,
  });
  say(ctx, ['Tu vas aller au mariage', 'avec *cette tête-là* ?!'], W / 2, S.y + 40, springU(u, 20.5, SPRING.bouncy), 700, S.y + 330, { hi: C.red });
  if (u > 25.5) say(ctx, ['Hiii…'], 290, 1000, springU(u, 25.6, SPRING.bouncy), 290, 1160, { size: 48 });
  tag(ctx, u);
  ctx.restore();
}

// ---------------------------------------------------------------- D : Abessolo a la solution  (u 30..40)
function sD(ctx, u) {
  maison(ctx, u);
  stand(ctx, 'tata', 900, 1700, 0.62, { ...POSE.hips, brow: u > 33 ? 1 : -1, mouth: u > 33.5 ? 'o' : 'flat', lookX: -0.8, blink: blinkAt(u, 45), breathe: Math.sin(u * 1.5) });
  const back = springU(u, 30.6, SPRING.bouncy);
  stand(ctx, 'clarisse', 560, 1700, lerp(0.5, 0.66, clamp(back, 0, 1.1)), {
    hair: 'defait', outfit: 'maison', ...POSE.rest, brow: u > 33 ? 1 : -1, mouth: u > 33.5 ? 'grin' : 'worry', happy: u > 35 ? 1 : 0,
    lookX: -0.8, blink: blinkAt(u, 47), breathe: Math.sin(u * 1.5), sway: u, jump: 0.25 * bump(u, 35.5, 0.5),
  });
  const ent = springU(u, 30, SPRING.bouncy);
  const talk = talkAt(u, 31, 33.5);
  stand(ctx, 'mireille', lerp(-300, 210, clamp(ent, 0, 1.05)), 1700, 0.64, {
    hair: 'knotless', ...POSE.phone, holdR: 'phone', mouth: talk > 0 ? 'talk' : 'grin', talk, lookX: 0.8, blink: blinkAt(u, 49),
    walk: u * Math.PI, walkAmt: 1 - clamp(ent), sway: 0.1 * Math.sin(u),
  });
  say(ctx, ['*Calme-toi* !', 'Regarde…'], 300, S.y + 60, springU(u, 31, SPRING.bouncy), 230, 900);
  const ak = springU(u, 33, SPRING.bouncy);
  if (ak > 0) {
    const url = 'tresseuses237.com', us = 88;
    ctx.save(); ctx.translate(W / 2, S.y + 470); ctx.rotate(-0.04); ctx.scale(clamp(ak, 0, 1.2), clamp(ak, 0, 1.2));
    const L = layout(ctx, url, font(us, 800, DISPLAY), -0.02 * us);
    card(ctx, -L.width / 2 - 30, -us * 0.9, L.width + 60, us * 1.25, 26, C.gold);
    text(ctx, url, 0, 0, font(us, 800, DISPLAY), C.ink, 'center', -0.02 * us);
    ctx.restore();
  }
  tag(ctx, u);
  const q = E.inCubic(prog(u, 39.4, 40));
  if (q > 0) { ctx.beginPath(); ctx.arc(210, 1100, q * 2200, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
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
    [74.5, true, ['Le mariage de ma sœur,', "c'est demain… Vous", 'êtes libre ?']],
    [77, false, ['Oui ! Ce soir à 18 h.', 'Je suis à 10 min', 'de chez vous.']],
    [80, true, ['Vous me sauvez !!!']],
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
  const fy = Math.max(y + 330, 1400);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, H); ctx.clip();
  person(ctx, drawClarisse, 290, fy - 90 * j, 0.8, { hair: 'defait', mouth: mt > 0 ? 'talk' : u > 79 ? 'grin' : 'worry', talk: mt, brow: u > 79 ? 1 : -1, happy: u > 81 ? 1 : 0, blink: blinkAt(u, 13), lookX: 0.6, sway: u });
  person(ctx, drawAicha, 800, fy, 0.8, { mouth: at > 0 ? 'talk' : 'smile', talk: at, happy: u > 81 ? 1 : 0, blink: blinkAt(u, 17), lookX: -0.6 });
  ctx.restore();
  wipeBraid(ctx, u, 83.3, 84);
}

// ---------------------------------------------------------------- G : la séance du soir  (u 84..98)
function sG(ctx, u) {
  ctx.save(); shake(ctx, u, 84, 8);
  salon(ctx, u);
  ctx.fillStyle = 'rgba(40,40,90,0.16)'; ctx.fillRect(0, 0, W, H);       // c'est le soir
  const p = E.inOutCubic(prog(u, 87, 95));
  full(ctx, 'aicha', W / 2 + 170, 400, 0.8, { ...POSE.braid(u * 0.5), happy: 1, mouth: 'smile', lookY: 0.9, blink: blinkAt(u, 19), sway: 0.08 * Math.sin(u) });
  ctx.fillStyle = C.ink; rrect(ctx, W / 2 - 200, 1330, 400, 50, 20); ctx.fill(); ctx.fillRect(W / 2 - 14, 1380, 28, 220); ctx.fillRect(W / 2 - 150, 1590, 300, 22);
  const MP = { sit: true, outfit: 'maison', ...POSE.rest, mouth: 'smile', blink: blinkAt(u, 21), lookY: -0.2, happy: u > 95.5 ? 1 : 0 };
  const mA = { ...MP, hair: 'defait', sway: u }, mB = { ...MP, hair: 'chignon', sway: 0.06 * Math.sin(u) };
  const [under, over, a] = p < 0.5 ? [mA, mB, 2 * p] : [mB, mA, 2 - 2 * p];
  full(ctx, 'clarisse', W / 2, 860, 0.8, under);
  if (a > 0) { ctx.save(); ctx.globalAlpha = a; full(ctx, 'clarisse', W / 2, 860, 0.8, over); ctx.restore(); }
  // horloge en accéléré : 18 h → 22 h
  const cx = W - 160, cy = 620, r = 80;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke();
  const hrs = 6 + 4 * prog(u, 85, 95);
  for (const [len, ang, lw] of [[44, (hrs / 12) * M.TAU, 10], [64, (hrs % 1) * M.TAU, 6]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); ctx.restore();
  }
  if (u < 95.8) caption(ctx, ['Le soir même, *18 h*…'], 1640, u, 84.3, { bg: C.green });
  else caption(ctx, ['*Magnifique* !'], 1640, u, 96, { bg: C.ink });
  sparkles(ctx, W / 2, 760, u, 95.5);
  tag(ctx, u);
  ctx.restore();
  wipeBraid(ctx, u, 97.3, 98);
}

// ---------------------------------------------------------------- H : le mariage  (u 98..110)
function sH(ctx, u) {
  ctx.save(); shake(ctx, u, 98, 8);
  tente(ctx, u);
  const turn = E.inOutCubic(prog(u, 100.6, 101.2));
  const guests = [[120, 1040, 0.72, '#6e4229', C.gold, 1], [330, 1000, 0.64, '#9a623f', null, 1], [750, 1000, 0.64, '#5c3621', '#6b2d8f', -1], [960, 1040, 0.72, '#7a4a2e', null, -1]];
  guests.forEach(([x, y, s, sk, wrap, dir], i) => invite(ctx, x, y + 6 * Math.sin(u * 2 + i), s, sk, lerp(0, dir, turn), wrap));
  // Ngono entre par le tapis rouge
  const wp = E.outCubic(prog(u, 98, 100.6));
  const walking = u < 100.6;
  stand(ctx, 'mireille', 150, 1800, 0.56, { hair: 'knotless', ...(u > 102 ? POSE.joy : POSE.rest), mouth: u > 101 ? 'grin' : 'smile', happy: u > 102 ? 1 : 0, lookX: 0.8, blink: blinkAt(u, 51), jump: 0.2 * bump(u, 102.6, 0.5) });
  stand(ctx, 'tata', 900, 1800, 0.58, { outfit: 'mariage', ...(u > 104.3 ? POSE.welcome : POSE.hips), mouth: talkAt(u, 104.5, 106.5) > 0 ? 'talk' : 'grin', talk: talkAt(u, 104.5, 106.5), happy: u > 106.5 ? 1 : 0, lookX: -0.8, blink: blinkAt(u, 53) });
  const nt = talkAt(u, 107, 108.6);
  stand(ctx, 'clarisse', W / 2, lerp(1980, 1800, wp), lerp(0.5, 0.66, wp), {
    hair: 'chignon', outfit: 'mariage', ...(u > 106.8 ? POSE.joy : POSE.rest), mouth: nt > 0 ? 'talk' : 'grin', talk: nt, happy: u > 101 && nt === 0 ? 1 : 0, blush: 0.6,
    blink: blinkAt(u, 55), walk: u * Math.PI, walkAmt: walking ? 1 : 0, sway: 0.1 * Math.sin(u),
  });
  sparkles(ctx, W / 2, 1100, u, 100.8, 12, 260);
  if (u < 104.4) say(ctx, ["C'est qui", '*ta tresseuse* ?!'], 300, S.y + 40, springU(u, 102, SPRING.bouncy), 330, 980);
  else if (u < 106.9) say(ctx, ["C'est *MA nièce* ça !"], W / 2 + 80, S.y + 60, springU(u, 104.5, SPRING.bouncy), 900, 1060, { hi: C.green });
  else {
    const ak = springU(u, 107, SPRING.bouncy);
    say(ctx, ['*tresseuses237.com* !'], W / 2, S.y + 60, ak, W / 2, 1000, { bg: C.gold, col: C.ink, hi: C.ink, size: 68 });
  }
  tag(ctx, u);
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
    if (u < 18) sA(ctx, u);
    else if (u < 30) sC(ctx, u);
    else if (u < 40) sD(ctx, u);
    else if (u < 74) sE(ctx, u, IMG);
    else if (u < 84) sF(ctx, u);
    else if (u < 98) sG(ctx, u);
    else if (u < 110) sH(ctx, u);
    else s9(ctx, u - 28, IMG);
  },
});
