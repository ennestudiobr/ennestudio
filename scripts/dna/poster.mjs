// Gera as imagens estáticas do DNA (para aparelhos sem 3D): node scripts/build.mjs && node scripts/dna/poster.mjs
// Renderiza a própria cena 3D com "reduzir movimento" ligado (quadro parado) no tamanho do computador e do celular.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DIST = path.join(ROOT, 'dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  let f = path.join(DIST, p); if (!path.extname(f)) f += '.html';
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || '' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, w, h] of [['dna-poster', 720, 1040], ['dna-poster-wide', 760, 700]]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await page.goto(BASE + '/');
  // isola a área do DNA no tamanho desejado
  await page.addStyleTag({ content: `.sobre .grid{display:block!important}.dna{width:${w}px!important;height:${h}px!important;min-height:0!important;background:none!important}.dna canvas{transition:none!important}` });
  await page.$eval('.dna', e => e.scrollIntoView({ block: 'start' }));
  await page.waitForFunction(() => document.querySelector('.dna.live canvas'), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.$eval('.top', e => e.style.display = 'none');
  const out = path.join(ROOT, 'assets', name + '.jpg');
  await (await page.$('.dna')).screenshot({ path: out, type: 'jpeg', quality: 82 });
  console.log('gerado', path.relative(ROOT, out), fs.statSync(out).size, 'bytes');
  await page.close();
}
await browser.close(); server.close();
