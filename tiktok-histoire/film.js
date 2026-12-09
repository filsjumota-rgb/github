// Tresseuses du Cameroun — TikTok « histoire » : Mireille (cliente) trouve Aïcha (tresseuse) sur le site.
// Fonction pure du temps : window.seek(t) peint l'image t. 120 bpm, 0,5 s par temps (u), 90 temps = 45 s.
// Plan : docs/shotlist.md. Personnages : chars.js.
import * as M from './lib/motion.js';
import { drawMireille, drawAicha } from './chars.js';

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, fitSize, bump, hash01 } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63', cream: '#fcefd0', bg: '#f6f7f2', bubbleMe: '#d9fdd3' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;

const HITS = [
  [0, 'ouverture', 'impact'],
  [1.5, 'calendrier', 'thud'],
  [3, 'pas de tresseuse', 'pop', { pitch: 'E5' }],
  [5.5, 'transition', 'whoosh', { len: 0.4, from: 500, to: 2600 }],
  [6, 'téléphone', 'blip', { pitch: 'A6' }],
  [8, 'découvre', 'bell', { pitch: 'E6' }],
  [12, 'DROP site', 'impact'],
  [15, 'Douala tapé', 'type', { len: 0.6, n: 6 }],
  [17, 'Douala ok', 'bell', { pitch: 'A6' }],
  [20, 'fiche', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [26, 'profil Aïcha', 'thud'],
  [30, 'prix', 'tick'],
  [36, 'coupe', 'whoosh', { len: 0.3, from: 700, to: 2600 }],
  [39, 'touche WhatsApp', 'blip', { pitch: 'A6' }],
  [40, 'message prêt', 'pop', { pitch: 'C#7' }],
  [44, 'notification', 'impact'],
  [44.25, 'vibre', 'tick'],
  [44.75, 'vibre 2', 'tick'],
  [47, 'Aïcha surprise', 'bell', { pitch: 'E6' }],
  [50, 'chat 1', 'pop', { pitch: 'E6' }],
  [53, 'chat 2', 'pop', { pitch: 'A5' }],
  [56, 'chat 3', 'pop', { pitch: 'E6' }],
  [59, 'chat 4', 'pop', { pitch: 'A5' }],
  [61.6, 'transition', 'whoosh', { len: 0.4, from: 600, to: 3000 }],
  [62, 'samedi', 'impact'],
  [66, 'tic', 'tick'], [68, 'tac', 'tick'], [70, 'tic', 'tick'],
  [74, 'résultat', 'bell', { pitch: 'A6' }],
  [78, 'paiement', 'coins'],
  [82, 'fin logo', 'impact'],
  [82.25, 'adresse', 'type', { len: 0.8, n: 9 }],
  [85, 'gratuit', 'bell', { pitch: 'E6' }],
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

// ---------------------------------------------------------------- S1 Mireille stressée  (u 0..6)
function s1(ctx, u) {
  fill(ctx, C.cream);
  // calendrier au mur
  const ck = springU(u, 1.2, SPRING.bouncy);
  if (ck > 0) {
    ctx.save(); ctx.translate(850, S.y + 430); ctx.rotate(0.06 + 0.05 * wobble(u * 0.5 - 0.6, 2, 4)); ctx.scale(ck, ck);
    card(ctx, -130, -150, 260, 300, 24, C.white);
    ctx.fillStyle = '#c0392b'; rrect(ctx, -130, -150, 260, 80, [24, 24, 0, 0]); ctx.fill();
    text(ctx, 'DÉC', 0, -92, font(48, 800, DISPLAY), C.white, 'center');
    text(ctx, '24', 0, 80, font(150, 800, DISPLAY), C.ink, 'center', -4);
    ctx.restore();
  }
  // guirlande de Noël simple
  for (let i = 0; i < 9; i++) { const x = 60 + i * 120, y = S.y - 120 + 30 * Math.sin(i * 1.3); ctx.beginPath(); ctx.arc(x, y, 14, 0, M.TAU); ctx.fillStyle = [C.gold, '#c0392b', C.green][i % 3]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(u * 3 + i); ctx.fill(); ctx.globalAlpha = 1; }
  const k = springU(u, -0.3, SPRING.bouncy);
  person(ctx, drawMireille, W / 2 - 60, lerp(H + 300, 1180, clamp(k, 0, 1.1)), 1.55, {
    hair: 'defait', brow: -1, mouth: u > 2.5 ? 'worry' : 'flat', lookX: u < 2 ? 0.8 : -0.2, lookY: u < 2 ? -0.5 : 0,
    blink: blinkAt(u, 3), sway: Math.sin(u * 1.2) * 0.2, breathe: Math.sin(u * 1.5),
  });
  caption(ctx, ['Noël dans 3 jours…', 'et *pas de tresseuse* !'], S.y + 20, u, 2.8);
  const w = E.inOutCubic(prog(u, 5.3, 6));
  if (w > 0) { const top = lerp(H, -140, w); ctx.fillStyle = C.green; ctx.fillRect(0, top + 120, W, H); braid(ctx, top, 120, C.gold, C.green, u * 30); }
}

// ---------------------------------------------------------------- S2 elle découvre le site  (u 6..12)
function s2(ctx, u, IMG) {
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  person(ctx, drawMireille, W / 2, 1240, 1.6, {
    hair: 'defait', arm: 'phone', armT: clamp(prog(u, 6, 7)), brow: u > 8 ? 1 : 0, mouth: u > 8 ? 'o' : 'flat',
    lookY: 0.7, lookX: 0.2, blink: blinkAt(u, 5), breathe: Math.sin(u * 1.5),
  });
  // halo + adresse du site qui jaillit du téléphone
  const k = springU(u, 8, SPRING.bouncy);
  if (k > 0) {
    const url = 'tresseuses237.com', us = fitSize(ctx, url, 800, DISPLAY, S.w, 110, -0.02);
    ctx.save(); ctx.translate(W / 2, S.y + 260); ctx.rotate(-0.04); ctx.scale(clamp(k, 0, 1.2), clamp(k, 0, 1.2));
    const L = layout(ctx, url, font(us, 800, DISPLAY), -0.02 * us);
    card(ctx, -L.width / 2 - 30, -us * 0.9, L.width + 60, us * 1.25, 26, C.gold);
    text(ctx, url, 0, 0, font(us, 800, DISPLAY), C.ink, 'center', -0.02 * us);
    ctx.restore();
  }
  caption(ctx, ['Elle découvre le site'], S.y + 20, u, 6.4, { bg: C.deep });
  const q = E.inCubic(prog(u, 11.4, 12));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, 1100, q * 1400, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- S3 sur le site : Douala, les tresseuses  (u 12..26)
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

// ---------------------------------------------------------------- S4 profil d'Aïcha + WhatsApp  (u 26..44)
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
  if (mk > 0) {
    ctx.save(); ctx.beginPath(); ctx.arc(W - 125, 800, 105 * clamp(mk, 0, 1.1), 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, drawMireille, W - 125, 838, 0.42, { hair: 'defait', mouth: u > 30 ? 'smile' : 'o', brow: 1, happy: u > 40 ? 1 : 0, blink: blinkAt(u, 7) });
    ctx.restore();
    ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(W - 125, 800, 105 * clamp(mk, 0, 1.1), 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  const q = E.inCubic(prog(u, 43.4, 44));
  if (q > 0) { ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H * q); }
}

// ---------------------------------------------------------------- S5 Aïcha reçoit la notification  (u 44..50)
function s5(ctx, u, IMG) {
  fill(ctx, '#e7efe9');
  const vib = 12 * (M.ring(u * 0.5 - 22.1, 9, 9) + M.ring(u * 0.5 - 22.37, 9, 9));
  person(ctx, drawAicha, W / 2 + vib * 0.3, 1230, 1.6, {
    arm: 'phone', armT: 1, brow: u > 46.5 ? 1 : 0, mouth: u > 46.5 ? 'grin' : 'o', lookY: 0.6, lookX: -0.3,
    blink: blinkAt(u, 9), breathe: Math.sin(u * 1.5),
  });
  const k = springU(u, 43.8, SPRING.bouncy);
  const nw = 900;
  notif(ctx, IMG, (W - nw) / 2 + vib, lerp(-260, S.y + 160, clamp(k, 0, 1.2)), nw, 'Une cliente veut vous écrire !', 'Elle a touché « WhatsApp » sur votre profil.');
  caption(ctx, ['Chez *Aïcha*, la tresseuse…'], S.y + 10, u, 44.4, { bg: C.green });
}

// ---------------------------------------------------------------- S6 la conversation  (u 50..62)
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

// ---------------------------------------------------------------- S7 samedi, au salon  (u 62..74)
function s7(ctx, u) {
  ctx.save(); shake(ctx, u, 62, 10);
  fill(ctx, C.green);
  // miroir du salon
  rrect(ctx, 140, S.y + 130, W - 280, 1080, 500); ctx.fillStyle = '#e7efe9'; ctx.fill();
  ctx.lineWidth = 22; ctx.strokeStyle = C.gold; ctx.stroke();
  const p = E.inOutCubic(prog(u, 64, 72));      // avancement de la coiffure
  person(ctx, drawAicha, W / 2 + 40, 760, 1.25, { arm: 'braid', armT: u * 0.25, happy: 1, mouth: 'smile', lookY: 0.8, blink: blinkAt(u, 19) });
  // Mireille : l'afro s'efface pendant que les tresses apparaissent
  ctx.save(); ctx.globalAlpha = 1 - p;
  person(ctx, drawMireille, W / 2, 1260, 1.3, { hair: 'defait', mouth: 'smile', blink: blinkAt(u, 21), lookY: -0.3 });
  ctx.restore();
  if (p > 0) { ctx.save(); ctx.globalAlpha = p; person(ctx, drawMireille, W / 2, 1260, 1.3, { hair: 'knotless', mouth: 'smile', blink: blinkAt(u, 21), lookY: -0.3, sway: 0.1 * Math.sin(u) }); ctx.restore(); }
  // horloge qui tourne en accéléré
  const cx = W - 190, cy = S.y + 130, r = 90;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke();
  const hrs = 10 + 4 * prog(u, 63, 73);
  for (const [len, ang, lw] of [[50, (hrs / 12) * M.TAU, 10], [72, (hrs % 1) * M.TAU, 6]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); ctx.restore();
  }
  caption(ctx, ['*Samedi*, 10 h…'], S.y + 10, u, 62.2, { bg: C.ink });
  // étincelles quand c'est fini
  const sp = prog(u, 72, 74);
  if (sp > 0 && sp < 1) for (let i = 0; i < 10; i++) {
    const a = i / 10 * M.TAU, d = 300 + 200 * sp, x = W / 2 + Math.cos(a) * d, y = 950 + Math.sin(a) * d * 0.8;
    ctx.save(); ctx.globalAlpha = 1 - sp; ctx.translate(x, y); ctx.rotate(sp * 3); ctx.fillStyle = C.gold;
    ctx.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? 8 : 26, aa = j * Math.PI / 4; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S8 ravie, elle paie directement  (u 74..82)
function s8(ctx, u) {
  fill(ctx, C.cream);
  braid(ctx, H - 90, 90, C.gold, C.cream, u * 26);
  const k = springU(u, 73.8, SPRING.bouncy);
  person(ctx, drawAicha, 790, lerp(H + 200, 1250, clamp(k, 0, 1.1)), 1.05, { happy: 1, mouth: talkAt(u, 79, 80.5) > 0 ? 'talk' : 'grin', talk: talkAt(u, 79, 80.5), blink: blinkAt(u, 23), lookX: -0.7 });
  person(ctx, drawMireille, 300, lerp(H + 200, 1250, clamp(springU(u, 74.1, SPRING.bouncy), 0, 1.1)), 1.05, {
    hair: 'knotless', happy: 1, mouth: 'grin', blush: 1, sway: 0.18 * wobble(u * 0.5 - 37, 1.2, 1.5),
    arm: u > 77 ? 'pay' : null, armT: E.outCubic(prog(u, 77, 78.5)),
  });
  caption(ctx, ['Ravie, elle paie', '*directement* Aïcha'], S.y + 20, u, 74.4, { bg: C.green });
  rise(ctx, 'Espèces ou Mobile Money, entre elles.', W / 2, S.y + 300, font(46, 600, UI), C.ink, u, 78.4, 0.6, 'center');
  const q = E.inCubic(prog(u, 81.4, 82));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.green; ctx.fill(); }
}
function rise(ctx, str, x, base, f, color, u, u0, dur = 0.6, align = 'left') {
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, base - 200, W, 240); ctx.clip();
  text(ctx, str, x, base + (1 - p) * 120, f, color, align);
  ctx.restore();
}

// ---------------------------------------------------------------- S9 fin  (u 82..90)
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
  if (pk > 0) for (const [fn, x, P] of [[drawMireille, W / 2 - 150, { hair: 'knotless', happy: 1, mouth: 'grin' }], [drawAicha, W / 2 + 150, { happy: 1, mouth: 'grin' }]]) {
    const cy = uy + 420, r = 110 * clamp(pk, 0, 1.1);
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.fillStyle = C.cream; ctx.fill(); ctx.clip();
    person(ctx, fn, x, cy + 40, 0.42, { ...P, blink: blinkAt(u, 29) }); ctx.restore();
    ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(x, cy, r, 0, M.TAU); ctx.stroke(); ctx.restore();
  }
  text(ctx, 'Histoire illustrée', W / 2, 140, font(30, 500, UI), C.mute, 'center');
  ctx.restore();
}

M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 600, UI), font(40, 500, UI)],
  images: { ville: 'assets/shots/ville.png', fiche: 'assets/shots/fiche.png', profil: 'assets/shots/profil.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 6) s1(ctx, u);
    else if (u < 12) s2(ctx, u, IMG);
    else if (u < 26) s3(ctx, u, IMG);
    else if (u < 44) s4(ctx, u, IMG);
    else if (u < 50) s5(ctx, u, IMG);
    else if (u < 62) s6(ctx, u, IMG);
    else if (u < 74) s7(ctx, u);
    else if (u < 82) s8(ctx, u);
    else s9(ctx, u, IMG);
  },
});
