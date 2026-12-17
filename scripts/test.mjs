// Testes do site antes de publicar: node scripts/build.mjs && node scripts/test.mjs [pasta-de-capturas]
// Usa o Playwright instalado na máquina (require('playwright')). Simula computador e celular com toque.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const SHOTS = process.argv[2] || '';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain' };

// Servidor igual ao da Vercel com cleanUrls: /cases/x -> cases/x.html; o resto -> 404.html.
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(DIST, p);
  if (!path.extname(f)) f += '.html';
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404, { 'content-type': types['.html'] }); return res.end(fs.readFileSync(path.join(DIST, '404.html'))); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

const results = [];
const ok = (name, cond, info = '') => { results.push([!!cond, name, info]); };
const shot = async (page, name, full = false) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: full }); };
const watch = page => {
  const errs = [];
  page.on('pageerror', e => { if (!/Transition was aborted|ViewTransition/.test(e.message)) errs.push(e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|net::ERR|Failed to load resource|Transition was aborted|ViewTransition/.test(m.text())) errs.push(m.text()); });
  return errs;
};
// Revela tudo e desliga animações, para capturas de página inteira.
const settle = page => page.evaluate(() => { document.querySelectorAll('.rv,.split').forEach(e => e.classList.add('in')); });
const noAnim = page => page.addStyleTag({ content: '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation:none!important}' });

const browser = await chromium.launch();
const cases = fs.readdirSync(path.join(DIST, 'cases')).map(f => f.replace('.html', ''));

