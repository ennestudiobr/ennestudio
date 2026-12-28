// Testes do site antes de publicar: node scripts/build.mjs && node scripts/test.mjs [pasta-de-capturas]
// Usa o Playwright instalado na máquina (require('playwright')). Simula computador e celular com toque.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SHOTS = process.argv[2] || '';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain' };

// Servidor igual ao da Vercel com cleanUrls: /cases/x -> cases/x.html; o resto -> 404.html.
const server = http.createServer((req, res) => {
  // imitação local do otimizador de imagens da Vercel: devolve o arquivo original
  if (req.url.startsWith('/_vercel/image?')) { const u = new URL(req.url, 'http://x').searchParams.get('url'); const f = path.join(DIST, u); if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'image/jpeg' }); return fs.createReadStream(f).pipe(res); }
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
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const page = await ctx.newPage(); const errs = watch(page);
  await page.route('https://formsubmit.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' }));
  const res = await page.goto(BASE + '/');
  ok('início abre (200)', res.status() === 200);
  await page.waitForTimeout(1600);
  ok('título do topo revelado', await page.$eval('.hero h1', e => e.classList.contains('in')));
  const hero = await page.$eval('.hero', e => e.getBoundingClientRect().height);
  ok('topo ocupa a tela inteira', Math.abs(hero - 900) < 2, hero);
  await page.hover('.hero .flags > span:nth-child(2)'); await page.waitForTimeout(600);
  ok('bandeiras: a apontada se destaca e mostra o país', await page.$eval('.hero .flags > span:nth-child(2)', e => e.classList.contains('on') && getComputedStyle(e.querySelector('em')).opacity === '1' && e.textContent === 'Alemanha'));
  await page.mouse.move(5, 500);
  ok('"Role": o tracinho aparece, se move e parte da linha de detalhes', await page.evaluate(() => { const i = document.querySelector('.hero .cue i'), r = i.getBoundingClientRect(), h = document.querySelector('.hero').getBoundingClientRect(), m = document.querySelector('.moldura .wrap'), l = m.getBoundingClientRect().top + parseFloat(getComputedStyle(m, '::before').top); return r.height > 40 && getComputedStyle(i, '::after').animationName === 'cueDesce' && Math.abs(r.top - l) < 2.5 && Math.abs(r.bottom - h.bottom) < 2; }));
  ok('figura do topo montada', await page.waitForSelector('.hero .figura[data-pronto]', { state: 'attached', timeout: 20000 }).then(() => true, () => false));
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
    const px = ['graphic','display','frase','h2','h3','lead','body','ui','small','label'].map(k => { probe.style.fontSize = `var(--t-${k})`; return parseFloat(getComputedStyle(probe).fontSize); });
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
  await page.click('#form button[type=submit]'); await page.waitForTimeout(200);
  ok('formulário pede a faixa de investimento', /faixa de investimento/.test(await page.$eval('#form .msg', e => e.textContent)));
  await page.click('label:has(#fx2)');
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
  await page.click('.back'); await page.waitForURL(u => u.pathname === '/' && !u.hash, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(600);
  ok('voltar leva à lista de cases', /\/$/.test(page.url()) && Math.abs(await page.$eval('#cases', e => e.getBoundingClientRect().top) - 68) < 40, page.url());

  for (const c of cases) { const r = await page.goto(`${BASE}/cases/${c}`); ok(`case /cases/${c} abre`, r.status() === 200); }
  const r404 = await page.goto(BASE + '/nao-existe'); ok('endereço inexistente mostra a 404', r404.status() === 404 && /ainda não nasceu/.test(await page.textContent('h1')));
  await page.waitForTimeout(1200); await shot(page, 'd-404');
  const rb = await page.goto(BASE + '/briefing'); ok('briefing abre', rb.status() === 200 && (await page.$$('fieldset.block')).length === 6);
  ok('sem erros de JavaScript no computador', errs.length === 0, errs.join(' | '));
  await ctx.close();
}

