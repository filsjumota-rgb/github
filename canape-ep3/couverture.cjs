// Couvertures (assets/face/portrait-studio.png = photo détourée, non publiée dans le dépôt) : node couverture.cjs
const { chromium } = require('playwright'), fs = require('fs');
const css = `<meta charset="utf8"><style>@font-face{font-family:D;src:url(fonts/display.woff2);font-weight:100 900}*{box-sizing:border-box}body{margin:0;overflow:hidden;position:relative;background:#120A33;font-family:D;color:#fff}div,img{position:absolute}
.r{background:repeating-conic-gradient(from 0deg,#ffffff12 0 7deg,#fff0 7deg 14deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 20%,#0000 70%)}.h{background:radial-gradient(circle,#5a33ffdd 0,#4B2BFF66 40%,#4B2BFF00 68%)}
.q{border-radius:50%;background:linear-gradient(160deg,#FFD84A,#FFB800);box-shadow:0 0 120px #ffb80066}.p{filter:drop-shadow(0 8px 24px #08031f99)}.c{transform:scaleX(-1);filter:drop-shadow(0 26px 34px #05021acc)}.b{filter:drop-shadow(0 14px 22px #05021aaa)}
.t{white-space:nowrap;font-weight:800;letter-spacing:-.025em;line-height:1;text-align:center}.e{font-weight:800;line-height:1;padding:.26em .56em .36em;border-radius:.34em;white-space:nowrap;box-shadow:0 14px 30px #05021a88}</style>`;
// groupe : portrait + disque + bonshommes + canapé, dessiné dans un repère 1080 × 1140
const G = (x, y, k) => `<div style="left:${x}px;top:${y}px;width:1080px;height:1140px;transform-origin:0 0;transform:scale(${k})"><div class="h" style="left:-260px;top:-260px;width:1600px;height:1600px"></div><div class="r" style="left:-460px;top:-480px;width:2000px;height:2000px"></div><div class="q" style="left:190px;top:0;width:700px;height:700px"></div>
<img src="assets/c_pieces.png" style="left:-90px;top:-250px;width:1260px;-webkit-mask:linear-gradient(#0000 21%,#000 26%)"><img class="p" src="assets/face/portrait-studio.png" style="left:113px;top:24px;width:860px;-webkit-mask:linear-gradient(#000 74%,#0000 82%)">
<img class="b" src="assets/c_nettoyeur.png" style="left:-78px;top:285px;width:500px"><img class="b" src="assets/c_cliente.png" style="left:640px;top:285px;width:500px">
<img class="c" src="assets/c_canape.png" style="left:60px;top:476px;width:960px"><div class="e" style="left:130px;top:985px;font-size:60px;background:#E5342B;transform:rotate(-3deg)">AVANT</div><div class="e" style="right:130px;top:985px;font-size:60px;background:#27C26A;transform:rotate(3deg)">APRÈS</div></div>`;
const T = (x, y, w, s, txt, c = '#fff') => `<div class="t" style="left:${x}px;top:${y}px;width:${w}px;font-size:${s}px;color:${c}">${txt}</div>`;
const tag = (y, s, x = '50%') => `<div class="e" style="left:${x};top:${y}px;transform:translateX(${x === '50%' ? '-50%' : '0'}) rotate(-2.5deg);font-size:${s}px;background:#E5241B">sans boutique ni loyer</div>`;
const F = {
  'couverture-9x16': [1080, 1920, 2, G(0, 745, 1) + tag(222, 54) + T(0, 340, 1080, 100, 'Transforme un') + T(0, 432, 1080, 176, 'canapé sale', '#FFC81F') + T(0, 616, 1080, 100, 'en business')],
  'couverture-4x5': [1080, 1350, 2, G(130, 470, .76) + tag(48, 46) + T(0, 142, 1080, 82, 'Transforme un') + T(0, 214, 1080, 160, 'canapé sale', '#FFC81F') + T(0, 372, 1080, 82, 'en business')],
  'couverture-1x1': [1080, 1080, 2, G(215, 392, .6) + tag(32, 40) + T(0, 112, 1080, 70, 'Transforme un') + T(0, 172, 1080, 146, 'canapé sale', '#FFC81F') + T(0, 312, 1080, 70, 'en business')],
  'miniature-youtube': [1920, 1080, 1, G(945, 60, .9) + `<div style="left:0;top:0;width:900px;height:1080px;background:linear-gradient(90deg,#120A33 70%,#120A3300)"></div>` + tag(210, 62, '80px') + `<div class="t" style="left:76px;top:355px;font-size:114px">Transforme un</div><div class="t" style="left:70px;top:470px;font-size:146px;color:#FFC81F">canapé sale</div><div class="t" style="left:76px;top:634px;font-size:114px">en business</div>`],
};
(async () => { const b = await chromium.launch(); fs.mkdirSync('livrable', { recursive: true });
  for (const [n, [w, h, d, x]] of Object.entries(F)) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); fs.writeFileSync('_c.html', css + x); await p.goto('file://' + __dirname + '/_c.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: `livrable/${n}.jpg`, type: 'jpeg', quality: 92 }); }
  await b.close(); fs.unlinkSync('_c.html'); })();
