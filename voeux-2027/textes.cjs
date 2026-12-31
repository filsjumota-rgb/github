// node textes.cjs <jumota|tresseuses> <dossier> [t1,t2] : images PNG transparentes, 24 i/s
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const [, , m, out, ts] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); fs.mkdirSync(out, { recursive: true });
  p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.goto('file://' + path.resolve(__dirname, 'textes.html') + '?' + m); await p.waitForFunction('window.pret');
  const L = ts ? ts.split(',').map((t) => [t, +t]) : Array.from({ length: 960 }, (_, i) => [String(i).padStart(4, '0'), (i + .5) / 24]);
  for (const [n, t] of L) { await p.evaluate((t) => seek(t), t); await p.screenshot({ path: `${out}/${n}.png`, omitBackground: true }); }
  await b.close();
})();
