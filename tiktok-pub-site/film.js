// Tresseuses du Cameroun — pub « Trouve ta tresseuse en 2 minutes » (9:16, 34 s), aux couleurs du site.
// Construction inspirée d'une pub de référence (accroche, mots plein écran, logo, téléphone, 3 étapes, garanties, fin).
// Fonction pure du temps : window.seek(t) peint l'image t. 120 bpm, 0,5 s par temps (u).
// La voix off (Raphaël) est ajoutée ensuite : chaque partie laisse de la place à la phrase du script.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';
import { drawClarisse, drawTata } from './persos.js';
import { drawFull, POSE } from './body.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;
const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', goldL: '#ffd66b', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3', red: '#c0392b', rose: '#e2558f' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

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
function rise(ctx, str, x, base, f, color, u, u0, dur = 0.6, align = 'left') {
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, base - 200, W, 240); ctx.clip();
  text(ctx, str, x, base + (1 - p) * 120, f, color, align);
  ctx.restore();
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
const HITS = [
  [0, 'ouverture', 'impact'],
  [3.5, '2 minutes', 'pop', { pitch: 'C#7' }],
  [7.4, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 2400 }],
  [8.5, 'knotless', 'pop', { pitch: 'E6' }],
  [11, 'fulani', 'pop', { pitch: 'A5' }],
  [13.5, 'nattes', 'pop', { pitch: 'E6' }],
  [15.5, 'près de chez toi', 'bell', { pitch: 'A6' }],
  [17.4, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 2400 }],
  [18.4, 'logo', 'impact'],
  [24, 'simple', 'pop', { pitch: 'E6' }],
  [26, 'étape 1', 'bell', { pitch: 'E6' }], [27.2, 'cadre', 'tick'],
  [32, 'étape 2', 'bell', { pitch: 'A6' }], [33.2, 'cadre', 'tick'], [36, 'glisse', 'whoosh', { len: 0.3, from: 2600, to: 700 }], [37.2, 'cadre', 'tick'],
  [40, 'étape 3', 'bell', { pitch: 'C#7' }], [41.2, 'cadre', 'tick'],
  [44, 'touche', 'blip', { pitch: 'A6' }], [45, 'message', 'pop', { pitch: 'C#7' }],
  [47.4, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 2400 }],
  [48.4, 'gratuit', 'impact'],
  [50.5, 'coche', 'pop', { pitch: 'E6' }], [52.5, 'coche', 'pop', { pitch: 'A6' }], [54.5, 'coche', 'pop', { pitch: 'C#7' }],
  [57.4, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 2400 }],
  [58.2, 'fin', 'impact'],
  [59.5, 'adresse', 'type', { len: 0.8, n: 9 }],
];