// ---------------- computador ----------------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const errs = watch(page);
  await page.route('https://formsubmit.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' }));
  const res = await page.goto(BASE + '/');
  ok('início abre (200)', res.status() === 200);
  await page.waitForTimeout(1600);
  ok('título do topo revelado', await page.$eval('.hero h1', e => e.classList.contains('in')));
  const hero = await page.$eval('.hero', e => e.getBoundingClientRect().height);
  ok('topo ocupa a tela inteira', Math.abs(hero - 900) < 2, hero);
  ok('sem faixa infinita', !(await page.$('.marquee')));
  ok(`lista com ${cases.length} cases`, (await page.$$('.case .row')).length === cases.length);
  await shot(page, 'd-hero');

  // Âncora do menu leva até a seção, sem ficar escondida pela navegação.
  await page.click('.top nav a[href="#metodo"]'); await page.waitForTimeout(1800);
  const mt = await page.$eval('#metodo', e => e.getBoundingClientRect().top);
  ok('menu leva ao Método', Math.abs(mt - 68) < 30, mt);

  // Método: o título fica parado e as etapas se empilham.
  const headTop1 = await page.$eval('.mhead', e => e.getBoundingClientRect().top);
  await page.mouse.wheel(0, 900); await page.waitForTimeout(1500);
  const headTop2 = await page.$eval('.mhead', e => e.getBoundingClientRect().top);
  ok('título do Método fica fixo (sticky)', Math.abs(headTop2 - headTop1) < 4 || headTop2 > 0, `${headTop1} -> ${headTop2}`);
  await shot(page, 'd-metodo-1');
  await page.mouse.wheel(0, 900); await page.waitForTimeout(1500);
  const tops = await page.$$eval('.stack .card', cs => cs.map(c => Math.round(c.getBoundingClientRect().top)));
  ok('etapas empilham na rolagem', tops[0] <= tops[1] && tops[1] - tops[0] < 60, tops.join(','));
  ok('índice do Método acompanha', (await page.$$('.progress li.on')).length === 1);
  ok('texto das etapas visível sem clicar', await page.$eval('.stack .card p', e => getComputedStyle(e).opacity === '1' && e.offsetHeight > 20));
  await shot(page, 'd-metodo-2');

  // Contato: copiar e-mail e envio do formulário.
  await page.evaluate(() => document.querySelector('#contato').scrollIntoView()); await page.waitForTimeout(800);
  // design system: todo texto usa um dos tamanhos da escala
  const scale = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const probe = document.createElement('div'); document.body.appendChild(probe);
    const px = ['graphic','display','h2','h3','lead','body','ui','small','label'].map(k => { probe.style.fontSize = `var(--t-${k})`; return parseFloat(getComputedStyle(probe).fontSize); });
    probe.remove(); return px;
  });
  const stray = await page.evaluate(({ scale }) => {
    const bad = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (el.closest('.giant, .sig i, svg, script, style, [aria-hidden=true]') || el.offsetParent === null) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (!scale.some(s => Math.abs(s - fs) < .6)) bad.add(`${el.tagName.toLowerCase()}.${el.className}:${fs}`);
    }
    return [...bad];
  }, { scale });
  ok('todos os textos seguem a escala tipográfica', stray.length === 0, stray.slice(0, 6).join(' | '));
  ok('agenda aberta sem caixa', await page.$eval('.status', e => { const s = getComputedStyle(e); return s.borderTopWidth === '0px' && s.backgroundColor === 'rgba(0, 0, 0, 0)'; }));
  ok('aviso de agenda e e-mail no contato', (await page.$('.status')) && (await page.$('.copy')));
  await page.click('#form button[type=submit]'); await page.waitForTimeout(300);
  ok('formulário vazio mostra erro', /obrigat|preencha|nome/i.test(await page.$eval('#form .msg', e => e.textContent)), await page.$eval('#form .msg', e => e.textContent));
  await page.fill('#nome', 'Teste'); await page.fill('#negocio', 'Negócio teste'); await page.fill('#email', 'teste@example.com');
  await page.waitForTimeout(3100);
  await page.click('#form button[type=submit]'); await page.waitForTimeout(1200);
  ok('formulário enviado com sucesso', await page.$('#form .done, .done'), await page.$eval('#form', e => e.innerText.slice(0, 80)));
  await settle(page); await noAnim(page); await shot(page, 'd-home-full', true);

  // Página de case.
  await page.goto(BASE + '/'); await page.waitForTimeout(500);
  const first = await page.$eval('.case .row', a => a.getAttribute('href'));
  await page.click('.case .row'); await page.waitForURL('**' + first); await page.waitForTimeout(1200);
  ok('clique no case abre a página do case', page.url().endsWith(first), page.url());
  ok('página do case tem título e próximo case', (await page.$('.cs-hero h1')) && (await page.$('.cs-next a')));
  await settle(page); await noAnim(page); await shot(page, 'd-case-full', true);
  await page.click('.back'); await page.waitForTimeout(2000);
  ok('voltar leva à lista de cases', /\/#cases$/.test(page.url()) && Math.abs(await page.$eval('#cases', e => e.getBoundingClientRect().top) - 68) < 40, page.url());

  for (const c of cases) { const r = await page.goto(`${BASE}/cases/${c}`); ok(`case /cases/${c} abre`, r.status() === 200); }
  const r404 = await page.goto(BASE + '/nao-existe'); ok('endereço inexistente mostra a 404', r404.status() === 404 && /ainda não nasceu/.test(await page.textContent('h1')));
  await page.waitForTimeout(1200); await shot(page, 'd-404');
  const rb = await page.goto(BASE + '/briefing'); ok('briefing abre', rb.status() === 200 && (await page.$$('fieldset.block')).length === 6);
  ok('sem erros de JavaScript no computador', errs.length === 0, errs.join(' | '));
  await ctx.close();
}

