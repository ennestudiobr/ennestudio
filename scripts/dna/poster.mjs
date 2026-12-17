// Gera a imagem estática do DNA (para aparelhos sem 3D), com fundo transparente:
//   node scripts/build.mjs && node scripts/dna/poster.mjs
// Renderiza a própria cena 3D parada (como em "reduzir movimento") e salva assets/dna-poster.png.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const W = 720, H = 1000;
const html = `<!doctype html><html><style>#b canvas{position:absolute;inset:0;width:100%;height:100%}</style><body style="margin:0;background:transparent"><section style="height:${H}px"><div id="b" style="position:relative;width:${W}px;height:${H}px"></div></section>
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
const out = path.join(ROOT, 'assets', 'dna-poster.png'); // depois converta para WebP (ver README)
await (await page.$('#b')).screenshot({ path: out, omitBackground: true });
console.log('gerado', path.relative(ROOT, out), fs.statSync(out).size, 'bytes');
await browser.close(); server.close();