// ---------------- celular (iPhone, com toque) ----------------
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); await ctx.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const page = await ctx.newPage(); const errs = watch(page);
  for (const u of ['/', '/briefing', '/privacidade', '/en/privacidade', '/404', ...cases.map(c => '/cases/' + c)]) {
    await page.goto(BASE + u); await page.waitForTimeout(300);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(`celular sem rolagem lateral em ${u}`, w <= 390, w);
  }
  await page.goto(BASE + '/'); await page.waitForTimeout(1200);
  const hero = await page.$eval('.hero', e => e.getBoundingClientRect().height);
  ok('celular: topo ocupa a tela inteira e tem espaço para a figura', hero >= 660 && hero <= 900, hero);
  await page.waitForSelector('.hero .figura[data-olhar]', { state: 'attached', timeout: 30000 }).catch(() => {});
  ok('celular: a figura se move sozinha e não segue o dedo', await page.evaluate(async () => {
    const le = () => document.querySelector('.hero .figura').dataset.olhar.split(' ').map(Number); let seguiu = 0;
    for (let i = 0; i < 12; i++) { document.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: 385, clientY: 640 - i * 40, bubbles: true })); await new Promise(r => setTimeout(r, 80)); seguiu += le()[2]; }
    const a = le(); await new Promise(r => setTimeout(r, 4500)); const b = le(); return seguiu === 0 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .02;
  }).catch(() => false));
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
  for (const u of ['/', '/privacidade', '/404', ...cases.map(c => '/cases/' + c)]) {
    await page.goto(BASE + u); await page.waitForTimeout(1800); await settle(page); await noAnim(page);
    await page.addStyleTag({ content: '.dna,.sobre .label{visibility:hidden!important}' }); await page.waitForTimeout(100); // o DNA atrás do texto e o rótulo logo acima confundiriam a medição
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

// ---------------- inglês e troca de idioma ----------------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const page = await ctx.newPage(); const errs = watch(page);
  let sent = null;
  await page.route('https://formsubmit.co/**', r => { sent = JSON.parse(r.request().postData() || '{}'); r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":"true"}' }); });
  const r = await page.goto(BASE + '/en/');
  ok('inglês: /en/ abre com lang="en"', r.status() === 200 && (await page.getAttribute('html', 'lang')) === 'en');
  ok('inglês: título do topo em inglês', /Reveal the essence/.test(await page.textContent('.hero h1')));
  ok('inglês: troca de idioma visível na navbar', await page.$eval('.top .lang', e => e.offsetWidth > 0));
  ok('inglês: EN marcado como atual e PT leva à página em português', (await page.textContent('.top .lang [aria-current]')) === 'EN' && (await page.getAttribute('.top .lang a', 'href')) === '/');
  ok('inglês: título do Método como "enne Method"', /^enne\s*Method/.test((await page.$eval('#metodo h2 .sig', e => e.innerText)).replace(/\n/g, ' ').trim()));
  ok('inglês: links dos cases ficam em /en/', await page.$$eval('.case .row', as => as.every(a => a.getAttribute('href').startsWith('/en/cases/'))));
  await page.click('.top .lang a'); await page.waitForURL(BASE + '/');
  ok('português: PT marcado e EN leva a /en/', (await page.textContent('.top .lang [aria-current]')) === 'PT' && (await page.getAttribute('.top .lang a', 'href')) === '/en/');
  await page.goto(`${BASE}/cases/${cases[0]}`);
  ok('case: troca de idioma leva ao mesmo case em inglês', (await page.getAttribute('.top .lang a', 'href')) === `/en/cases/${cases[0]}`);
  for (const c of cases) { const rr = await page.goto(`${BASE}/en/cases/${c}`); ok(`inglês: /en/cases/${c} abre`, rr.status() === 200 && /All cases/.test(await page.textContent('.back'))); }
  const rb = await page.goto(BASE + '/en/briefing');
  ok('inglês: briefing em inglês com troca de idioma', rb.status() === 200 && /Part\s1\sof\s6/.test(await page.textContent('legend')) && (await page.getAttribute('.top .lang a', 'href')) === '/briefing', [rb.status(), await page.textContent('legend'), await page.getAttribute('.top .lang a', 'href')].join(' / '));
  // Formulário em inglês: mensagens em inglês e envio marcado como "Inglês".
  await page.goto(BASE + '/en/#contato'); await page.waitForTimeout(400);
  await page.click('#form button[type=submit]');
  ok('inglês: erro do formulário em inglês', /fill in your name/.test(await page.textContent('#form .msg')));
  await page.fill('#nome', 'Test Person'); await page.fill('#negocio', 'Test Co'); await page.fill('#email', 'test@example.com');
  await page.click('#form button[type=submit]');
  ok('inglês: formulário pede a faixa de investimento', /budget range/.test(await page.textContent('#form .msg')));
  await page.click('label:has(#fx2)');
  await page.waitForTimeout(3100); await page.click('#form button[type=submit]'); await page.waitForSelector('#form .done', { timeout: 5000 }).catch(() => {});
  ok('inglês: envio confirmado em inglês e marcado como inglês', /Received/.test(await page.textContent('#form')) && sent && /Ingl/.test(sent['Idioma'] || '') && /\(EN\)/.test(sent._subject || ''), JSON.stringify(sent || {}).slice(0, 120));
  // Foto do manifesto: círculo laranja centralizado e um pouco à esquerda.
  await page.goto(BASE + '/');
  const av = await page.$eval('.avatar', e => { const a = e.getBoundingClientRect(); const m = new DOMMatrix(getComputedStyle(e, '::before').transform); return { tx: m.m41, ty: m.m42, w: a.width }; });
  ok('foto: círculo laranja centralizado e deslocado para a esquerda', av.ty === 0 && av.tx < 0, JSON.stringify(av));
  // DNA 3D na seção Sobre: carrega ao chegar perto e acompanha a rolagem.
  await page.goto(BASE + '/'); await page.waitForTimeout(300);
  ok('DNA 3D só carrega perto da seção', !(await page.$('.dna canvas')));
  await page.$eval('.dna', e => e.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('.dna.live canvas'), null, { timeout: 15000 }).catch(() => {});
  ok('DNA 3D aparece no lugar da imagem', await page.$eval('.dna', e => e.classList.contains('live') && e.querySelector('canvas').width > 0));
  const a1 = await (await page.$('.dna')).screenshot();
  await page.mouse.wheel(0, 300); await page.waitForTimeout(1200);
  const a2 = await (await page.$('.dna')).screenshot();
  ok('DNA 3D se movimenta com a rolagem', Buffer.compare(a1, a2) !== 0);
  // fixo na seção: enquanto o texto passa, o DNA continua no mesmo lugar da tela
  const sob = await page.$eval('#sobre', e => ({ top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight }));
  const tops = [];
  for (const f of [0.15, 0.45]) { await page.evaluate(y => window.enneLenis ? window.enneLenis.scrollTo(y, { immediate: true }) : scrollTo(0, y), sob.top + (sob.h - 900) * f); await page.waitForTimeout(400); tops.push(await page.$eval('.dna', e => Math.round(e.getBoundingClientRect().top))); }
  ok('DNA fica fixo na seção enquanto o texto rola', tops.every(x => x === 0) && sob.h > 1000, `${tops} / seção ${sob.h}px`);
  ok('sem linha nem seta entre Serviços e Sobre', !(await page.$('#sobre .sec-cue, #servicos .sec-cue')) && (await page.$eval('#sobre', e => getComputedStyle(e).borderTopWidth)) === '0px');
  {
    const cue = await page.$eval('#contato .sec-cue', e => { const r = e.getBoundingClientRect(), s = e.closest('section').getBoundingClientRect(); return { mid: r.top + r.height / 2 - s.top, cx: r.left + r.width / 2, w: innerWidth, path: e.querySelector('path').getAttribute('d'), line: getComputedStyle(e.closest('section')).borderTopWidth }; });
    const st = await page.$eval('#contato .sec-cue', e => ({ svgAnim: getComputedStyle(e.querySelector('svg')).animationName, borda: getComputedStyle(e).borderTopColor, btn: getComputedStyle(document.querySelector('.hero .btn:not(.solid)')).borderTopColor, extra: getComputedStyle(e, '::before').content }));
    ok('seta parada, no mesmo estilo dos botões e sem laranja', st.svgAnim === 'none' && st.borda === st.btn && st.extra === 'none', JSON.stringify(st));
    ok('seta V e linha entre Manifesto e Formulário', Math.abs(cue.mid) < 2 && Math.abs(cue.cx - cue.w / 2) < 2 && !/v10/.test(cue.path) && cue.line === '1px');
  }
  ok('DNA sem fundo próprio (transparente)', await page.$eval('.dna', e => getComputedStyle(e).backgroundImage === 'none' && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'));
  ok('sem erros de JavaScript nas páginas em inglês', errs.length === 0, errs.join(' | '));
  await ctx.close();

  const m = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); await m.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const mp = await m.newPage();
  await mp.goto(BASE + '/en/');
  const pos = await mp.evaluate(() => { const l = document.querySelector('.top .lang').getBoundingClientRect(), b = document.querySelector('.menu-btn').getBoundingClientRect(); return { lr: l.right, bl: b.left, h: Math.min(...[...document.querySelectorAll('.top .lang>*')].map(x => x.getBoundingClientRect().height)) }; });
  ok('celular: troca de idioma ao lado do Menu, com área de toque', pos.lr <= pos.bl && pos.bl - pos.lr < 40 && pos.h >= 40, JSON.stringify(pos));
  const lay = await mp.evaluate(() => { const d = document.querySelector('.sobre .dna').getBoundingClientRect(), x = document.querySelector('.sobre .txt').getBoundingClientRect(); return { dnaBottom: Math.round(d.bottom), txtTop: Math.round(x.top) }; });
  ok('celular: DNA acima do texto, nunca atrás', lay.dnaBottom <= lay.txtTop, JSON.stringify(lay));
  ok('celular: /en/ sem rolagem lateral', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (SHOTS) { await mp.waitForTimeout(1800); await shot(mp, 'en-mobile-hero'); }
  await mp.goto(BASE + '/en/briefing');
  ok('celular: briefing em inglês sem rolagem lateral', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await m.close();
}

// ---------------- aparelho sem 3D: imagem estática do DNA ----------------
{
  const no3d = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] });
  for (const [label, opt, img] of [['computador', { viewport: { width: 1440, height: 900 } }, 'dna-poster.webp'], ['celular', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, 'dna-poster.webp']]) {
    const p = await (async () => { const c = await no3d.newContext(opt); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1')); return c.newPage(); })();
    await p.goto(BASE + '/'); await p.$eval('.dna', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
    const st = await p.$eval('.dna', e => ({ bg: getComputedStyle(e).backgroundImage, canvas: !!e.querySelector('canvas') }));
    const loaded = await p.evaluate(src => new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = src; }), '/assets/' + img);
    ok(`sem 3D (${label}): mostra a imagem estática do DNA`, !st.canvas && st.bg.includes(img) && loaded, st.bg);
  }
  await no3d.close();
}

// ---------------- compartilhamento ----------------
{
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  ok('imagem de compartilhamento sempre presente', /og:image" content="https:\/\/[^"]+\.(png|jpe?g|webp)"/.test(html));
}

// ---------------- varredura de layout em vários tamanhos ----------------
{
  const sizes = [[320, 568], [320, 640], [360, 740], [390, 664], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1920, 1080], [2560, 1440]];
  const larga = await browser.newPage({ viewport: { width: 1920, height: 935 } }); await larga.addInitScript(() => sessionStorage.setItem('enne-pl', '1')); await larga.goto(BASE + '/'); await larga.waitForTimeout(2500);
  const eq = await larga.evaluate(() => { const x = q => document.querySelector(q).getBoundingClientRect(); return { logo: x('.top .wrap > a :is(svg,img)').left, h1: x('.hero h1').left, fim: innerWidth - x('.top .btn').right }; });
  ok('topo em tela larga: menu e título na mesma margem, igual dos dois lados', Math.abs(eq.logo - eq.h1) < 8 && Math.abs(eq.h1 - eq.fim) < 8 && eq.h1 > 260 && eq.h1 < 320, JSON.stringify(eq)); await larga.close();
  const bad = { overflow: [], cue: [], met: [], label: [], tap: [], dna: [] };
  for (const [w, h] of sizes) {
    const touch = w <= 1024 && h >= w;
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < 700 }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
    const p = await c.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(400);
    await settle(p); await noAnim(p);
    const r = await p.evaluate(() => {
      const ov = (a, b) => a && b && a.width && b.width && !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      const cue = document.querySelector('.hero .cue'), cs = cue && getComputedStyle(cue).display !== 'none' ? cue.getBoundingClientRect() : null;
      const btns = [...document.querySelectorAll('.hero .ctas .btn')].map(b => b.getBoundingClientRect());
      const sig = document.querySelector('.metodo .head h2 .sig'); const i = sig.querySelector('i').getBoundingClientRect(), bb = sig.querySelector('b').getBoundingClientRect();
      const dna = document.querySelector('.sobre .dna').getBoundingClientRect();
      return { overflow: document.documentElement.scrollWidth - innerWidth, cue: !!cs && btns.some(b => ov(cs, b)), gap: bb.left - i.right, dnaLeft: dna.left };
    });
    if (r.overflow > 0) bad.overflow.push(`${w}x${h}:${r.overflow}`);
    if (r.cue) bad.cue.push(`${w}x${h}`);
    if (r.gap < 2) bad.met.push(`${w}x${h}:${r.gap.toFixed(1)}`);
    if (w >= 2000 && r.dnaLeft < 40) bad.dna.push(`${w}x${h}:${Math.round(r.dnaLeft)}`);
    if (touch) {
      const small = await p.evaluate(() => [...document.querySelectorAll('footer nav a, footer .top-link, .top nav a')].filter(a => getComputedStyle(a).display !== 'none' && a.getBoundingClientRect().width && a.getBoundingClientRect().height < 40).map(a => a.textContent.trim()));
      if (small.length) bad.tap.push(`${w}x${h}:${small.join(',')}`);
    }
    if (w <= 400) {
      await p.goto(BASE + '/briefing'); await p.waitForTimeout(300);
      const lab = await p.$eval('.top-label', e => e.scrollWidth <= e.clientWidth + 1);
      if (!lab) bad.label.push(`${w}x${h}`);
    }
    await c.close();
  }
  {
    const c = await browser.newContext({ viewport: { width: 320, height: 640 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
    const p = await c.newPage(); await p.goto(BASE + '/briefing'); await p.waitForTimeout(400);
    const broken = await p.evaluate(() => [...document.querySelectorAll('.nw')].filter(s => s.getClientRects().length > 1).length + (document.querySelectorAll('.nw').length ? 0 : 99));
    ok('"e-mail" não quebra no hífen', broken === 0, broken);
    await c.close();
  }
  ok('varredura: nenhuma rolagem lateral em 11 tamanhos de tela', !bad.overflow.length, bad.overflow.join(' '));
  ok('varredura: "Role" nunca cobre os botões do topo', !bad.cue.length, bad.cue.join(' '));
  ok('varredura: "Método" e "enne" com espaço entre si', !bad.met.length, bad.met.join(' '));
  ok('varredura: rótulo do briefing cabe inteiro no celular pequeno', !bad.label.length, bad.label.join(' '));
  ok('varredura: links do rodapé e da navegação com área de toque ≥ 40px em telas de toque', !bad.tap.length, bad.tap.join(' '));
  ok('varredura: DNA não encosta na borda em telas muito largas', !bad.dna.length, bad.dna.join(' '));
}

// ---------------- downloads só quando necessários ----------------
{
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const p = await c.newPage(); const got = []; p.on('request', r => got.push(r.url()));
  await p.goto(BASE + '/'); await p.waitForTimeout(1200);
  ok('sem pré-carregamento, não baixa os arquivos dele', !got.some(u => /pl-(logo|mark)-glow/.test(u)), got.filter(u => /glow/.test(u)).join(' '));
  await p.$eval('.dna', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  ok('com 3D, não baixa a imagem reserva do DNA', !got.some(u => /dna-poster/.test(u)));
  await c.close();
}

// ---------------- pronto para apresentar ----------------
{
  const placeholder = /ainda vai ser escrito|still being written|Imagens em breve|Images coming soon|lorem ipsum|>\s*undefined\s*<|>\s*null\s*<|\bTODO\b|\bFIXME\b/;
  const files = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') && files.push(path.join(d, e.name)));
  walk(DIST);
  const hits = files.filter(f => placeholder.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(DIST, f));
  ok('nenhum texto provisório nas páginas publicadas', !hits.length, hits.join(' '));
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const p = await c.newPage(); await p.goto(BASE + '/'); await p.$eval('.sign', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(800);
  const av = await p.$eval('.avatar', e => { const i = e.querySelector('img'); return i ? { src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 } : { src: '', ok: true }; });
  ok('foto do painel entregue reduzida (otimizador de imagens) e carregando', (!av.src || /^\/_vercel\/image\?url=%2Fassets%2Fuploads%2F/.test(av.src) || !/uploads/.test(av.src)) && av.ok, JSON.stringify(av));
  await c.close();
}

// ---------------- pré-carregamento ----------------
{
  for (const [label, opt] of [['computador', { viewport: { width: 1440, height: 900 } }], ['celular', { ...devices['iPhone 13'], deviceScaleFactor: 1 }]]) {
    const c = await browser.newContext(opt); const p = await c.newPage(); const errs = watch(p);
    await p.goto(BASE + '/'); await p.waitForTimeout(400);
    const during = await p.evaluate(() => ({ pl: document.documentElement.classList.contains('pl'), vis: getComputedStyle(document.querySelector('.pl-screen')).display !== 'none', heroIn: document.querySelector('.hero .split').classList.contains('in'), mask: getComputedStyle(document.querySelector('.pl-logo .pl-shape')).maskImage || getComputedStyle(document.querySelector('.pl-logo .pl-shape')).webkitMaskImage }));
    ok(`pré-carregamento (${label}): logo na tela e conteúdo esperando`, during.pl && during.vis && !during.heroIn && /logo-claro\.svg/.test(during.mask), JSON.stringify(during));
    const pl = await p.evaluate(async () => { const h = document.querySelector('.pl-logo .pl-halo'), m = document.querySelector('.pl-mark'); const g = getComputedStyle(h).maskImage || getComputedStyle(h).webkitMaskImage; const ok = await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = '/assets/pl-logo-glow.webp'; }); return { g, ok, filter: getComputedStyle(h).filter, mark: m.offsetWidth }; });
    ok(`pré-carregamento (${label}): brilho por máscara pronta, sem filtro CSS (funciona no iPhone)`, /pl-logo-glow\.webp/.test(pl.g) && pl.ok && pl.filter === 'none', JSON.stringify(pl));
    ok(`pré-carregamento (${label}): símbolo em tamanho visível`, pl.mark >= 56, pl.mark);
    if (label === 'computador' && SHOTS) { await p.waitForTimeout(1300); await shot(p, 'preload'); }
    await p.waitForFunction(() => !document.documentElement.classList.contains('pl'), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(600);
    const after = await p.evaluate(() => ({ pl: document.documentElement.classList.contains('pl'), heroIn: document.querySelector('.hero .split').classList.contains('in'), shown: getComputedStyle(document.querySelector('.pl-screen')).display }));
    ok(`pré-carregamento (${label}): some e o topo aparece aos poucos`, !after.pl && after.heroIn && after.shown === 'none', JSON.stringify(after));
    await p.reload(); await p.waitForTimeout(300);
    ok(`pré-carregamento (${label}): só uma vez por visita`, !(await p.evaluate(() => document.documentElement.classList.contains('pl'))));
    ok(`pré-carregamento (${label}): sem erros`, errs.length === 0, errs.join(' | '));
    await c.close();
  }
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
    const p = await c.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(800);
    await p.click('.top .wrap > a.btn[href$="#contato"]'); await p.waitForTimeout(1800);
    const hashAfterClick = await p.evaluate(() => location.hash);
    await p.evaluate(() => { window.enneLenis && enneLenis.stop(); scrollTo(0, 1500); }); await p.waitForTimeout(300);
    await p.reload(); await p.waitForTimeout(1500);
    const y = await p.evaluate(() => scrollY);
    ok('recarregar começa no topo (não pula para o formulário)', hashAfterClick === '' && y < 5, `hash=${hashAfterClick} y=${y}`);
    // Serviços: teclas, frase, botão que marca o formulário, um clique de som por tecla; e o "voltar" depois de um case
    for (const [u, frase] of [['/', 'Para relançar por inteiro.'], ['/en/', 'To relaunch in full.']]) {
      const s = await c.newPage(), erros = []; s.on('pageerror', e => erros.push(e.message));
      await s.addInitScript(() => { window.sons = 0; const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.sons++; return f.apply(this, a); }; });
      await s.goto(BASE + u); await s.waitForTimeout(900); await s.mouse.click(700, 8);
      await s.evaluate(() => window.enneLenis ? enneLenis.scrollTo('#servicos', { immediate: true }) : document.querySelector('#servicos').scrollIntoView()); await s.waitForTimeout(900);
      const n = [];
      for (const i of [1, 2, 3]) {
        const q = await (await s.$(`.tk-bs button:nth-child(${i})`)).boundingBox(), a = await s.evaluate(() => sons);
        await s.mouse.move(q.x + q.width / 2, q.y + q.height / 2, { steps: 5 }); await s.waitForTimeout(450);
        n.push(await s.evaluate(() => sons) - a);
      }
      await s.waitForTimeout(2600);
      const fotos = await s.evaluate(async () => (await Promise.all(['l0', 'l1', 'l2', 'l3', 'brasa', 'icone', 'prova'].map(n => fetch('/assets/teclas/' + n + '.webp')))).every(r => r.ok));
      ok(`serviços em ${u}: a tecla troca a frase e as fotos carregam`, (await s.$eval('.tk-t.on .tk-frase', e => e.textContent)) === frase && (await s.$$('.tk-t.on')).length === 1 && fotos && !erros.length, erros.join(' | '));
      ok(`serviços em ${u}: cada um tem resumo de até 3 linhas`, await s.$$eval('.tk-t small', es => es.length === 3 && es.every(e => e.textContent.trim().length > 40 && e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight) < 3.2)));
      ok(`serviços em ${u}: um clique de som por tecla`, n.join() === '1,1,1', n.join());
      await s.click('.tk-t.on .btn'); await s.waitForTimeout(1700);
      ok(`serviços em ${u}: o botão leva ao formulário com a opção marcada`, await s.$eval('#of3', e => e.checked) && Math.abs(await s.$eval('#contato', e => e.getBoundingClientRect().top)) < 160);
      const antes = await s.isVisible('#historia'); await s.click('.adianta'); await s.waitForTimeout(700);
      ok(`formulário em ${u}: detalhes opcionais abrem`, !antes && await s.isVisible('#historia'));
      await s.close();
    }
    {
      const s = await c.newPage(); await s.goto(BASE + '/'); await s.waitForTimeout(800);
      await s.evaluate(() => window.enneLenis ? enneLenis.scrollTo(1300, { immediate: true }) : scrollTo(0, 1300)); await s.waitForTimeout(300);
      await s.goto(BASE + '/cases/' + cases[0]); await s.waitForTimeout(500); await s.goBack(); await s.waitForTimeout(1500);
      const y = await s.evaluate(() => scrollY); ok('voltar de um case devolve ao ponto em que a pessoa estava', Math.abs(y - 1300) < 120, 'y=' + y); await s.close();
    }
    const p2 = await c.newPage(); await p2.goto(BASE + '/#contato'); await p2.waitForTimeout(2200);
    const arr = await p2.evaluate(() => ({ h: location.hash, top: Math.round(document.querySelector('#contato').getBoundingClientRect().top) }));
    ok('link com âncora de fora ainda leva à seção e limpa o endereço', arr.h === '' && arr.top >= 0 && arr.top < 140, JSON.stringify(arr));
    await c.close();
  }
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
    const p = await c.newPage(); await p.goto(BASE + '/#sobre'); await p.waitForTimeout(2000);
    await p.click('.top .brand'); await p.waitForTimeout(1800);
    const s = await p.evaluate(() => ({ url: location.pathname + location.hash, y: scrollY }));
    await p.reload(); await p.waitForTimeout(1200);
    const y2 = await p.evaluate(() => scrollY);
    ok('ícone da navegação: volta ao topo, endereço da home e recarrega no topo', s.url === '/' && s.y < 5 && y2 < 5, JSON.stringify({ ...s, y2 }));
    await p.goto(BASE + '/cases/' + cases[0]); await p.waitForTimeout(800);
    await p.click('.top .brand'); await p.waitForURL(BASE + '/'); await p.waitForTimeout(800);
    ok('ícone na página de case leva à home, no topo', (await p.evaluate(() => location.pathname + location.hash)) === '/' && (await p.evaluate(() => scrollY)) < 5);
    await c.close();
  }
  const r = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const rp = await r.newPage();
  await rp.goto(BASE + '/');
  ok('pré-carregamento desligado com "reduzir movimento"', !(await rp.evaluate(() => document.documentElement.classList.contains('pl'))));
  await r.close();
}

// ---------------- celular: som ao tocar nas teclas ----------------
// Alguns navegadores de celular informam o clique de um toque como se fosse de mouse; o som não pode depender disso.
for (const comoMouse of [false, true]) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await c.addInitScript(m => {
    sessionStorage.setItem('enne-pl', '1'); window.sons = 0;
    const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) window.sons++; return f.apply(this, a); };
    if (m) { const d = Object.getOwnPropertyDescriptor(PointerEvent.prototype, 'pointerType'); Object.defineProperty(PointerEvent.prototype, 'pointerType', { get() { return this.type === 'click' ? 'mouse' : d.get.call(this); } }); }
  }, comoMouse);
  const p = await c.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(900);
  await p.evaluate(() => { const y = document.querySelector('.tk-foto').getBoundingClientRect().top + scrollY - 200; window.enneLenis ? enneLenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }); await p.waitForTimeout(1200);
  const n = [];
  for (const i of [1, 2, 3, 3]) {
    const a = await p.evaluate(() => sons), q = await p.evaluate(i => { const r = document.querySelector(`.tk-bs button:nth-child(${i})`).getBoundingClientRect(), e = Math.max(r.left, 4), d = Math.min(r.right, innerWidth - 4); return { x: (e + d) / 2, y: r.top + r.height / 2, livre: d - e > 8 }; }, i);
    if (q.livre) await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(900);
    n.push(await p.evaluate(() => sons) - a);
  }
  ok(`celular: um som por toque na tecla${comoMouse ? ' (clique informado como mouse)' : ''}`, n.join() === '1,1,1,1', n.join());
  await c.close();
}