// ---------------------------------------------------------------- outils
function check(ctx, x, y, r, k) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(clamp(k, 0, 1.2), clamp(k, 0, 1.2));
  ctx.beginPath(); ctx.arc(0, 0, r, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill();
  ctx.strokeStyle = C.white; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.42, 0); ctx.lineTo(-r * 0.1, r * 0.32); ctx.lineTo(r * 0.45, -r * 0.3); ctx.stroke();
  ctx.restore();
}
function logoBadge(ctx, IMG, x, y, s) {
  if (s <= 0) return;
  ctx.beginPath(); ctx.arc(x, y, s / 2 + 14, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, s / 2, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill();
  if (IMG.logo) ctx.drawImage(IMG.logo, x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.8);
}
// Texte centré en plusieurs morceaux, *mot* en couleur hi.
function rich(ctx, str, x, y, size, col, hi, a = 1) {
  const f = font(size, 800, DISPLAY), plain = str.replace(/\*/g, '');
  let xx = x - layout(ctx, plain, f, -0.02 * size).width / 2;
  ctx.save(); ctx.globalAlpha *= a;
  str.split('*').forEach((p, j) => { if (!p) return; text(ctx, p, xx, y, f, j % 2 ? hi : col, 'left', -0.02 * size); xx += layout(ctx, p, f, -0.02 * size).width; });
  ctx.restore();
}
function pop(ctx, u, u0, fn, x, y) {
  const k = springU(u, u0, SPRING.bouncy);
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(clamp(k, 0, 1.15), clamp(k, 0, 1.15)); ctx.globalAlpha = clamp(k * 2); fn(); ctx.restore();
}
// carte portrait (illustration) avec étiquette
const LOOKS = [
  [drawMireille, { hair: 'knotless', mouth: 'smile', happy: 1 }, '#0f5a3a'],
  [drawClarisse, { hair: 'chignon', mouth: 'grin', happy: 1 }, '#f2b230'],
  [drawTata, { hair: 'tresses', mouth: 'grin', happy: 1 }, '#c0392b'],
  [drawAicha, { mouth: 'smile', happy: 1 }, '#0a3f28'],
];
function portraitCard(ctx, x, y, w, h, i, u) {
  const [fn, P, bg] = LOOKS[((i % 4) + 4) % 4];
  ctx.save(); rrect(ctx, x, y, w, h, 34); ctx.fillStyle = bg; ctx.fill(); ctx.clip();
  braid(ctx, y + h - 40, 40, 'rgba(255,255,255,0.25)', bg, 0);
  person(ctx, fn, x + w / 2, y + h * 0.52, w / 520, { ...P, blink: blinkAt(u, 5 + i), sway: u * 0.6 + i });
  ctx.restore();
}

// ---------------------------------------------------------------- 1 : accroche  (u 0..8)
function p1(ctx, u) {
  fill(ctx, C.bg);
  const cw = 300, ch = 400, gap = 26, top = 600;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 600, W, H - 600); ctx.clip();
  for (let c = 0; c < 3; c++) {
    const x = 45 + c * (cw + 30), dir = c % 2 ? 1 : -1;
    const off = (dir * u * 34) % (ch + gap);
    for (let r = -2; r < 5; r++) portraitCard(ctx, x, top + r * (ch + gap) + off, cw, ch, r + c * 2 + 8, u);
  }
  ctx.restore();
  // fondu haut et bas pour garder le titre lisible
  let g = ctx.createLinearGradient(0, 600, 0, 720); g.addColorStop(0, C.bg); g.addColorStop(1, 'rgba(246,247,242,0)'); ctx.fillStyle = g; ctx.fillRect(0, 600, W, 120);
  g = ctx.createLinearGradient(0, H - 260, 0, H); g.addColorStop(0, 'rgba(246,247,242,0)'); g.addColorStop(1, C.bg); ctx.fillStyle = g; ctx.fillRect(0, H - 260, W, 260);
  pop(ctx, u, 0.3, () => { rich(ctx, 'Et si tu trouvais', 0, 0, 74, C.ink, C.green); rich(ctx, '*ta tresseuse*…', 0, 92, 74, C.ink, C.green); }, W / 2, S.y + 150);
  pop(ctx, u, 3.5, () => { rrect(ctx, -300, -80, 600, 116, 30); ctx.fillStyle = C.gold; ctx.fill(); rich(ctx, 'en *2 minutes* ?', 0, 0, 72, C.ink, C.green); }, W / 2, S.y + 400);
  wipeBraid(ctx, u, 7.3, 8);
}

