// Gera a imagem estática do DNA (para aparelhos sem 3D), com fundo transparente:
//   node scripts/dna/poster.mjs
// Renderiza a própria cena 3D parada (como em "reduzir movimento") e salva assets/dna-poster.webp.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const W = 1000, H = 640;
const html = `<!doctype html><html><style>#b canvas{position:absolute;inset:0;width:100%;height:100%}</style><body style="margin:0;background:#000"><section style="height:${H}px"><div id="b" style="position:relative;width:${W}px;height:${H}px"></div></section>
<script type="module">import { mount } from '/assets/dna.js'; mount(document.getElementById('b'));</script></body></html>`;
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(html); }
  const f = path.join(ROOT, u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => document.querySelector('#b.live canvas'), null, { timeout: 20000 });
await page.waitForTimeout(1500);
const out = path.join(ROOT, 'assets', 'dna-poster.webp');
const png = (await (await page.$('#b')).screenshot()).toString('base64');
const webp = await page.evaluate(async ([b, w, h]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0, w, h);
  // a luz sobre preto vira cor + transparência
  const d = g.getImageData(0, 0, w, h), p = d.data; for (let k = 0; k < p.length; k += 4) { const m = Math.max(p[k], p[k + 1], p[k + 2]); p[k + 3] = m < 4 ? 0 : m; if (m) for (let j = 0; j < 3; j++) p[k + j] = p[k + j] * 255 / m; } g.putImageData(d, 0, 0); return c.toDataURL('image/webp', .72).split(',')[1]; }, [png, W, H]);
fs.writeFileSync(out, Buffer.from(webp, 'base64'));
console.log('gerado', path.relative(ROOT, out), fs.statSync(out).size, 'bytes');
await browser.close(); server.close();
