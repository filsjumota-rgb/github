// Tresseuses du Cameroun — TikTok « clientes Noël » (33 tresseuses, neige) : fonction pure du temps. window.seek(t) peint l'image t.
// Minutage en temps (u) sur la grille mesurée (120 bpm, 0,5 s par temps, drop au temps 12). Plan : docs/shotlist.md.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', wa: '#25d366' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;                       // zone sûre TikTok

const HITS = [
  [0, 'Besoin de', 'impact'],
  [1.5, 'tresses', 'pop', { pitch: 'E6' }],
  [3, 'pour les fêtes', 'pop', { pitch: 'A6' }],
  [5.5, 'tresse monte', 'whoosh', { len: 0.45, from: 500, to: 2600 }],
  [6, 'Trouvez', 'thud'],
  [7.5, 'capture ville', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [9, 'Douala tapé', 'type', { len: 0.6, n: 6 }],
  [10.5, 'Douala validé', 'bell', { pitch: 'E6' }],
  [11.5, 'coupe', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [12, 'DROP fiche', 'impact'],
  [14, 'styles', 'tick'],
  [15, 'styles 2', 'tick'],
  [16, 'prix surligné', 'bell', { pitch: 'A6' }],
  [19.75, 'coupe', 'whoosh', { len: 0.3, from: 700, to: 2600 }],
  [20, 'WhatsApp', 'thud'],
  [23, 'doigt touche', 'blip', { pitch: 'A6' }],
  [24, 'bulle message', 'pop', { pitch: 'C#7' }],
  [27.4, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 3000 }],
  [28, '20 tresseuses', 'impact'],
  [28.5, 'compteur', 'coins'],
  [30, 'GRATUIT', 'impact'],
  [32, 'fin logo', 'impact'],
  [32.25, 'adresse', 'type', { len: 0.8, n: 9 }],
  [34, 'gratuit clientes', 'bell', { pitch: 'A6' }],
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
function dropWord(ctx, str, x, base, size, color, u, u0, { stag = 0.035, cfg = SPRING.bouncy, from = -220, track = -0.03, align = 'left' } = {}) {
  const f = font(size, 800, DISPLAY), L = layout(ctx, str, f, track * size);
  const x0 = align === 'center' ? x - L.width / 2 : x;
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * stag, cfg);
    if (k <= 0 || g.ch === ' ') return;
    glyph(ctx, g.ch, x0 + g.cx, base + (1 - k) * from, f, color, 1, lerp(1.25, 1, clamp(k)));
  });
  return L;
}
function rise(ctx, str, x, base, f, color, u, u0, dur = 0.6, align = 'left') {
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, base - 200, W, 240); ctx.clip();
  text(ctx, str, x, base + (1 - p) * 120, f, color, align);
  ctx.restore();
}
function card(ctx, x, y, w, h, r = 34, col = C.white) { rrect(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
// Capture du vrai site dans une carte blanche à coins arrondis, ombre portée.
function shot(ctx, img, x, y, w, { r = 36, pad = 10 } = {}) {
  const h = w * img.height / img.width;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.30)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  card(ctx, x - pad, y - pad, w + 2 * pad, h + 2 * pad, r + pad); ctx.restore();
  ctx.save(); rrect(ctx, x, y, w, h, r); ctx.clip(); ctx.drawImage(img, x, y, w, h); ctx.restore();
  return h;
}
function finger(ctx, x, y, s = 1) {
  ctx.save(); ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(x, y, 46 * s, 0, M.TAU); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = C.white; ctx.stroke(); ctx.restore();
}
function ringPulse(ctx, x, y, w, h, r, u, u0, col = C.gold) {
  const rp = prog(u, u0, u0 + 1.1);
  if (rp <= 0 || rp >= 1) return;
  const g = 6 + rp * 60;
  ctx.save(); ctx.globalAlpha = 1 - rp; ctx.lineWidth = 10; ctx.strokeStyle = col;
  rrect(ctx, x - g, y - g, w + 2 * g, h + 2 * g, r + g); ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------- S1 accroche  (u 0..6)
function s1(ctx, u) {
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  const size = 190, b = S.y + 600;
  dropWord(ctx, 'Besoin de', S.x, b, size * 0.8, C.white, u, -0.2, { stag: 0.03 });
  // « tresses » s'écrase en or, puis respire
  const tk = springU(u, 1.35, SPRING.bouncy);
  if (tk > 0) {
    const sq = 1 + 0.16 * wobble(u * 0.5 - 0.75, 2.2, 5);
    const f = font(size * 1.25, 800, DISPLAY), L = layout(ctx, 'tresses', f, -0.04 * size);
    ctx.save(); ctx.translate(S.x + L.width / 2, b + size * 1.25);
    ctx.scale(lerp(1.8, 1, clamp(tk)) / sq, lerp(1.8, 1, clamp(tk)) * sq);
    L.glyphs.forEach((g) => glyph(ctx, g.ch, -L.width / 2 + g.cx, 0, f, C.gold));
    ctx.restore();
  }
  dropWord(ctx, 'pour les fêtes ?', S.x, b + size * 2.3, size * 0.62, C.white, u, 2.9, { stag: 0.025 });
  // petit tampon « Noël · Nouvel An »
  const nk = springU(u, 3.9, SPRING.bouncy);
  if (nk > 0) {
    const tw = 520, th = 100, tx = S.x, ty = b + size * 2.3 + 70;
    ctx.save(); ctx.translate(tx + tw / 2, ty + th / 2); ctx.scale(nk, nk); ctx.rotate(-0.05);
    card(ctx, -tw / 2, -th / 2, tw, th, 50, C.gold);
    text(ctx, 'Noël · Nouvel An', 0, 20, font(54, 800, DISPLAY), C.ink, 'center');
    ctx.restore();
  }
  const w = E.inOutCubic(prog(u, 5.3, 6));
  if (w > 0) {
    const top = lerp(H - 120, -140, w);
    ctx.fillStyle = C.deep; ctx.fillRect(0, top + 120, W, H);
    braid(ctx, top, 120, C.gold, C.green, u * 30);
  }
}

// ---------------------------------------------------------------- S2 Douala  (u 6..12)
function s2(ctx, u, IMG) {
  fill(ctx, C.deep);
  dropWord(ctx, 'Trouvez une', S.x, S.y + 200, 120, C.white, u, 5.8, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, 'tresseuse', S.x, S.y + 330, 120, C.white, u, 6.1, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, 'près de vous', S.x, S.y + 510, fitSize(ctx, 'près de vous', 800, DISPLAY, S.w, 150), C.gold, u, 9.9, { stag: 0.04 });
  const img = IMG.ville; if (!img) return;
  const k = springU(u, 7.3, SPRING.snappy);
  const w = 940, x = lerp(W + 100, (W - w) / 2, clamp(k, 0, 1.1)), y = S.y + 640;
  const rot = lerp(0.12, 0, clamp(k));
  ctx.save(); ctx.translate(x + w / 2, y); ctx.rotate(rot); ctx.translate(-(x + w / 2), -y);
  const sx = w / img.width;
  shot(ctx, img, x, y, w);
  // le choix de la ville passe à « Douala », lettre par lettre (le texte d'origine est caché)
  const bx = x + 50 * sx, by = y + 76 * sx, bw = 1070 * sx, bh = 130 * sx;
  const tp = prog(u, 9, 9.6);
  if (tp > 0) {
    ctx.fillStyle = C.white; ctx.fillRect(bx + 20 * sx, by + 12 * sx, 820 * sx, bh - 24 * sx);
    const n = Math.ceil(tp * 6);
    text(ctx, 'Douala'.slice(0, n), bx + 50 * sx, by + 84 * sx, font(52 * sx * 1.12, 500, UI), C.ink);
    if (tp < 1 && Math.floor(u * 4) % 2 === 0) { ctx.fillStyle = C.green; ctx.fillRect(bx + 50 * sx + layout(ctx, 'Douala'.slice(0, n), font(52 * sx * 1.12, 500, UI)).width + 4, by + 34 * sx, 4, 64 * sx); }
    const ok = prog(u, 10.4, 10.7);
    if (ok > 0) { ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = C.green; ctx.globalAlpha = ok; rrect(ctx, bx, by, bw, bh, 22 * sx); ctx.stroke(); ctx.restore(); }
  }
  ringPulse(ctx, bx, by, bw, bh, 22 * sx, u, 10.4);
  const fin = E.outCubic(prog(u, 8.2, 8.9)), fout = E.inCubic(prog(u, 9.3, 9.9));
  if (fin > 0 && fout < 1) finger(ctx, bx + bw * 0.7 + lerp(240, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(380, 0, fin) + 300 * fout, 1 - 0.15 * M.bump(u, 9, 0.3));
  ctx.restore();
  // coupe : la capture file vers la gauche
  const q = E.inCubic(prog(u, 11.5, 12));
  if (q > 0) { ctx.fillStyle = C.gold; ctx.fillRect(W * (1 - q), 0, W * q + 2, H); }
}

// ---------------------------------------------------------------- S3 DROP : styles et prix  (u 12..20)
function s3(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 12, 18);
  fill(ctx, C.gold);
  braid(ctx, H - 90, 90, C.green, C.gold, u * 26);
  dropWord(ctx, 'Voyez ses styles', S.x, S.y + 140, 104, C.ink, u, 11.85, { stag: 0.018, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, 'et ses prix', S.x, S.y + 260, 104, C.green, u, 12.3, { stag: 0.025, cfg: SPRING.snappy, from: -120 });
  const img = IMG.fiche; if (!img) { ctx.restore(); return; }
  const k = springU(u, 12.0, SPRING.bouncy);
  const w = 900, x = (W - w) / 2, y = lerp(H + 50, S.y + 380, clamp(k, 0, 1.15));
  const rot = lerp(-0.1, 0, clamp(k)) + 0.015 * wobble(u * 0.5 - 6.2, 1.6, 3);
  const sx = w / img.width, h = img.height * sx;
  const z = springKeys(u, [[15.6, 1], [16.4, 1.04]], SPRING.gentle);
  const px = x + 50 * sx, py = y + 470 * sx, pw = 470 * sx, ph = 70 * sx;   // ligne « À partir de 3 000 FCFA »
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-(x + w / 2), -(y + h / 2));
  M.zoomAbout(ctx, z, px + pw / 2, py + ph / 2);
  shot(ctx, img, x, y, w, { r: 28 });
  // les étiquettes de styles s'allument une à une
  [[14, 310, 282, 300, 76], [14.5, 628, 282, 326, 76], [15, 50, 378, 330, 72]].forEach(([u0, cx, cy, cw, ch]) => {
    const g = M.bump(u, u0 + 0.2, 0.45);
    if (g > 0) { ctx.save(); ctx.globalAlpha = 0.9 * g; ctx.lineWidth = 7; ctx.strokeStyle = C.gold; rrect(ctx, x + cx * sx - 4, y + cy * sx - 4, cw * sx + 8, ch * sx + 8, 40 * sx); ctx.stroke(); ctx.restore(); }
  });
  // surligneur or derrière le prix (mode multiply : le texte reste lisible)
  const hp = E.outCubic(prog(u, 16, 16.6));
  if (hp > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = C.gold;
    rrect(ctx, px - 14, py - 6, (pw + 28) * hp, ph + 12, 14); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  // pastille « dès 3 000 FCFA »
  const bk = springU(u, 16.8, SPRING.bouncy);
  if (bk > 0) {
    const r = 140, cx = x + w - 110, cy = y + h + 90;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.12 + 0.08 * wobble(u * 0.5 - 8.4, 2, 4)); ctx.scale(bk, bk);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill();
    text(ctx, 'dès', 0, -52, font(46, 600, UI), C.mute, 'center');
    text(ctx, '3 000', 0, 30, font(96, 800, DISPLAY), C.gold, 'center', -2);
    text(ctx, 'FCFA', 0, 92, font(48, 800, DISPLAY), C.white, 'center');
    ctx.restore();
  }
  rise(ctx, 'Box braids, knotless…', S.x, y + h + 110, font(50, 600, UI), C.ink, u, 17.2, 0.6);
  ctx.restore();
}

// ---------------------------------------------------------------- S4 WhatsApp  (u 20..28)
function s4(ctx, u, IMG) {
  fill(ctx, C.green);
  const ek = E.outCubic(prog(u, 19.75, 20.3));
  dropWord(ctx, 'Écrivez-lui', S.x, S.y + 140, 120, C.white, u, 19.8, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, 'sur WhatsApp', S.x, S.y + 270, 120, C.gold, u, 20.2, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  const img = IMG.contact; if (!img) return;
  const w = 920, x = lerp(-W, (W - w) / 2, ek), y = S.y + 440;
  const sx = w / img.width, h = img.height * sx;
  const bx = x + 99 * sx, by = y + 458 * sx, bw = 542 * sx, bh = 122 * sx;   // bouton « Écrire sur WhatsApp »
  const z = springKeys(u, [[21.2, 1], [22.4, 1.05]], SPRING.gentle) * lerp(1, 0.9, E.inOutCubic(prog(u, 23.6, 24.4)));
  ctx.save(); M.zoomAbout(ctx, z, bx + bw / 2, by + bh / 2);
  shot(ctx, img, x, y, w, { r: 30 });
  const press = M.bump(u, 23.05, 0.35);
  if (press > 0) { ctx.save(); ctx.fillStyle = `rgba(242,178,48,${0.4 * press})`; rrect(ctx, bx, by, bw, bh, 22 * sx); ctx.fill(); ctx.restore(); }
  ringPulse(ctx, bx, by, bw, bh, 22 * sx, u, 21.5);
  ringPulse(ctx, bx, by, bw, bh, 22 * sx, u, 23.05);
  const fin = E.outCubic(prog(u, 22.2, 23)), fout = E.inCubic(prog(u, 23.5, 24.2));
  if (fin > 0 && fout < 1) finger(ctx, bx + bw * 0.62 + lerp(260, 0, fin) + 200 * fout, by + bh * 0.6 + lerp(420, 0, fin) + 300 * fout, 1 - 0.15 * press);
  ctx.restore();
  // la bulle du vrai message prérempli par le site apparaît
  const mk = springU(u, 23.9, SPRING.bouncy);
  if (mk > 0) {
    const mw = 860, mx = W - S.x - mw + 40, my = y + h + 24;
    const lines = ['Bonjour, je vous ai trouvée sur', 'Tresseuses du Cameroun.', 'Je voudrais me faire tresser.'];
    const mh = 70 + lines.length * 64 + 40;
    ctx.save(); ctx.translate(mx + mw, my + mh); ctx.scale(clamp(mk, 0, 1.2), clamp(mk, 0, 1.2)); ctx.translate(-(mx + mw), -(my + mh));
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    card(ctx, mx, my, mw, mh, 36, '#d9fdd3'); ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.moveTo(mx + mw - 30, my + mh - 4); ctx.lineTo(mx + mw + 26, my + mh + 6); ctx.lineTo(mx + mw - 6, my + mh - 46); ctx.fillStyle = '#d9fdd3'; ctx.fill();
    lines.forEach((l, i) => text(ctx, l, mx + 44, my + 92 + i * 64, font(48, 500, UI), C.ink));
    ctx.save(); ctx.strokeStyle = '#53bdeb'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const dx of [0, 18]) { const cx = mx + mw - 90 + dx, cy = my + mh - 36; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 10, cy + 10); ctx.lineTo(cx + 30, cy - 12); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
  }
  rise(ctx, 'Sans intermédiaire.', S.x, S.y + 360, font(52, 600, UI), C.mute, u, 21, 0.6);
  const q = E.inCubic(prog(u, 27.4, 28));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- S5 20 tresseuses + gratuit  (u 28..32)
function s5(ctx, u) {
  ctx.save(); shake(ctx, u, 28, 18); shake(ctx, u, 30, 14);
  fill(ctx, C.gold);
  const n = Math.round(33 * E.outCubic(prog(u, 28.2, 29.4)));
  const k = springU(u, 27.95, SPRING.bouncy);
  if (k > 0) {
    ctx.save(); ctx.translate(W / 2, S.y + 520); ctx.scale(lerp(1.6, 1, clamp(k)), lerp(1.6, 1, clamp(k)));
    text(ctx, String(n), 0, 0, font(440, 800, DISPLAY), C.ink, 'center', -12); ctx.restore();
  }
  rise(ctx, 'tresseuses au Cameroun', W / 2, S.y + 640, font(fitSize(ctx, 'tresseuses au Cameroun', 800, DISPLAY, S.w, 96), 800, DISPLAY), C.green, u, 28.4, 0.6, 'center');
  const gk = springU(u, 29.95, SPRING.bouncy);
  if (gk > 0) {
    const tw = 820, th = 190, cy = S.y + 900;
    ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(-0.06); ctx.scale(lerp(2, 1, clamp(gk)), lerp(2, 1, clamp(gk)));
    card(ctx, -tw / 2, -th / 2, tw, th, 30, C.green);
    text(ctx, '100 % GRATUIT', 0, 34, font(fitSize(ctx, '100 % GRATUIT', 800, DISPLAY, tw - 80, 110), 800, DISPLAY), C.gold, 'center');
    ctx.restore();
    rise(ctx, 'pour les clientes', W / 2, cy + 190, font(60, 700, UI), C.ink, u, 30.4, 0.6, 'center');
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S6 fin  (u 32..40)
function s6(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 32, 14);
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  const lk = springU(u, 31.6, SPRING.bouncy);
  if (IMG.logo && lk > 0) {
    const s = 260 * lk, lx = W / 2, ly = S.y + 300;
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, s / 2 + 12, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.restore();
    ctx.drawImage(IMG.logo, lx - s / 2, ly - s / 2, s, s);
  }
  rise(ctx, 'Tresseuses du Cameroun', W / 2, S.y + 520, font(60, 800, DISPLAY), C.white, u, 32.0, 0.6, 'center');
  const url = 'tresseuses237.com';
  const us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 140, -0.02);
  const f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us);
  const ux = (W - L.width) / 2, uy = S.y + 760;
  card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  const shown = Math.floor(prog(u, 31.8, 33.4) * url.length + 1.0001);
  L.glyphs.forEach((g, j) => {
    if (j >= shown) return;
    const p = E.outBack(prog(u, 31.8 + j * 0.094, 31.8 + j * 0.094 + 0.35), 2);
    glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p);
  });
  const ck = springU(u, 33.9, SPRING.bouncy);
  if (ck > 0) {
    text(ctx, 'Gratuit pour les clientes', W / 2, uy + 190, font(fitSize(ctx, 'Gratuit pour les clientes', 800, DISPLAY, S.w, 76) * ck, 800, DISPLAY), C.white, 'center');
    text(ctx, 'Photos · Prix · WhatsApp', W / 2, uy + 270, font(50 * ck, 600, UI), C.mute, 'center');
  }
  const ak = prog(u, 34.5, 35);
  if (ak > 0) {
    const ay = uy + 360 + 18 * Math.abs(Math.sin((u - 34.5) * Math.PI));
    ctx.save(); ctx.globalAlpha = ak; ctx.strokeStyle = C.gold; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(W / 2, ay); ctx.lineTo(W / 2, ay + 90); ctx.moveTo(W / 2 - 40, ay + 50); ctx.lineTo(W / 2, ay + 90); ctx.lineTo(W / 2 + 40, ay + 50); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}


// ---------------------------------------------------------------- neige (flocons cristal, comme sur le site)
const FLAKES = (() => { const R = M.mulberry32(237);
  return Array.from({ length: 26 }, () => ({ x: R() * W, y0: R() * H, sz: 18 + R() * 34, v: 70 + R() * 90, sway: 20 + R() * 40, ph: R() * 6.28, rot: R() * 6.28, rv: (R() - 0.5) * 0.8, a: 0.55 + R() * 0.4 })); })();
function crystal(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r);
    for (const f of [0.45, 0.72]) { const bx = c * r * f, by = s * r * f, b = r * 0.28 * (1.1 - f);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.8) * b, by + Math.sin(a + 0.8) * b);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.8) * b, by + Math.sin(a - 0.8) * b); } }
  ctx.stroke();
}
function snow(ctx, t) {
  ctx.save(); ctx.lineCap = 'round';
  for (const f of FLAKES) {
    const y = ((f.y0 + f.v * t) % (H + 120)) - 60, x = f.x + Math.sin(t * 0.9 + f.ph) * f.sway;
    ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot + f.rv * t); ctx.globalAlpha = f.a;
    ctx.strokeStyle = 'rgba(19,40,29,.35)'; ctx.lineWidth = Math.max(4, f.sz * 0.16); crystal(ctx, f.sz / 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, f.sz * 0.08); crystal(ctx, f.sz / 2);
    ctx.restore();
  }
  ctx.restore();
}

M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 600, UI)],
  images: { ville: 'assets/shots/ville.png', fiche: 'assets/shots/fiche.png', contact: 'assets/shots/contact.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 6) s1(ctx, u);
    else if (u < 12) s2(ctx, u, IMG);
    else if (u < 20) s3(ctx, u, IMG);
    else if (u < 28) s4(ctx, u, IMG);
    else if (u < 32) s5(ctx, u);
    else s6(ctx, u, IMG);
    snow(ctx, t);
  },
});
