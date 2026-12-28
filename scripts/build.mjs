// Gera o site em dist/ a partir do conteúdo em content/ (editado pelo Pages CMS).
// Uso: node scripts/build.mjs   (a Vercel roda isso a cada publicação)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const SITE_URL = 'https://ennestudio.vercel.app';
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = p => JSON.parse(read(p));

// ---------- utilidades ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const has = v => v !== undefined && v !== null && String(v).trim() !== '';
const slugOf = f => path.basename(f, '.json');

// Markdown simples (o que o editor de texto rico do Pages CMS produz).
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy" decoding="async">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g, '$1<em>$2</em>');
}
function md(src) {
  if (!has(src)) return '';
  const out = []; let list = null, para = [];
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
  for (const raw of String(src).replace(/\r/g, '').split('\n')) {
    const l = raw.trim();
    let m;
    if (!l) { flushP(); flushL(); continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { flushP(); flushL(); const n = Math.min(4, m[1].length + 1); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if ((m = l.match(/^[-*]\s+(.*)$/)) || (m = l.match(/^\d+[.)]\s+(.*)$/))) {
      flushP(); const t = /^\d/.test(l) ? 'ol' : 'ul';
      if (!list || list.t !== t) { flushL(); list = { t, items: [] }; }
      list.items.push(m[1]); continue;
    }
    if ((m = l.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push(`<blockquote><p>${inline(m[1])}</p></blockquote>`); continue; }
    flushL(); para.push(l);
  }
  flushP(); flushL();
  return out.join('\n');
}

// Título com cada palavra numa máscara (revelação palavra por palavra) e ponto final em laranja.
function split(text) {
  let t = String(text ?? '').trim(), dot = '';
  if (/\.$/.test(t) && !/\.\.$/.test(t)) { dot = '.'; t = t.slice(0, -1); }
  const words = t.split(/\s+/).filter(Boolean);
  return words.map((w, i) => `<span class="w"><span style="--wi:${i}">${esc(w)}${i === words.length - 1 && dot ? `<span class="dot">${esc(dot)}</span>` : ''}</span></span>`).join(' ');
}
const arrow = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5"/></svg>';


// ---------- idiomas ----------
// Português na raiz (/), inglês em /en/. Textos fixos da interface ficam aqui;
// os textos editáveis ficam em content/site.json e content/en/site.json.
const LANGS = ['pt', 'en'];
const T = {
  pt: {
    html: 'pt-BR', og: 'pt_BR', base: '', name: 'Português',
    skip: 'Pular para o conteúdo', home: 'voltar ao início', goHome: 'ir para o início',
    nav: [['cases', 'Cases'], ['metodo', 'Método'], ['servicos', 'Serviços'], ['sobre', 'Sobre']],
    talk: 'Vamos conversar', menu: 'Menu', contact: 'Contato', footNav: 'Rodapé', mainNav: 'Principal',
    rights: 'Todos os direitos reservados.', clock: 'Horário de Brasília', country: 'Brasil', top: 'Voltar ao topo',
    langLabel: 'Idioma', scroll: 'Role', served: 'marcas atendidas', toForm: 'Ir para o formulário', scrollTo: 'Rolar para os cases',
    allProjects: 'Ver todos os projetos', fullProject: 'Ver projeto completo', soon: 'Portfólio completo em preparação',
    method: 'Método', methodSteps: 'Etapas do Método enne', email: 'Prefere e-mail?', copy: 'Copiar',
    flagsIn: 'Projetos', and: 'e', flags: { br: 'no Brasil', de: 'na Alemanha', pt: 'em Portugal' }, countries: { br: 'Brasil', de: 'Alemanha', pt: 'Portugal' },
    allCases: 'Todos os cases', caseN: 'Case', seg: 'Segmento', job: 'Entrega', year: 'Ano',
    challenge: 'O desafio', done: 'O que foi feito', result: 'Resultado',
    before: 'Antes', after: 'Depois', beforeAfter: 'Antes e depois', drag: 'Arraste para comparar antes e depois',
    image: 'imagem', next: 'Próximo case', soonImg: 'Imagens em breve', cta: 'Tem um negócio assim?', caseTitle: 'Case ennestudio',
    briefLabel: 'Método enne<span class="lx"> · Entender</span>', briefDesc: 'Briefing de projeto da ennestudio.',
    nfTitle: 'Página não encontrada', nfLabel: 'Erro 404', nfH: 'Essa página ainda não nasceu.',
    nfP: 'O endereço pode ter mudado ou nunca existiu. O resto do site está onde sempre esteve.', nfHome: 'Voltar ao início', seeCases: 'Ver cases',
    privacy: 'Privacidade', privH: 'Seus dados, sem letra miúda.', privDesc: 'Quais dados o site da ennestudio recebe, para que servem, por quanto tempo ficam guardados e como pedir para apagar.',
  },
  en: {
    html: 'en', og: 'en_US', base: '/en', name: 'English',
    skip: 'Skip to content', home: 'back to top', goHome: 'go to the home page',
    nav: [['cases', 'Cases'], ['metodo', 'Method'], ['servicos', 'Services'], ['sobre', 'About']],
    talk: "Let's talk", menu: 'Menu', contact: 'Contact', footNav: 'Footer', mainNav: 'Main',
    rights: 'All rights reserved.', clock: 'Brasília time', country: 'Brazil', top: 'Back to top',
    langLabel: 'Language', scroll: 'Scroll', served: 'brands served', toForm: 'Go to the form', scrollTo: 'Scroll to the cases',
    allProjects: 'See all projects', fullProject: 'See the full project', soon: 'Full portfolio coming soon',
    method: 'Method', methodSteps: 'Stages of the enne Method', email: 'Prefer email?', copy: 'Copy',
    flagsIn: 'Projects in', and: 'and', flags: { br: 'Brazil', de: 'Germany', pt: 'Portugal' }, countries: { br: 'Brazil', de: 'Germany', pt: 'Portugal' },
    allCases: 'All cases', caseN: 'Case', seg: 'Industry', job: 'Scope', year: 'Year',
    challenge: 'The challenge', done: 'What we did', result: 'Result',
    before: 'Before', after: 'After', beforeAfter: 'Before and after', drag: 'Drag to compare before and after',
    image: 'image', next: 'Next case', soonImg: 'Images coming soon', cta: 'Got a business like this?', caseTitle: 'ennestudio case',
    briefLabel: 'enne Method<span class="lx"> · Explore</span>', briefDesc: 'ennestudio project briefing.',
    nfTitle: 'Page not found', nfLabel: 'Error 404', nfH: "This page hasn't been born yet.",
    nfP: "The address may have changed or never existed. The rest of the site is right where it's always been.", nfHome: 'Back to home', seeCases: 'See cases',
    privacy: 'Privacy', privH: 'Your data, no fine print.', privDesc: 'What data the ennestudio site receives, what it is used for, how long it is kept and how to have it deleted.',
  },
};

// ---------- conteúdo ----------
// O inglês completa o português: campo vazio em inglês usa o valor em português.
function merge(base, over) {
  if (Array.isArray(base) && Array.isArray(over)) {
    if (!over.length) return base;
    if (base.every(x => x && typeof x === 'object')) return over.map((o, i) => merge(base[i] ?? {}, o));
    return over;
  }
  if (base && typeof base === 'object' && over && typeof over === 'object') {
    const out = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return has(over) || typeof over === 'boolean' || typeof over === 'number' ? over : base;
}
const sitePT = json('content/site.json');
const SITE = { pt: sitePT, en: merge(sitePT, fs.existsSync(path.join(ROOT, 'content/en/site.json')) ? json('content/en/site.json') : {}) };
const casesPT = fs.readdirSync(path.join(ROOT, 'content/cases'))
  .filter(f => f.endsWith('.json'))
  .map(f => ({ slug: slugOf(f), ...json(`content/cases/${f}`) }))
  .filter(c => c.publicado !== false && has(c.nome))
  .sort((a, b) => (Number(a.ordem) || 999) - (Number(b.ordem) || 999) || a.nome.localeCompare(b.nome));
const CASES = { pt: casesPT, en: casesPT.map(c => merge(c, c.en || {})) };

// Versão dos arquivos (o navegador baixa de novo quando algo muda).
const v = crypto.createHash('md5').update(['assets/style.css', 'assets/site.js', 'assets/form.js', 'assets/dna.js', 'assets/hero.js', 'assets/figura.js', 'assets/servicos.js'].map(read).join('')).digest('hex').slice(0, 8);
const year = new Date().getFullYear();
const ext = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" stroke="currentColor" stroke-width="1.5"/></svg>';
const homeUrl = lang => T[lang].base + '/';

// ---------- moldura comum ----------
// path: endereço da página sem o prefixo do idioma (ex.: '/', '/cases/elewar').
function layout(lang, { title, desc, image, path: pg, body, home = false, noindex = false, headerLabel = '' }) {
  const t = T[lang], site = SITE[lang];
  const url = pg === '/' ? homeUrl(lang) : t.base + pg;
  const urlOf = l => (pg === '/' ? homeUrl(l) : T[l].base + pg);
  const p = home ? '' : homeUrl(lang);
  const c = site.contato || {};
  const ig = has(c.instagram) ? `<a href="https://instagram.com/${esc(String(c.instagram).replace(/^@/, ''))}" target="_blank" rel="noopener">Instagram</a>` : '';
  const switcher = `<div class="lang" role="group" aria-label="${t.langLabel}">${LANGS.map(l => l === lang
    ? `<span aria-current="true" title="${T[l].name}">${l.toUpperCase()}</span>`
    : `<a href="${urlOf(l)}" hreflang="${T[l].html}" lang="${T[l].html}" title="${T[l].name}">${l.toUpperCase()}</a>`).join('')}</div>`;
  return `<!DOCTYPE html>
<html lang="${t.html}">
<head>
<meta charset="utf-8">
<script>try{var n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload'&&location.hash.length<2)history.scrollRestoration='manual'}catch(e){}</script>
<script>(function(d){d.classList.add('js');try{if(!sessionStorage.getItem('enne-pl')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('pl');sessionStorage.setItem('enne-pl','1');['/assets/logo-claro.svg','/assets/simbolo-claro.svg','/assets/pl-logo-glow.webp','/assets/pl-mark-glow.webp'].forEach(function(h){var l=document.createElement('link');l.rel='preload';l.as='image';l.href=h;document.head.appendChild(l)});setTimeout(function(){d.classList.remove('pl','pl-out')},7000)}}catch(e){}})(document.documentElement)</script>

<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="theme-color" content="#070707">
<link rel="canonical" href="${SITE_URL}${url}">
${LANGS.map(l => `<link rel="alternate" hreflang="${T[l].html}" href="${SITE_URL}${urlOf(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE_URL}${urlOf('pt')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${t.og}">
<meta property="og:site_name" content="ennestudio">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE_URL}${url}">
<meta property="og:image" content="${SITE_URL}${esc(image || site.seo.imagem || "/assets/og.png")}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600&family=Luxurious+Script&family=42dot+Sans:wght@300;400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v=${v}">
</head>
<body${home ? ' class="home"' : ''}>
<div class="pl-screen" aria-hidden="true"><div class="pl-item pl-logo"><i class="pl-halo"></i><i class="pl-shape"></i></div><div class="pl-item pl-mark"><i class="pl-halo"></i><i class="pl-shape"></i></div></div>
<a class="skip" href="#conteudo">${t.skip}</a>

<header class="top${headerLabel ? ' dark' : ''}" id="top">
  <div class="wrap">
    <a class="brand" href="${homeUrl(lang)}" aria-label="ennestudio, ${home ? t.home : t.goHome}"><img src="/assets/simbolo-claro.svg" alt="" width="40" height="22"></a>
    ${headerLabel ? `<span class="label top-label">${headerLabel}</span>${switcher}` : `<nav aria-label="${t.mainNav}">${t.nav.map(([id, n]) => `<a href="${p}#${id}">${n}</a>`).join('')}</nav>
    ${switcher}
    <a class="btn" href="${p}#contato">${t.talk}</a>
    <button class="btn menu-btn" type="button" aria-expanded="false" aria-controls="mnav">${t.menu}</button>`}
  </div>
</header>
${headerLabel ? '' : `<div class="mnav" id="mnav">
  <nav aria-label="${t.menu}">${t.nav.map(([id, n], i) => `<a href="${p}#${id}"><small>0${i + 1}</small>${n}</a>`).join('')}</nav>
  <a class="btn solid" href="${p}#contato">${t.talk} ${arrow}</a>
  <p class="mfoot"><span>Brand &amp; Web Design</span><span>enne © ${year}</span></p>
</div>`}

<main id="conteudo">
${body}
</main>

<footer>
  <div class="wrap">
    <a class="brand" href="${homeUrl(lang)}" aria-label="ennestudio, ${home ? t.home : t.goHome}"><img src="/assets/logo-claro.svg" alt="ennestudio Creative Lab" width="120" height="29"></a>
    <nav aria-label="${t.footNav}">${t.nav.map(([id, n]) => `<a href="${p}#${id}">${n}</a>`).join('')}<a href="${p}#contato">${t.contact}</a>${ig}</nav>
    <div class="legal">
      <span>© <span data-year>${year}</span> ennestudio. ${t.rights}</span>
      <a class="priv-link" href="${t.base}/privacidade">${t.privacy}</a>
      <span class="clock" aria-label="${t.clock}"><i aria-hidden="true"></i><span>${t.country}, <time data-clock>--:--</time> (BRT)</span></span>
      <a class="top-link" href="#">${t.top} <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a>
    </div>
  </div>
  <div class="giant" aria-hidden="true">ennestudio</div>
</footer>

<script>window.ENNE=${JSON.stringify({ email: c.email || '', whatsapp: String(c.whatsapp || '').replace(/\D/g, '') }).replace(/</g, '\\u003c')}</script>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};va('beforeSend',function(e){return Object.assign({},e,{url:e.url.split(/[?#]/)[0]})})</script>
<script src="/_vercel/insights/script.js" defer></script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/site.js?v=${v}" defer></script>
<script src="/assets/form.js?v=${v}" defer></script>
<script src="/assets/hero.js?v=${v}" defer></script>
<script src="/assets/figura.js?v=${v}" defer></script>
<script src="/assets/servicos.js?v=${v}" defer></script>
</body>
</html>
`;
}

// ---------- página inicial ----------
// bandeiras em círculo (ao lado do rótulo do topo)
const FLAGS = { // desenho e cor do brilho
  br: ['<path fill="#00a850" d="M0 0h24v24H0z"/><path fill="#ffde00" d="M12 4.4 21.6 12 12 19.6 2.4 12z"/><circle cx="12" cy="12" r="4.4" fill="#1c3fc4"/>', 'rgba(0,190,90,.55)'],
  de: ['<path fill="#17171a" d="M0 0h24v8H0z"/><path fill="#f2202e" d="M0 8h24v8H0z"/><path fill="#ffd000" d="M0 16h24v8H0z"/>', 'rgba(255,170,0,.5)'],
  pt: ['<path fill="#009a4e" d="M0 0h10v24H0z"/><path fill="#fa2330" d="M9.6 0H24v24H9.6z"/><circle cx="9.6" cy="12" r="3.7" fill="none" stroke="#ffde00" stroke-width="1.8"/><circle cx="9.6" cy="12" r="1.6" fill="#fff"/>', 'rgba(255,50,50,.55)'],
};
function flags(lang, list) {
  const t = T[lang];
  const items = (list || []).filter(c => FLAGS[c]);
  if (!items.length) return '';
  const names = items.map(c => t.flags[c]);
  const label = `${t.flagsIn} ${names.length > 1 ? names.slice(0, -1).join(', ') + ` ${t.and} ` + names.at(-1) : names[0]}`;
  return `<span class="flags" role="img" aria-label="${label}">${items.map(c => `<span style="--c:${FLAGS[c][1]}" aria-hidden="true"><svg viewBox="0 0 24 24">${FLAGS[c][0]}</svg><em>${t.countries[c]}</em></span>`).join('')}</span>`;
}
function firstPrice(site) {
  for (const g of site.servicos.grupos || []) if (has(g.preco)) return `${g.titulo}: ${g.preco.charAt(0).toLowerCase()}${g.preco.slice(1)}.${has(g.nota) ? ` ${g.nota}` : ''}`;
  return '';
}

// Imagens enviadas pelo painel: a Vercel entrega reduzidas e em WebP (a foto original pode ter vários MB).
const opt = (src, w) => /^\/assets\/uploads\//.test(src || '') ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${w}&q=80` : src;
const srcset = src => /^\/assets\/uploads\//.test(src || '') ? ` srcset="${[640, 1080, 1920].map(w => `${esc(opt(src, w))} ${w}w`).join(', ')}" sizes="(max-width: 900px) 100vw, 1200px"` : '';

function home(lang) {
  const t = T[lang], site = SITE[lang], cases = CASES[lang], base = t.base;
  const h = site.hero, pr = site.prova, m = site.metodo, s = site.servicos, so = site.sobre, c = site.contato;
  const caseRows = cases.map((k, i) => `
        <li class="case"><a class="row" href="${base}/cases/${k.slug}"${has(k.capa) ? ` data-img="${esc(opt(k.capa, 640))}"` : ''}>
          <span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(k.nome)}</h3><span class="seg">${esc(k.segmento)}</span><span class="job">${esc(k.entrega)}</span><i class="go" aria-hidden="true">${arrow}</i>
        </a></li>`).join('');
  const steps = (m.etapas || []).map((e, i) => `
        <li class="card" style="--i:${i}">
          <div class="card-top"><span class="L" aria-hidden="true">${esc(e.letra)}</span><span class="idx">0${i + 1} / 0${m.etapas.length}</span></div>
          <div class="card-body"><span class="capsule">${esc(e.nome)}</span><p>${esc(e.texto)}</p></div>
        </li>`).join('');
  const servs = (s.grupos || []).slice(0, 3); // três teclas fotografadas, uma por serviço
  const arrowServ = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5"/></svg>';
  // Método enne: em português "Método enne", em inglês "enne Method" (mesmo estilo: script desfocado + Manrope).
  const sig = `<i><span class="s0">${t.method}</span><span class="s1" aria-hidden="true">${t.method}</span><span class="s2" aria-hidden="true">${t.method}</span></i>`;
  const form = lang === 'pt'
    ? read('templates/contato-form.html').replace('__PRICE__', esc(firstPrice(site)))
    : read(`templates/contato-form.${lang}.html`).replace('__PRICE__', esc(firstPrice(site)));
  const body = `
  <section class="hero com-figura">
    <div class="wrap">
      <p class="label kicker">${flags(lang, h.paises)}<span>${esc(h.rotulo)}</span>${has(h.rotulo_extra) ? `<span class="extra"><span class="sep" aria-hidden="true"> · </span>${esc(h.rotulo_extra)}</span>` : ''}</p>
      <h1 class="split">${split(h.titulo)}</h1>
      <p class="lead">${esc(h.texto)}</p>
      <div class="ctas">
        <a class="btn solid" href="#contato">${esc(h.botao)}${arrow}</a>
        <a class="btn" href="#cases">${esc(h.botao_secundario)}</a>
      </div>
    </div>
    <a class="cue" href="#cases" aria-label="${t.scrollTo}"><span class="label">${t.scroll}</span><i></i></a>
    <div class="moldura" aria-hidden="true"><div class="wrap"><span class="label">enne © ${year}</span><span class="label">${esc(pr.numero)} ${t.served}</span></div></div>
  </section>

  <section id="cases">
    <div class="wrap">
      <div class="head">
        <h2 class="split">${split(site.cases.titulo)}</h2>
        <p>${esc(site.cases.texto)}</p>
      </div>
      <ul class="index" id="caseList">${caseRows}
      </ul>
      ${has(site.cases.behance) ? `<div class="all"><a class="btn" href="${esc(site.cases.behance)}" target="_blank" rel="noopener">${t.allProjects}${ext}</a></div>` : ''}
    </div>
    <div class="peek" aria-hidden="true"><img alt=""></div>
  </section>

  <section class="metodo" id="metodo">
    <div class="wrap mgrid">
      <div class="head mhead">
        <h2><span class="sig fade${lang === 'en' ? ' after' : ''}">${lang === 'en' ? `<b>enne</b>${sig}` : `${sig}<b>enne</b>`}</span></h2>
        <p>${esc(m.texto)}</p>
        <ol class="progress" aria-hidden="true">${(m.etapas || []).map((e, i) => `<li data-step="${i}"><span>0${i + 1}</span>${esc(e.nome)}</li>`).join('')}</ol>
      </div>
      <ol class="stack" aria-label="${t.methodSteps}">${steps}
      </ol>
    </div>
  </section>

  <section class="sv-sec" id="servicos">
    <div class="wrap">
      <div class="head"><h2 class="split">${split(s.titulo)}</h2></div>
      <div class="tk">
        <div class="tk-palco"><div class="tk-foto">
          <img alt="" src="/assets/teclas/prova.webp?v=${v}" width="2000" height="727" loading="lazy" decoding="async"><canvas aria-hidden="true"></canvas>
          <div class="tk-bs" role="tablist" aria-label="${esc(s.titulo)}">${servs.map((g, i) => `<button type="button" role="tab" id="sv-b${i}" aria-controls="sv-p${i}" aria-selected="${!i}" aria-label="${esc(g.titulo)}"></button>`).join('')}</div>
        </div></div>
        <div class="tk-txt">${servs.map((g, i) => `
          <div class="tk-t${i ? '' : ' on'}" role="tabpanel" id="sv-p${i}" aria-labelledby="sv-b${i}">
            <div class="tk-e"><h3>${esc(g.titulo)}</h3><p class="tk-frase">${esc(g.frase)}</p></div>
            <div><p>${esc(g.resumo)}${has(g.detalhe) ? `<small>${esc(g.detalhe)}</small>` : ''}</p><a class="btn solid" href="#contato" data-of="of${i + 1}">${esc(g.botao)}${arrowServ}</a></div>
          </div>`).join('')}
        </div>
      </div>
    </div>
  </section>

  <section class="sobre" id="sobre">
    <div class="grid">
      <div class="img dna" role="img" aria-label="${esc(so.imagem_descricao)}" data-dna="/assets/dna.js?v=${v}"></div>
      <div class="txt">
        <p class="label">${esc(so.rotulo)}</p>
        <h2 class="split">${split(so.titulo)}</h2>
        ${(so.manifesto || []).map((x, i) => `<p${i === 0 ? ' class="first"' : ''}>${esc(x)}</p>`).join('\n        ')}
        <div class="sign"><span class="avatar">${has(so.foto) ? `<img src="${esc(opt(so.foto, 128))}" alt="${esc(so.assinatura)}" width="64" height="64" loading="lazy" decoding="async">` : '<i aria-hidden="true"></i>'}</span><div><b>${esc(so.assinatura)}</b><span>${esc(so.cargo)}</span></div></div>
      </div>
    </div>
  </section>

  <section class="contato" id="contato">
    <a class="sec-cue" href="#contato" aria-label="${t.toForm}"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 5.75l4.5 4.5 4.5-4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
    <div class="wrap">
      <div class="head">
        <div>
          ${has(c.disponibilidade) ? `<p class="status"><i aria-hidden="true"></i>${esc(c.disponibilidade)}</p>` : ''}
          <h2 class="split">${split(c.titulo)}</h2>
        </div>
        <div>
          <p>${esc(c.texto)}</p>
          ${has(c.email) ? `<p class="mail">${t.email} <a href="mailto:${esc(c.email)}">${esc(c.email)}</a> <button class="copy" type="button" data-copy="${esc(c.email)}">${t.copy}</button></p>` : ''}
        </div>
      </div>
${form}
    </div>
  </section>`;
  return layout(lang, { title: site.seo.titulo, desc: site.seo.descricao, path: '/', body, home: true });
}

// ---------- página de case ----------
function behanceBtn(t, k) {
  return has(k.behance)
    ? `<a class="btn solid" href="${esc(k.behance)}" target="_blank" rel="noopener">${t.fullProject}${ext}</a>`
    : `<span class="soon"><i aria-hidden="true"></i>${t.soon}</span>`;
}
function casePage(lang, k, i) {
  const t = T[lang], site = SITE[lang], cases = CASES[lang], base = t.base;
  const next = cases[(i + 1) % cases.length];
  const meta = [[t.seg, k.segmento], [t.job, k.entrega], [t.year, k.ano]].filter(([, x]) => has(x));
  const cover = has(k.capa)
    ? `<figure class="cover"><img src="${esc(opt(k.capa, 1920))}"${srcset(k.capa)} alt="${esc(k.nome)}" fetchpriority="high" decoding="async"></figure>`
    : '';
  const compare = has(k.antes) && has(k.depois) ? `
    <section class="cs-compare">
      <div class="wrap">
        <p class="label">${t.beforeAfter}</p>
        <div class="compare" style="--pos:50%">
          <img src="${esc(k.depois)}" alt="${esc(k.nome)}, ${t.after.toLowerCase()}" loading="lazy">
          <div class="before"><img src="${esc(k.antes)}" alt="${esc(k.nome)}, ${t.before.toLowerCase()}" loading="lazy"></div>
          <input type="range" min="0" max="100" value="50" aria-label="${t.drag}">
          <span class="tag a">${t.before}</span><span class="tag b">${t.after}</span>
        </div>
      </div>
    </section>` : '';
  const gallery = (k.galeria || []).filter(has);
  const blocks = [[t.challenge, has(k.desafio) ? `<p>${esc(k.desafio)}</p>` : ''], [t.done, md(k.corpo)], [t.result, has(k.resultado) ? `<p>${esc(k.resultado)}</p>` : '']].filter(([, x]) => x);
  const body = `
  <article class="cs">
    <section class="cs-hero">
      <div class="wrap">
        <a class="back" href="${base}/#cases"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" stroke="currentColor" stroke-width="1.5"/></svg>${t.allCases}</a>
        <p class="label">${t.caseN} ${String(i + 1).padStart(2, '0')} / ${String(cases.length).padStart(2, '0')}</p>
        <h1 class="split">${split(k.nome)}</h1>
        <div class="cs-intro">
          ${has(k.resumo) ? `<p class="lead">${esc(k.resumo)}</p>` : '<span></span>'}
          <div class="cs-side">
            ${meta.length ? `<dl>${meta.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
            <div class="cs-links">${behanceBtn(t, k)}${has(site.cases.behance) ? `<a class="more-link" href="${esc(site.cases.behance)}" target="_blank" rel="noopener">${t.allProjects}</a>` : ''}</div>
          </div>
        </div>
      </div>
      ${cover ? `<div class="wrap">${cover}</div>` : ''}
    </section>
    ${blocks.length ? `<section class="cs-text"><div class="wrap">${blocks.map(([h, x]) => `
      <div class="cs-block"><h2>${h}</h2><div class="rich">${x}</div></div>`).join('')}
    </div></section>` : ''}
    ${compare}
    ${gallery.length ? `<section class="cs-gallery"><div class="wrap"><div class="gal">${gallery.map((g, j) => `<figure><img src="${esc(opt(g, 1080))}"${srcset(g)} alt="${esc(k.nome)}, ${t.image} ${j + 1}" loading="lazy" decoding="async"></figure>`).join('')}</div></div></section>` : ''}
    ${cases.length > 1 ? `<nav class="cs-next" aria-label="${t.next}"><a href="${base}/cases/${next.slug}" class="wrap"><span class="label">${t.next}</span><span class="name">${esc(next.nome)}${arrow}</span></a></nav>` : ''}
    <section class="cs-cta"><div class="wrap"><h2>${t.cta}</h2><a class="btn dark" href="${base}/#contato">${t.talk}${arrow}</a></div></section>
  </article>`;
  return layout(lang, { title: `${k.nome} — ${t.caseTitle}`, desc: k.resumo || site.seo.descricao, image: k.capa, path: `/cases/${k.slug}`, body });
}

// ---------- briefing e 404 ----------
const briefing = lang => layout(lang, { title: 'Briefing — ennestudio', desc: T[lang].briefDesc, path: '/briefing', body: read(lang === 'pt' ? 'templates/briefing-main.html' : `templates/briefing-main.${lang}.html`), noindex: true, headerLabel: T[lang].briefLabel });
const notFound = lang => { const t = T[lang]; return layout(lang, { title: `${t.nfTitle} — ennestudio`, desc: SITE[lang].seo.descricao, path: '/404', noindex: true, body: `
  <section class="hero nf">
    <div class="wrap">
      <p class="label kicker">${t.nfLabel}</p>
      <h1 class="split">${split(t.nfH)}</h1>
      <p class="lead">${t.nfP}</p>
      <div class="ctas"><a class="btn solid" href="${homeUrl(lang)}">${t.nfHome}${arrow}</a><a class="btn" href="${t.base}/#cases">${t.seeCases}</a></div>
    </div>
  </section>` }); };

// ---------- privacidade ----------
const privacidade = lang => { const t = T[lang]; return layout(lang, { title: `${t.privacy} — ennestudio`, desc: t.privDesc, path: '/privacidade', body: read(lang === 'pt' ? 'templates/privacidade.html' : `templates/privacidade.${lang}.html`).replace('__H1__', () => split(t.privH)).replaceAll('__EMAIL__', esc(SITE[lang].contato?.email || '')) }); };

// ---------- saída ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); };
const urls = [];
for (const lang of LANGS) {
  const dir = T[lang].base.replace(/^\//, '');
  const at = f => (dir ? `${dir}/${f}` : f);
  write(at('index.html'), home(lang));
  write(at('briefing.html'), briefing(lang));
  write(at('404.html'), notFound(lang));
  write(at('privacidade.html'), privacidade(lang));
  CASES[lang].forEach((k, i) => write(at(`cases/${k.slug}.html`), casePage(lang, k, i)));
  urls.push(homeUrl(lang), `${T[lang].base}/privacidade`, ...CASES[lang].map(k => `${T[lang].base}/cases/${k.slug}`));
}
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /briefing\nDisallow: /en/briefing\nSitemap: ${SITE_URL}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Site gerado em dist/ em ${LANGS.length} idiomas: início, briefing, privacidade, 404 e ${casesPT.length} cases.`);