// ---------------- celular (iPhone, com toque) ----------------
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = watch(page);
  for (const u of ['/', '/briefing', '/404', ...cases.map(c => '/cases/' + c)]) {
    await page.goto(BASE + u); await page.waitForTimeout(300);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(`celular sem rolagem lateral em ${u}`, w <= 390, w);
  }
  await page.goto(BASE + '/'); await page.waitForTimeout(1200);
  const hero = await page.$eval('.hero', e => e.getBoundingClientRect().height);
  ok('celular: topo ocupa a tela inteira', Math.abs(hero - 664) < 4, hero);
  ok('celular: botão Menu visível', await page.isVisible('.menu-btn'));
  await page.tap('.menu-btn'); await page.waitForTimeout(600);
  ok('celular: menu abre', await page.isVisible('.mnav nav a'));
  await shot(page, 'm-menu');
  await page.tap('.mnav nav a[href="#servicos"]'); await page.waitForTimeout(1800);
  ok('celular: menu fecha e leva à seção', !(await page.$eval('.mnav', e => e.classList.contains('open'))) && Math.abs(await page.$eval('#servicos', e => e.getBoundingClientRect().top) - 68) < 40);
  ok('celular: texto das etapas do Método visível', await page.$$eval('.stack .card p', ps => ps.every(p => p.offsetHeight > 20)));
  const small = await page.evaluate(() => [...document.querySelectorAll('a,button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40 && !e.closest('.skip'); }).map(e => (e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 18)));
  ok('celular: áreas de toque com 40px ou mais', small.length === 0, small.join(', '));
  await page.evaluate(() => document.querySelector('#metodo').scrollIntoView()); await page.waitForTimeout(800); await shot(page, 'm-metodo');
  await settle(page); await noAnim(page); await shot(page, 'm-home-full', true);
  await page.goto(BASE + '/cases/' + cases[0]); await page.waitForTimeout(800); await settle(page); await noAnim(page); await shot(page, 'm-case-full', true);
  // Títulos: nenhuma letra (descendentes como j/g, acentos) pode ser cortada pela máscara da animação.
  for (const u of ['/', '/404', ...cases.map(c => '/cases/' + c)]) {
    await page.goto(BASE + u); await page.waitForTimeout(1800); await settle(page); await noAnim(page); await page.waitForTimeout(100);
    const hs = await page.$$('h1.split, h2.split');
    let cut = [];
    for (const h of hs) {
      await h.scrollIntoViewIfNeeded();
      const box = await h.boundingBox();
      const clip = { x: 0, y: Math.max(0, box.y - 30), width: 390, height: box.height + 60 };
      const a = await page.screenshot({ clip });
      await page.addStyleTag({ content: '.split .w{overflow:visible!important}' });
      const b = await page.screenshot({ clip });
      await page.evaluate(() => document.querySelectorAll('style').forEach(s => { if (s.textContent.includes('overflow:visible!important')) s.remove(); }));
      const [ia, ib] = await page.evaluate(async ([x, y]) => {
        // Caixa da "tinta" das letras: pixels bem diferentes do fundo.
        const ink = async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const bg = [d[0], d[1], d[2]]; let t = 1e9, b = -1, l = 1e9, r = -1; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) { const i = (yy * c.width + xx) * 4; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 150) { if (yy < t) t = yy; if (yy > b) b = yy; if (xx < l) l = xx; if (xx > r) r = xx; } } return [t, b, l, r]; };
        return [await ink(x), await ink(y)];
      }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')]);
      if (ia.some((v, i) => Math.abs(v - ib[i]) > 2)) cut.push((await h.textContent()).trim().slice(0, 24) + ` ${ia}→${ib}`);
    }
    ok(`celular: títulos sem letras cortadas em ${u}`, cut.length === 0, cut.join(' | '));
  }
  // Laranja só no ponto final.
  await page.goto(BASE + '/');
  ok('laranja só no ponto final dos títulos', await page.$$eval('.split .dot', ds => ds.every(d => d.textContent === '.')) && !(await page.$eval('#contato h2', h => !!h.querySelector('.dot'))));
  // Behance: cada case mostra o link do projeto ou "em preparação".
  for (const c of cases) {
    await page.goto(`${BASE}/cases/${c}`);
    ok(`case ${c}: link do Behance ou aviso de preparação`, (await page.$('.cs-links a.btn[href*="behance"]')) || (await page.$('.cs-links .soon')));
  }
  ok('Método sem rótulos repetidos abaixo das etapas', (await page.goto(BASE + '/'), (await page.$$('.stack .card .label')).length === 0));
  ok('sem erros de JavaScript no celular', errs.length === 0, errs.join(' | '));
  await ctx.close();
}

await browser.close(); server.close();
const fail = results.filter(r => !r[0]);
for (const [pass, name, info] of results) console.log(`${pass ? '✔' : '✘'} ${name}${!pass && info !== '' ? `  [${info}]` : ''}`);
console.log(`\n${results.length - fail.length}/${results.length} testes passaram.`);
process.exit(fail.length ? 1 : 0);