// Privacidade: abre nos dois idiomas, tem link no rodapé e no formulário, e a contagem de visitas não leva o que vem depois de ? ou #.
{
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => sessionStorage.setItem('enne-pl', '1'));
  const p = await c.newPage(); const errs = watch(p);
  for (const [b, w] of [['', 'Seus direitos'], ['/en', 'Your rights']]) {
    const r = await p.goto(BASE + b + '/privacidade');
    const x = await p.evaluate(() => ({ n: document.querySelectorAll('.pv-item').length, t: document.querySelector('main').textContent, m: document.querySelectorAll('.pv a[href^="mailto:"]').length }));
    ok(`privacidade${b}: abre completa e com contato`, r.status() === 200 && x.n === 8 && x.t.includes(w) && x.m === 2 && !x.t.includes('__'), JSON.stringify([x.n, x.m]));
    await p.goto(BASE + b + '/');
    ok(`privacidade${b}: link no rodapé e no formulário`, await p.evaluate(h => ['footer', '#form'].every(s => document.querySelector(`${s} a[href="${h}"]`)), b + '/privacidade'));
    await p.goto(BASE + b + '/briefing');
    ok(`privacidade${b}: link no briefing`, !!(await p.$(`#form a[href="${b}/privacidade"]`)));
  }
  ok('métricas: endereço enviado sem ? e #', await p.evaluate(() => [...window.vaq].find(a => a[0] === 'beforeSend')[1]({ type: 'pageview', url: 'https://x/y?nome=a#b' }).url === 'https://x/y'));
  ok('privacidade: sem erros de JavaScript', !errs.length, errs.join(' | '));
  await c.close();
}

await browser.close(); server.close();
const fail = results.filter(r => !r[0]);
for (const [pass, name, info] of results) console.log(`${pass ? '✔' : '✘'} ${name}${!pass && info !== '' ? `  [${info}]` : ''}`);
console.log(`\n${results.length - fail.length}/${results.length} testes passaram.`);
process.exit(fail.length ? 1 : 0);
