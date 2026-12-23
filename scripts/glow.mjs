// Gera as máscaras de brilho do pré-carregamento (PNG com o contorno desfocado do logo e do símbolo).
// Rodar quando o logo mudar: node scripts/glow.mjs
// O brilho é desenhado uma vez aqui, e não com filtros CSS, porque o Safari do iPhone não anima filtros sobre máscaras.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svg = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'assets', f)).toString('base64');
// pad = folga em volta (proporção da largura) para o brilho caber
const items = [['logo-claro.svg', 'pl-logo-glow.webp', 900, 564.85 / 135.58, 0.12], ['simbolo-claro.svg', 'pl-mark-glow.webp', 400, 129.95 / 84.07, 0.3]];
const browser = await chromium.launch();
for (const [src, out, w, ratio, pad] of items) {
  const h = Math.round(w / ratio), p = Math.round(w * pad);
  const page = await browser.newPage({ viewport: { width: w + 2 * p, height: h + 2 * p } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}
    #b{position:absolute;left:${p}px;top:${p}px;width:${w}px;height:${h}px}
    #b div,#b i{position:absolute;inset:0}
    #b i{background:#fff;-webkit-mask:url(${svg(src)}) center/contain no-repeat;mask:url(${svg(src)}) center/contain no-repeat}
    #b .a{filter:blur(${w * 0.006}px)} #b .b{filter:blur(${w * 0.022}px)} #b .c{filter:blur(${w * 0.06}px);opacity:.8}
  </style><div id="b"><div class="c"><i></i></div><div class="b"><i></i></div><div class="a"><i></i></div><div class="a"><i></i></div></div>`);
  await page.waitForTimeout(300);
  const png = path.join(ROOT, 'assets', out.replace('.webp', '.png'));
  await page.screenshot({ path: png, omitBackground: true });
  // WebP menor (o brilho é desfocado, não precisa de resolução alta)
  const { execFileSync } = await import('node:child_process');
  execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${png}');im=im.resize((im.width//2,im.height//2),Image.LANCZOS);im.save('${path.join(ROOT, 'assets', out)}','WEBP',quality=80,method=6)`]);
  fs.unlinkSync(png);
  console.log(out, fs.statSync(path.join(ROOT, 'assets', out)).size, 'bytes', `folga ${pad}`);
  await page.close();
}
await browser.close();