// ---------------------------------------------------------------- 2 : mots plein écran  (u 8..18)
function p2(ctx, u) {
  fill(ctx, C.green);
  braid(ctx, 0, 60, C.gold, C.green, -u * 30); braid(ctx, H - 60, 60, C.gold, C.green, u * 30);
  const words = [[8.5, 'knotless', 0], [11, 'fulani', 1], [13.5, 'nattes', 2]];
  let cur = 0; words.forEach(([a], i) => { if (u >= a) cur = i; });
  words.forEach(([a, w], i) => {
    const k = springU(u, a, SPRING.snappy);
    if (k <= 0) return;
    const y = S.y + 180 + i * 150, dim = i === cur && u < 15.5 ? 1 : 0.45;
    ctx.save(); ctx.globalAlpha = clamp(k) * dim; ctx.translate(lerp(-200, 0, clamp(k)), 0);
    rich(ctx, `Tes *${w}*.`, W / 2, y, 120, C.white, C.gold); ctx.restore();
  });
  // grand portrait qui change avec le mot
  const pk = springU(u, words[cur][0], SPRING.bouncy);
  if (u > 8.5) {
    const s = clamp(pk, 0, 1.1), cx = W / 2, cy = 1240, r = 330 * s;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    const [fn, P] = LOOKS[cur]; person(ctx, fn, cx, cy + 90, 1.05 * s, { ...P, blink: blinkAt(u, 9), sway: u });
    ctx.restore();
    ctx.save(); ctx.lineWidth = 14; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  pop(ctx, u, 15.5, () => { rrect(ctx, -380, -96, 760, 136, 34); ctx.fillStyle = C.gold; ctx.fill(); rich(ctx, 'Près de *chez toi*.', 0, 0, 84, C.ink, C.green); }, W / 2, 1700);
  wipeBraid(ctx, u, 17.3, 18);
}

// ---------------------------------------------------------------- 3 : le logo  (u 18..24)
function p3(ctx, u, IMG) {
  fill(ctx, C.bg);
  ctx.save(); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(W / 2, H / 2 - 100, 520 + 20 * Math.sin(u * 2), 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.restore();
  rise(ctx, 'VOICI', W / 2, 560, font(44, 700, UI), C.grey, u, 17.9, 0.5, 'center');
  const lk = springU(u, 17.8, SPRING.bouncy);
  logoBadge(ctx, IMG, W / 2, 820, 330 * clamp(lk, 0, 1.15));
  rise(ctx, 'Tresseuses', W / 2, 1150, font(118, 800, DISPLAY), C.green, u, 19, 0.6, 'center');
  rise(ctx, 'du Cameroun', W / 2, 1270, font(118, 800, DISPLAY), C.green, u, 19.3, 0.6, 'center');
  rise(ctx, 'Ta tresseuse, près de chez toi', W / 2, 1380, font(52, 600, UI), C.grey, u, 20.2, 0.6, 'center');
  sparkles(ctx, W / 2, 820, u, 18.4, 12, 220);
}

// ---------------------------------------------------------------- 4 : les 3 étapes sur le vrai site  (u 24..48)
const ETAPES = [
  ['e1', 26, [0.0256, 0.3197, 0.9744, 0.5803]],
  ['e3', 32, [0.0359, 0.3265, 0.9641, 0.5735]],
  ['e4', 36, [0.0256, 0.3138, 0.9744, 0.5862]],
  ['e5', 40, [0.0667, 0.4026, 0.5692, 0.4974]],
];
const TITRES = [[24, 'C\'est *simple*.'], [26, '*1.* Tu choisis ta ville.'], [32, '*2.* Tu compares photos,', 'prix et avis.'], [40, '*3.* Tu lui écris', 'sur WhatsApp.']];
function p4(ctx, u, IMG) {
  fill(ctx, C.bg);
  braid(ctx, H - 70, 70, C.gold, C.green, u * 26);
  // titre
  let ti = 0; TITRES.forEach(([a], i) => { if (u >= a) ti = i; });
  const [ta, l1, l2] = TITRES[ti];
  const tk = springU(u, ta, SPRING.snappy);
  ctx.save(); ctx.globalAlpha = clamp(tk); ctx.translate(0, (1 - clamp(tk)) * 40);
  rich(ctx, l1, W / 2, S.y + 70, 68, C.ink, C.green); if (l2) rich(ctx, l2, W / 2, S.y + 152, 68, C.ink, C.green);
  ctx.restore();
  // frise des étapes à gauche
  const steps = [[26, 'Ville'], [32, 'Compare'], [40, 'WhatsApp']];
  const tx = 115, ty0 = 720, dy = 330;
  ctx.save(); ctx.strokeStyle = C.mute; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(tx, ty0); ctx.lineTo(tx, ty0 + 2 * dy); ctx.stroke();
  const fillp = clamp((u - 26) / 16); ctx.strokeStyle = C.green; ctx.beginPath(); ctx.moveTo(tx, ty0); ctx.lineTo(tx, ty0 + 2 * dy * fillp); ctx.stroke(); ctx.restore();
  steps.forEach(([a, lab], i) => {
    const y = ty0 + i * dy, on = u >= a, done = i < steps.length - 1 ? u >= steps[i + 1][0] : u >= 46;
    const k = on ? 1 + 0.25 * bump(u, a, 0.3) : 1;
    ctx.save(); ctx.translate(tx, y); ctx.scale(k, k);
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, M.TAU); ctx.fillStyle = on ? C.green : C.white; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = on ? C.gold : C.mute; ctx.stroke();
    ctx.restore();
    if (done) check(ctx, tx, y, 50, springU(u, i < 2 ? steps[i + 1][0] : 46, SPRING.bouncy));
    else text(ctx, String(i + 1), tx, y + 20, font(56, 800, DISPLAY), on ? C.white : C.grey, 'center');
    text(ctx, lab, tx, y + 92, font(28, 700, UI), on ? C.green : C.grey, 'center');
  });
  // téléphone
  const pk = springU(u, 24.2, SPRING.snappy);
  const pw = 700, ph = 1150, px = W - pw - 40, py = lerp(H + 100, S.y + 250, clamp(pk, 0, 1.1));
  let k = 0; for (let i = 0; i < ETAPES.length; i++) if (u >= ETAPES[i][1]) k = i;
  phoneFrame(ctx, px, py, pw, ph, (c, x, y, w, h) => {
    for (const j of [k - 1, k]) {
      if (j < 0) continue;
      const [key, a, box] = ETAPES[j], img = IMG[key];
      const sl = E.inOutCubic(prog(u, ETAPES[k][1] - 0.2, ETAPES[k][1] + 0.3));
      const dx = j === k ? (k ? (1 - sl) * w : 0) : -sl * w;
      if (j < k && sl >= 1) continue;
      if (!img) continue;
      const ih = w * img.height / img.width;
      c.drawImage(img, x + dx, y + 30, w, ih);
      const fp = E.outCubic(prog(u, a + 1.2, a + 2));
      if (fp > 0 && j === k) {
        const bx = x + dx + box[0] * w - 8, by = y + 30 + box[1] * ih - 8, bw = (box[2] - box[0]) * w + 16, bh = (box[3] - box[1]) * ih + 16;
        c.save(); c.lineWidth = 9; c.strokeStyle = C.red; c.lineCap = 'round';
        const per = 2 * (bw + bh); c.setLineDash([per * fp, per]); rrect(c, bx, by, bw, bh, 18); c.stroke(); c.restore();
      }
      if (key === 'e5' && j === k) {
        const bx = x + box[0] * w, by = y + 30 + box[1] * ih, bw = (box[2] - box[0]) * w, bh = (box[3] - box[1]) * ih;
        const fin = E.outCubic(prog(u, 43, 43.8)), fout = E.inCubic(prog(u, 44.4, 45));
        if (fin > 0 && fout < 1) finger(c, bx + bw * 0.6 + lerp(200, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(300, 0, fin) + 300 * fout, 0.8);
        const zp = bump(u, 44, 0.35);
        if (zp > 0) { c.save(); c.fillStyle = `rgba(242,178,48,${0.5 * zp})`; rrect(c, bx, by, bw, bh, 18); c.fill(); c.restore(); }
        bubble(c, ['Bonjour Aïcha Tresses, je vous', 'ai trouvée sur Tresseuses du', 'Cameroun. Je voudrais me', 'faire tresser.'], x + 24, y + h - 320, w - 48, true, springU(u, 45, SPRING.bouncy), 36);
      }
    }
  });
  text(ctx, 'Écrans réels du site, profil d\'exemple', W / 2, H - 100, font(26, 600, UI), C.grey, 'center');
  wipeBraid(ctx, u, 47.3, 48);
}

// ---------------------------------------------------------------- 5 : gratuit  (u 48..58)
function p5(ctx, u) {
  fill(ctx, C.bg);
  pop(ctx, u, 48.4, () => { rich(ctx, 'Et pour toi,', 0, 0, 80, C.ink, C.green); rich(ctx, "c'est *gratuit*.", 0, 100, 96, C.ink, C.green); }, W / 2, S.y + 190);
  const items = [[50.5, 'Gratuit pour les clientes'], [52.5, 'Sans compte'], [54.5, 'Sans intermédiaire', 'ni commission']];
  items.forEach(([a, l1, l2], i) => {
    const k = springU(u, a, SPRING.snappy);
    if (k <= 0) return;
    const y = 620 + i * 260, x = 90, w = W - 180, h = 200;
    ctx.save(); ctx.globalAlpha = clamp(k); ctx.translate((1 - clamp(k)) * 160, 0);
    ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; card(ctx, x, y, w, h, 34, C.white); ctx.shadowColor = 'transparent';
    ctx.fillStyle = C.gold; rrect(ctx, x, y, 16, h, [34, 0, 0, 34]); ctx.fill();
    const sz = 54;
    if (l2) { text(ctx, l1, x + 60, y + 88, font(sz, 800, DISPLAY), C.ink); text(ctx, l2, x + 60, y + 152, font(sz, 800, DISPLAY), C.ink); }
    else text(ctx, l1, x + 60, y + 120, font(sz, 800, DISPLAY), C.ink);
    ctx.restore();
    check(ctx, x + w - 90, y + h / 2, 52, springU(u, a + 0.5, SPRING.bouncy));
  });
  // Aïcha, le profil d'exemple, sourit en bas
  const ak = springU(u, 51, SPRING.bouncy);
  if (ak > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 1420, W, 420); ctx.clip(); person(ctx, drawAicha, W / 2, lerp(1900, 1640, clamp(ak, 0, 1.05)), 0.78, { happy: 1, mouth: 'grin', blink: blinkAt(u, 31), sway: u }); ctx.restore(); }
  braid(ctx, 1830, 90, C.gold, C.green, u * 26);
  wipeBraid(ctx, u, 57.3, 58);
}

// ---------------------------------------------------------------- 6 : fin  (u 58..68)
function p6(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 58.2, 10);
  fill(ctx, C.green);
  braid(ctx, 0, 70, C.gold, C.green, -u * 30); braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  logoBadge(ctx, IMG, W / 2, S.y + 330, 240 * clamp(springU(u, 58.2, SPRING.bouncy), 0, 1.15));
  rise(ctx, 'Trouve ta tresseuse sur', W / 2, S.y + 620, font(66, 800, DISPLAY), C.white, u, 58.8, 0.6, 'center');
  const url = 'tresseuses237.com';
  const us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 140, -0.02);
  const f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us);
  const ux = (W - L.width) / 2, uy = S.y + 830;
  if (u > 59.4) card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  L.glyphs.forEach((g, j) => {
    const a = 59.5 + j * 0.094, p = E.outBack(prog(u, a, a + 0.35), 2);
    if (p > 0) glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p);
  });
  const ck = springU(u, 62, SPRING.bouncy);
  if (ck > 0) {
    text(ctx, 'Gratuit pour les clientes', W / 2, uy + 190, font(fitSize(ctx, 'Gratuit pour les clientes', 800, DISPLAY, S.w, 70) * clamp(ck, 0, 1.1), 800, DISPLAY), C.white, 'center');
    text(ctx, 'Tresseuses : inscription gratuite', W / 2, uy + 270, font(46 * clamp(ck, 0, 1.1), 600, UI), C.mute, 'center');
  }
  const pk = springU(u, 63, SPRING.bouncy);
  if (pk > 0) [[0, W / 2 - 300], [1, W / 2 - 100], [2, W / 2 + 100], [3, W / 2 + 300]].forEach(([i, x]) => {
    const cy = uy + 480, r = 86 * clamp(pk, 0, 1.1);
    const [fn, P] = LOOKS[i];
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, fn, x, cy + 34, 0.33, { ...P, blink: blinkAt(u, 40 + i) }); ctx.restore();
    ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- montage
M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 700, UI), font(40, 600, UI), font(40, 500, UI)],
  images: { e1: 'assets/shots/e1.png', e3: 'assets/shots/e3.png', e4: 'assets/shots/e4.png', e5: 'assets/shots/e5.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 8) p1(ctx, u);
    else if (u < 18) p2(ctx, u);
    else if (u < 24) p3(ctx, u, IMG);
    else if (u < 48) p4(ctx, u, IMG);
    else if (u < 58) p5(ctx, u);
    else p6(ctx, u, IMG);
  },
});
