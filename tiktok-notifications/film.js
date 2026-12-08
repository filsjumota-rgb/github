// Tresseuses du Cameroun — TikTok « notifications » : fonction pure du temps. window.seek(t) peint l'image t.
// Minutage en temps (u) sur la grille mesurée (120 bpm, 0,5 s par temps). Plan : docs/shotlist.md.
import * as M from './lib/motion.js';
import { OFFRE, LANG } from './variant.js';

const EN = LANG === 'en';
const T = EN ? {
  a1: 'A client is', a2: 'viewing', a3: 'your profile...',
  b1: '...and you', b2: 'know it', b3: 'right away.', neu: 'NEW',
  c1: 'Turn them on', c2: 'in 1 tap',
  d1: 'Like TikTok', d2: 'or Facebook', d3: 'On your phone, in real time.',
  free: 'FREE', free2: 'sign-up for braiders',
  o1: 'free 37 days for the first', o2: 'braiders',
  p1: 'top of the list', p2: 'FCFA / month', sep: ',',
  cta: 'Sign up in 2 minutes', s1: '100% free · Free Premium', s2: '100% free · WhatsApp contact', now: 'now',
} : {
  a1: 'Une cliente', a2: 'regarde', a3: 'votre profil...',
  b1: '...et vous', b2: 'le savez', b3: 'tout de suite.', neu: 'NOUVEAU',
  c1: 'Activez-les', c2: 'en 1 geste',
  d1: 'Comme TikTok', d2: 'ou Facebook', d3: 'Sur votre téléphone, en direct.',
  free: 'GRATUIT', free2: T.free2,
  o1: T.o1, o2: 'premières',
  p1: T.p1, p2: T.p2, sep: ' ',
  cta: 'Inscrivez-vous en 2 minutes', s1: '100 % gratuit · Premium offert', s2: '100 % gratuit · Contact WhatsApp', now: 'maintenant',
};

const { W, H, FORMAT, E, prog, lerp, clamp, springU, springKeys, SPRING, wobble, shake, font, layout, glyph, text, fill, rrect, crop, fitSize } = M;

const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#ffffff', mute: '#cfe3d6', grey: '#5d6b63' };
const DISPLAY = 'Display', UI = 'UI';
const S = FORMAT.safe;                       // zone sûre TikTok : x 72..930, y 250..1490

// Textes réels des notifications envoyées par le site (supabase/functions/push), sans les émojis.
const N = {
  ecrire: ['Une cliente veut vous écrire !', 'Elle a touché « WhatsApp » sur votre profil.'],
  vues: ['3 nouvelles vues sur votre profil', 'Des clientes regardent votre travail.'],
  appel: ['Une cliente veut vous appeler !', 'Elle a touché « Appeler » sur votre profil.'],
  active: ['Notifications activées', 'Vous serez prévenue sur ce téléphone.'],
};

const HITS = [
  [0, 'notification tombe', 'impact'],
  [0.25, 'vibration', 'tick'],
  [0.75, 'vibration 2', 'tick'],
  [1.5, 'Une cliente', 'pop', { pitch: 'E6' }],
  [2.5, 'regarde votre profil', 'pop', { pitch: 'A6' }],
  [3.75, 'tresse monte', 'whoosh', { len: 0.45, from: 500, to: 2600 }],
  [4, 'et vous le savez', 'thud'],
  [5.5, 'NOUVEAU', 'bell', { pitch: 'E6' }],
  [7.75, 'coupe', 'whoosh', { len: 0.3, from: 2600, to: 700 }],
  [8, 'DROP fenêtre', 'impact'],
  [10, 'doigt touche', 'blip', { pitch: 'A6' }],
  [11, 'activé', 'bell', { pitch: 'C#7' }],
  [14, 'Comme TikTok', 'whoosh', { len: 0.4, from: 2600, to: 600 }],
  [15, 'notif vues', 'pop', { pitch: 'A5' }],
  [16, 'notif WhatsApp', 'pop', { pitch: 'C#6' }],
  [17, 'notif appel', 'pop', { pitch: 'E6' }],
  [19.75, 'balayage', 'whoosh', { len: 0.4, from: 600, to: 3000 }],
  [20, 'GRATUIT', 'impact'],
  [22, 'Premium', 'bell', { pitch: 'E6' }],
  [22.5, 'compteur', 'coins'],
  [24, 'fin logo', 'impact'],
  [24.25, 'adresse', 'type', { len: 0.8, n: 9 }],
  [26, 'Inscrivez-vous', 'bell', { pitch: 'A6' }],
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
function dropWord(ctx, str, x, base, size, color, u, u0, { stag = 0.035, cfg = SPRING.bouncy, from = -220, track = -0.03 } = {}) {
  const f = font(size, 800, DISPLAY), L = layout(ctx, str, f, track * size);
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * stag, cfg);
    if (k <= 0 || g.ch === ' ') return;
    glyph(ctx, g.ch, x + g.cx, base + (1 - k) * from, f, color, 1, lerp(1.25, 1, clamp(k)));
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
function star(ctx, x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}
function card(ctx, x, y, w, h, r = 34, col = C.white) { rrect(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
// Cloche dessinée (pas d'émoji : les deux polices n'en ont pas).
function bell(ctx, x, y, s, col, swing = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(swing); ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-0.42 * s, 0.32 * s);
  ctx.quadraticCurveTo(-0.36 * s, 0.18 * s, -0.34 * s, -0.05 * s);
  ctx.bezierCurveTo(-0.32 * s, -0.42 * s, 0.32 * s, -0.42 * s, 0.34 * s, -0.05 * s);
  ctx.quadraticCurveTo(0.36 * s, 0.18 * s, 0.42 * s, 0.32 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0.4 * s, 0.09 * s, 0, M.TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -0.4 * s, 0.06 * s, 0, M.TAU); ctx.fill();
  ctx.restore();
}
// Bannière de notification façon écran de verrouillage : icône du site, nom, titre, texte.
function notif(ctx, IMG, x, y, w, [titre, corps], { alpha = 1 } = {}) {
  const h = 236, r = 40;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  card(ctx, x, y, w, h, r, 'rgba(255,255,255,0.97)');
  ctx.shadowColor = 'transparent';
  const ix = x + 34, iy = y + 34, is = 76;
  rrect(ctx, ix, iy, is, is, 20); ctx.fillStyle = C.green; ctx.fill();
  if (IMG.logo) ctx.drawImage(IMG.logo, ix + 8, iy + 8, is - 16, is - 16);
  text(ctx, 'TRESSEUSES DU CAMEROUN', ix + is + 24, iy + 30, font(26, 600, UI), C.grey, 'left', 1);
  text(ctx, T.now, x + w - 34, iy + 30, font(26, 500, UI), C.grey, 'right');
  const tf = fitSize(ctx, titre, 800, DISPLAY, w - (is + 24) - 68, 52, -0.01);
  text(ctx, titre, ix + is + 24, iy + 88, font(tf, 800, DISPLAY), C.ink);
  const bf = fitSize(ctx, corps, 500, UI, w - (is + 24) - 68, 38);
  text(ctx, corps, ix + is + 24, iy + 146, font(bf, 500, UI), C.grey);
  ctx.restore();
  return h;
}

// ---------------------------------------------------------------- S1 accroche  (u 0..4)
function s1(ctx, u, IMG) {
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  // la notification tombe et le téléphone vibre (deux secousses courtes)
  const k = springU(u, -0.15, SPRING.bouncy);
  const vib = 14 * (M.ring(u * 0.5 - 0.12, 9, 9) + M.ring(u * 0.5 - 0.37, 9, 9));
  const nw = 900, nx = (W - nw) / 2 + vib, ny = lerp(-260, S.y + 10, clamp(k, 0, 1.2));
  notif(ctx, IMG, nx, ny, nw, N.ecrire);
  const size = 175, b1 = S.y + 700;
  dropWord(ctx, T.a1, S.x, b1, size, C.white, u, 1.35, { stag: 0.03 });
  dropWord(ctx, T.a2, S.x, b1 + size * 1.02, size, C.gold, u, 2.35, { stag: 0.04 });
  dropWord(ctx, T.a3, S.x, b1 + size * 2.04, size * 0.78, C.gold, u, 2.65, { stag: 0.03 });
  const w = E.inOutCubic(prog(u, 3.4, 4));
  if (w > 0) {
    const top = lerp(H - 120, -140, w);
    ctx.fillStyle = C.gold; ctx.fillRect(0, top + 120, W, H);
    braid(ctx, top, 120, C.gold, C.green, u * 30);
  }
}

// ---------------------------------------------------------------- S2 et vous le savez  (u 4..8)
function s2(ctx, u) {
  fill(ctx, C.gold);
  const size = 140, b = S.y + 330;
  dropWord(ctx, T.b1, S.x, b, size, C.ink, u, 3.8, { stag: 0.025 });
  dropWord(ctx, T.b2, S.x, b + size, size, C.ink, u, 4.2, { stag: 0.03 });
  dropWord(ctx, T.b3, S.x, b + size * 2, size * 0.86, C.green, u, 4.6, { stag: 0.025 });
  // étiquette NOUVEAU + cloche qui sonne
  const nk = springU(u, 5.4, SPRING.bouncy);
  if (nk > 0) {
    const tw = EN ? 400 : 580, th = 120, tx = S.x, ty = b + size * 2 + 150;
    ctx.save(); ctx.translate(tx + tw / 2, ty + th / 2); ctx.scale(nk, nk); ctx.rotate(-0.04);
    card(ctx, -tw / 2, -th / 2, tw, th, 60, C.ink);
    bell(ctx, -tw / 2 + 74, 2, 70, C.gold, 0.5 * wobble(u - 5.5, 2.4, 2.2));
    text(ctx, T.neu, -tw / 2 + 140, 26, font(72, 800, DISPLAY), C.gold, 'left', 2);
    ctx.restore();
  }
  // grande cloche en filigrane qui se balance
  ctx.save(); ctx.globalAlpha = 0.16;
  bell(ctx, W - 210, S.y + 160, 300, C.ink, 0.35 * Math.sin((u - 4) * Math.PI / 2) * Math.exp(-0.15 * (u - 4)));
  ctx.restore();
}

// ---------------------------------------------------------------- S3 DROP : la vraie fenêtre du site  (u 8..14)
function s3(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 8, 18);
  fill(ctx, C.green);
  dropWord(ctx, T.c1, S.x, S.y + 120, 112, C.white, u, 7.7, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, T.c2, S.x, S.y + 120 + 118, 112, C.gold, u, 8.0, { stag: 0.025, cfg: SPRING.snappy, from: -120 });
  const img = IMG.modal; if (!img) { ctx.restore(); return; }
  const w = 900, h = w * img.height / img.width;
  const k = springU(u, 7.6, SPRING.snappy);
  const x = (W - w) / 2, y = lerp(H, S.y + 330, k);
  const sx = w / img.width;
  const bx = x + 60 * sx, by = y + 675 * sx, bw = 462 * sx, bh = 129 * sx;   // bouton « Oui, me prévenir »
  // poussée lente vers le bouton
  const z = springKeys(u, [[8.6, 1], [9.6, 1.12]], SPRING.gentle);
  ctx.save(); M.zoomAbout(ctx, z, bx + bw / 2, by + bh / 2);
  card(ctx, x - 8, y - 8, w + 16, h + 16, 40);
  rrect(ctx, x, y, w, h, 34); ctx.save(); ctx.clip(); ctx.drawImage(img, x, y, w, h); ctx.restore();
  // le bouton s'enfonce au temps 10, anneau or
  const press = M.bump(u, 10.05, 0.35);
  if (press > 0) {
    ctx.save(); M.zoomAbout(ctx, 1 - 0.06 * press, bx + bw / 2, by + bh / 2);
    ctx.fillStyle = `rgba(242,178,48,${0.35 * press})`; rrect(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.restore();
  }
  const rp = prog(u, 10.05, 11.2);
  if (rp > 0 && rp < 1) {
    const g = 8 + rp * 60;
    ctx.save(); ctx.globalAlpha = 1 - rp; ctx.lineWidth = 10; ctx.strokeStyle = C.gold;
    rrect(ctx, bx - g, by - g, bw + 2 * g, bh + 2 * g, 22 + g); ctx.stroke(); ctx.restore();
  }
  // le doigt (disque) arrive, touche, repart
  const fin = E.outCubic(prog(u, 9.2, 10)), fout = E.inCubic(prog(u, 10.6, 11.3));
  if (fin > 0 && fout < 1) {
    const fx = bx + bw * 0.62 + lerp(260, 0, fin) + 200 * fout, fy = by + bh * 0.6 + lerp(420, 0, fin) + 300 * fout;
    const fs = 1 - 0.15 * press;
    ctx.save(); ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(fx, fy, 46 * fs, 0, M.TAU); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = C.white; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  // confirmation : la vraie notification « Notifications activées » tombe
  const ak = springU(u, 10.9, SPRING.bouncy);
  if (ak > 0) {
    const nw = 900;
    notif(ctx, IMG, (W - nw) / 2, lerp(H + 40, y + h * z + 90, clamp(ak, 0, 1.15)), nw, N.active);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S4 comme TikTok  (u 14..20)
function s4(ctx, u, IMG) {
  fill(ctx, C.deep);
  dropWord(ctx, T.d1, S.x, S.y + 120, 112, C.white, u, 13.7, { stag: 0.02, cfg: SPRING.snappy, from: -120 });
  dropWord(ctx, T.d2, S.x, S.y + 120 + 118, 112, C.gold, u, 14.05, { stag: 0.025, cfg: SPRING.snappy, from: -120 });
  const list = [[15, N.vues], [16, N.ecrire], [17, N.appel]];
  const nw = 920, x0 = (W - nw) / 2, top = S.y + 420;
  list.forEach(([u0, n], i) => {
    const k = springU(u, u0 - 0.1, SPRING.bouncy);
    if (k <= 0) return;
    // la plus récente arrive en haut et pousse les autres vers le bas
    let slot = 0;
    for (let j = i + 1; j < list.length; j++) slot += clamp(springU(u, list[j][0] - 0.1, SPRING.snappy));
    const y = top + slot * 262;
    notif(ctx, IMG, x0 + lerp(W, 0, clamp(k, 0, 1.1)), y, nw, n);
  });
  rise(ctx, T.d3, W / 2, top + 3 * 262 + 100, font(56, 600, UI), C.mute, u, 17.6, 0.6, 'center');
  const q = E.inCubic(prog(u, 19.4, 20));
  if (q > 0) { ctx.beginPath(); ctx.arc(W / 2, H / 2, q * 1300, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); }
}

// ---------------------------------------------------------------- S5 gratuit + offre  (u 20..24)
function s5(ctx, u) {
  ctx.save(); shake(ctx, u, 20, 22);
  fill(ctx, C.gold);
  const gs = fitSize(ctx, T.free, 800, DISPLAY, S.w, 260, -0.03);
  const k = springU(u, 19.95, SPRING.bouncy);
  const sq = 1 + 0.18 * wobble(u - 20, 2.2, 5);
  const gy = lerp(S.y + 330, S.y + 300, E.outCubic(prog(u, 21.6, 22.2)));
  if (k > 0) {
    ctx.save(); ctx.translate(W / 2, gy); ctx.scale(lerp(1.7, 1, clamp(k)) / sq, lerp(1.7, 1, clamp(k)) * sq);
    text(ctx, T.free, 0, 0, font(gs, 800, DISPLAY), C.ink, 'center', -0.03 * gs); ctx.restore();
  }
  rise(ctx, T.free2, W / 2, gy + 90, font(56, 600, UI), C.ink, u, 20.6, 0.6, 'center');
  const pk = springU(u, 21.9, SPRING.bouncy);
  if (pk > 0) {
    const cw = 860, ch = 520, cx = (W - cw) / 2, cy = lerp(H, S.y + 520, pk);
    card(ctx, cx, cy, cw, ch, 40, C.green);
    star(ctx, cx + 78, cy + 92, 30, C.gold);
    text(ctx, 'Premium', cx + 122, cy + 114, font(64, 800, DISPLAY), C.gold);
    if (OFFRE) {
      text(ctx, T.o1, cx + 44, cy + 220, font(60, 600, UI), C.white);
      const n = Math.round(75 * E.outCubic(prog(u, 22.5, 23.4)));
      text(ctx, String(n), cx + 40, cy + 410, font(220, 800, DISPLAY), C.gold, 'left', -6);
      text(ctx, T.o2, cx + 330, cy + 400, font(78, 800, DISPLAY), C.white);
    } else {
      text(ctx, T.p1, cx + 44, cy + 220, font(60, 600, UI), C.white);
      const n = Math.round(2000 * E.outCubic(prog(u, 22.5, 23.4)));
      const s = n >= 1000 ? `${Math.floor(n / 1000)}${T.sep}${String(n % 1000).padStart(3, '0')}` : String(n);
      text(ctx, s, cx + 40, cy + 400, font(180, 800, DISPLAY), C.gold, 'left', -4);
      text(ctx, T.p2, cx + 44, cy + 480, font(56, 700, UI), C.white);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S6 fin  (u 24..30)
function s6(ctx, u, IMG) {
  ctx.save(); shake(ctx, u, 24, 14);
  fill(ctx, C.green);
  braid(ctx, H - 120, 120, C.gold, C.green, u * 30);
  braid(ctx, 0, 70, C.gold, C.green, -u * 30);
  const lk = springU(u, 23.6, SPRING.bouncy);
  if (IMG.logo && lk > 0) {
    const s = 230 * lk, lx = W / 2, ly = S.y + 190;
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, s / 2 + 12, 0, M.TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.restore();
    ctx.drawImage(IMG.logo, lx - s / 2, ly - s / 2, s, s);
  }
  rise(ctx, 'Tresseuses du Cameroun', W / 2, S.y + 390, font(60, 800, DISPLAY), C.white, u, 24.0, 0.6, 'center');
  const url = 'tresseuses237.com';
  const us = fitSize(ctx, url, 800, DISPLAY, S.w + 20, 140, -0.02);
  const f = font(us, 800, DISPLAY), L = layout(ctx, url, f, -0.02 * us);
  const ux = (W - L.width) / 2, uy = S.y + 620;
  card(ctx, ux - 30, uy - us * 0.9, L.width + 60, us * 1.25, 28, C.gold);
  const shown = Math.floor(prog(u, 23.8, 25.4) * url.length + 1.0001);
  L.glyphs.forEach((g, j) => {
    if (j >= shown) return;
    const p = E.outBack(prog(u, 23.8 + j * 0.094, 23.8 + j * 0.094 + 0.35), 2);
    glyph(ctx, g.ch, ux + g.cx, uy, f, C.ink, p, p);
  });
  const ck = springU(u, 25.9, SPRING.bouncy);
  if (ck > 0) {
    text(ctx, T.cta, W / 2, uy + 190, font(fitSize(ctx, T.cta, 800, DISPLAY, S.w, 76) * ck, 800, DISPLAY), C.white, 'center');
    text(ctx, OFFRE ? T.s1 : T.s2, W / 2, uy + 270, font(50 * ck, 600, UI), C.mute, 'center');
  }
  const ak = prog(u, 26.5, 27);
  if (ak > 0) {
    const ay = uy + 360 + 18 * Math.abs(Math.sin((u - 26.5) * Math.PI));
    ctx.save(); ctx.globalAlpha = ak; ctx.strokeStyle = C.gold; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(W / 2, ay); ctx.lineTo(W / 2, ay + 90); ctx.moveTo(W / 2 - 40, ay + 50); ctx.lineTo(W / 2, ay + 90); ctx.lineTo(W / 2 + 40, ay + 50); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

M.film({
  fonts: [font(100, 800, DISPLAY), font(40, 600, UI)],
  images: { modal: EN ? 'assets/shots/modal-en.png' : 'assets/shots/modal.png', logo: 'assets/logo.svg' },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 4) s1(ctx, u, IMG);
    else if (u < 8) s2(ctx, u);
    else if (u < 14) s3(ctx, u, IMG);
    else if (u < 20) s4(ctx, u, IMG);
    else if (u < 24) s5(ctx, u);
    else s6(ctx, u, IMG);
  },
});
