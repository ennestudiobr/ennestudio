// Gera o site em dist/ a partir do conteúdo em content/ (editado pelo Pages CMS).
// Uso: node scripts/build.mjs   (a Vercel roda isso a cada publicação)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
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

// ---------- conteúdo ----------
const site = json('content/site.json');
const cases = fs.readdirSync(path.join(ROOT, 'content/cases'))
  .filter(f => f.endsWith('.json'))
  .map(f => ({ slug: slugOf(f), ...json(`content/cases/${f}`) }))
  .filter(c => c.publicado !== false && has(c.nome))
  .sort((a, b) => (Number(a.ordem) || 999) - (Number(b.ordem) || 999) || a.nome.localeCompare(b.nome));

// Versão dos arquivos (o navegador baixa de novo quando algo muda).
const v = crypto.createHash('md5').update(['assets/style.css', 'assets/site.js', 'assets/form.js'].map(read).join('')).digest('hex').slice(0, 8);
const year = new Date().getFullYear();

// ---------- moldura comum ----------
function layout({ title, desc, image, url, body, home = false, noindex = false, headerLabel = '' }) {
  const p = home ? '' : '/';
  const c = site.contato || {};
  const ig = has(c.instagram) ? `<a href="https://instagram.com/${esc(String(c.instagram).replace(/^@/, ''))}" target="_blank" rel="noopener">Instagram</a>` : '';
  const nav = [['cases', 'Cases'], ['metodo', 'Método'], ['servicos', 'Serviços'], ['sobre', 'Sobre']];
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="theme-color" content="#070707">
<link rel="canonical" href="${SITE_URL}${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="ennestudio">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE_URL}${url}">
<meta property="og:image" content="${SITE_URL}${esc(image || site.seo.imagem)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600&family=Luxurious+Script&family=42dot+Sans:wght@300;400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v=${v}">
</head>
<body${home ? ' class="home"' : ''}>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>

<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="${home ? '#' : '/'}" aria-label="ennestudio, ${home ? 'voltar ao início' : 'ir para o início'}"><img src="/assets/simbolo-claro.svg" alt="" width="40" height="22"></a>
    ${headerLabel ? `<span class="label top-label">${headerLabel}</span>` : `<nav aria-label="Principal">${nav.map(([id, t]) => `<a href="${p}#${id}">${t}</a>`).join('')}</nav>
    <a class="btn" href="${p}#contato">Vamos conversar</a>
    <button class="btn menu-btn" type="button" aria-expanded="false" aria-controls="mnav">Menu</button>`}
  </div>
</header>
${headerLabel ? '' : `<div class="mnav" id="mnav">
  <nav aria-label="Menu">${nav.map(([id, t], i) => `<a href="${p}#${id}"><small>0${i + 1}</small>${t}</a>`).join('')}</nav>
  <a class="btn solid" href="${p}#contato">Vamos conversar ${arrow}</a>
  <p class="mfoot"><span>Brand &amp; Web Design</span><span>enne © ${year}</span></p>
</div>`}

<main id="conteudo">
${body}
</main>

<footer>
  <div class="wrap">
    <a class="brand" href="${home ? '#' : '/'}" aria-label="ennestudio, ${home ? 'voltar ao início' : 'ir para o início'}"><img src="/assets/logo-claro.svg" alt="ennestudio Creative Lab" width="120" height="29"></a>
    <nav aria-label="Rodapé">${nav.map(([id, t]) => `<a href="${p}#${id}">${t}</a>`).join('')}<a href="${p}#contato">Contato</a>${ig}</nav>
    <div class="legal">
      <span>© <span data-year>${year}</span> ennestudio. Todos os direitos reservados.</span>
      <span class="clock" aria-label="Horário de Brasília"><i aria-hidden="true"></i><span>Brasil, <time data-clock>--:--</time> (BRT)</span></span>
      <a class="top-link" href="#">Voltar ao topo <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a>
    </div>
  </div>
  <div class="giant" aria-hidden="true">ennestudio</div>
</footer>

<script>window.ENNE=${JSON.stringify({ email: c.email || '', whatsapp: String(c.whatsapp || '').replace(/\D/g, '') }).replace(/</g, '\\u003c')}</script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/site.js?v=${v}" defer></script>
<script src="/assets/form.js?v=${v}" defer></script>
</body>
</html>
`;
}

// ---------- página inicial ----------
// bandeiras em círculo (ao lado do rótulo do topo)
const FLAGS = {
  br: ['no Brasil', '<rect width="24" height="24" fill="#229e45"/><path d="M12 4.2 21.6 12 12 19.8 2.4 12z" fill="#f8e509"/><circle cx="12" cy="12" r="4.3" fill="#2b49a3"/><path d="M7.9 11.1c2.8-.5 5.6.1 8 1.7" stroke="#fff" stroke-width=".9" fill="none"/>'],
  de: ['na Alemanha', '<rect width="24" height="8" fill="#000"/><rect y="8" width="24" height="8" fill="#dd0000"/><rect y="16" width="24" height="8" fill="#ffce00"/>'],
  pt: ['em Portugal', '<rect width="24" height="24" fill="#ff0000"/><rect width="9.6" height="24" fill="#006600"/><circle cx="9.6" cy="12" r="3.6" fill="#ffcc00"/><circle cx="9.6" cy="12" r="2.1" fill="#ff0000"/>'],
};
function flags(list) {
  const items = (list || []).filter(c => FLAGS[c]);
  if (!items.length) return '';
  const names = items.map(c => FLAGS[c][0]);
  const label = `Projetos ${names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names.at(-1) : names[0]}`;
  return `<span class="flags" role="img" aria-label="${label}" title="${label}">${items.map(c => `<svg viewBox="0 0 24 24" aria-hidden="true">${FLAGS[c][1]}</svg>`).join('')}</span>`;
}

function home() {
  const h = site.hero, pr = site.prova, m = site.metodo, s = site.servicos, so = site.sobre, c = site.contato;
  const caseRows = cases.map((k, i) => `
        <li class="case"><a class="row" href="/cases/${k.slug}"${has(k.capa) ? ` data-img="${esc(k.capa)}"` : ''}>
          <span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(k.nome)}</h3><span class="seg">${esc(k.segmento)}</span><span class="job">${esc(k.entrega)}</span><i class="go" aria-hidden="true">${arrow}</i>
        </a></li>`).join('');
  const steps = (m.etapas || []).map((e, i) => `
        <li class="card" style="--i:${i}">
          <div class="card-top"><span class="L" aria-hidden="true">${esc(e.letra)}</span><span class="idx">0${i + 1} / 0${m.etapas.length}</span></div>
          <div class="card-body"><span class="capsule">${esc(e.nome)}</span><p>${esc(e.texto)}</p></div>
        </li>`).join('');
  const groups = (s.grupos || []).map(g => `
        <div class="layer${g.destaque ? ' main' : ''}">
          <span class="label">${esc(g.rotulo)}</span>
          <h3>${esc(g.titulo)}</h3>
          <ul>${(g.itens || []).map(x => `<li><strong>${esc(x.nome)}</strong><span>${esc(x.texto)}</span>${has(x.preco) ? `<em>${esc(x.preco)}</em>` : ''}</li>`).join('')}</ul>
        </div>`).join('');
  const body = `
  <section class="hero">
    <div class="wrap">
      <p class="label kicker">${flags(h.paises)}<span>${esc(h.rotulo)}</span>${has(h.rotulo_extra) ? `<span class="extra"><span class="sep" aria-hidden="true"> · </span>${esc(h.rotulo_extra)}</span>` : ''}</p>
      <h1 class="split">${split(h.titulo)}</h1>
      <p class="lead">${esc(h.texto)}</p>
      <div class="ctas">
        <a class="btn solid" href="#contato">${esc(h.botao)}${arrow}</a>
        <a class="btn" href="#cases">${esc(h.botao_secundario)}</a>
      </div>
    </div>
    <a class="cue" href="#cases" aria-label="Rolar para os cases"><span class="label">Role</span><i></i></a>
  </section>

  <div class="proof">
    <div class="wrap">
      <div class="num">${esc(pr.numero)}</div>
      <p><strong>${esc(pr.destaque)}</strong>${esc(pr.texto)}</p>
    </div>
  </div>

  <section id="cases">
    <div class="wrap">
      <div class="head">
        <h2 class="split">${split(site.cases.titulo)}</h2>
        <p>${esc(site.cases.texto)}</p>
      </div>
      <ul class="index" id="caseList">${caseRows}
      </ul>
      ${has(site.cases.behance) ? `<div class="all"><a class="btn" href="${esc(site.cases.behance)}" target="_blank" rel="noopener">Ver todos os projetos${ext}</a></div>` : ''}
    </div>
    <div class="peek" aria-hidden="true"><img alt=""></div>
  </section>

  <section class="metodo" id="metodo">
    <div class="wrap mgrid">
      <div class="head mhead">
        <h2><span class="sig fade"><i><span class="s0">Método</span><span class="s1" aria-hidden="true">Método</span><span class="s2" aria-hidden="true">Método</span></i><b>enne</b></span></h2>
        <p>${esc(m.texto)}</p>
        <ol class="progress" aria-hidden="true">${(m.etapas || []).map((e, i) => `<li data-step="${i}"><span>0${i + 1}</span>${esc(e.nome)}</li>`).join('')}</ol>
      </div>
      <ol class="stack" aria-label="Etapas do Método enne">${steps}
      </ol>
    </div>
  </section>

  <section id="servicos">
    <div class="wrap">
      <div class="head">
        <h2 class="split">${split(s.titulo)}</h2>
        <p>${esc(s.texto)}</p>
      </div>
      <div class="layers">${groups}
      </div>
    </div>
  </section>

  <section class="sobre" id="sobre">
    <div class="grid">
      <div class="img" role="img" aria-label="${esc(so.imagem_descricao)}" style="background-image:url('${esc(so.imagem)}')"></div>
      <div class="txt">
        <p class="label">${esc(so.rotulo)}</p>
        <h2 class="split">${split(so.titulo)}</h2>
        ${(so.manifesto || []).map((t, i) => `<p${i === 0 ? ' class="first"' : ''}>${esc(t)}</p>`).join('\n        ')}
        <div class="sign"><span class="avatar">${has(so.foto) ? `<img src="${esc(so.foto)}" alt="${esc(so.assinatura)}" width="64" height="64" loading="lazy">` : '<i aria-hidden="true"></i>'}</span><div><b>${esc(so.assinatura)}</b><span>${esc(so.cargo)}</span></div></div>
      </div>
    </div>
  </section>

  <section class="contato" id="contato">
    <div class="wrap">
      <div class="head">
        <div>
          ${has(c.disponibilidade) ? `<p class="status"><i aria-hidden="true"></i>${esc(c.disponibilidade)}</p>` : ''}
          <h2 class="split">${split(c.titulo)}</h2>
        </div>
        <div>
          <p>${esc(c.texto)}</p>
          ${has(c.email) ? `<p class="mail">Prefere e-mail? <a href="mailto:${esc(c.email)}">${esc(c.email)}</a> <button class="copy" type="button" data-copy="${esc(c.email)}">Copiar</button></p>` : ''}
        </div>
      </div>
${read('templates/contato-form.html').replace('A identidade visual começa em R$ 1.800.', esc(firstPrice()))}
    </div>
  </section>`;
  return layout({ title: site.seo.titulo, desc: site.seo.descricao, url: '/', body, home: true });
}
function firstPrice() {
  for (const g of site.servicos.grupos || []) for (const x of g.itens || []) if (has(x.preco)) return `${x.nome}: ${x.preco.charAt(0).toLowerCase()}${x.preco.slice(1)}.`;
  return '';
}

// ---------- página de case ----------
const ext = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" stroke="currentColor" stroke-width="1.5"/></svg>';
function behanceBtn(k) {
  return has(k.behance)
    ? `<a class="btn solid" href="${esc(k.behance)}" target="_blank" rel="noopener">Ver projeto completo${ext}</a>`
    : `<span class="soon"><i aria-hidden="true"></i>Portfólio completo em preparação</span>`;
}
function casePage(k, i) {
  const next = cases[(i + 1) % cases.length];
  const meta = [['Segmento', k.segmento], ['Entrega', k.entrega], ['Ano', k.ano]].filter(([, x]) => has(x));
  const cover = has(k.capa)
    ? `<figure class="cover"><img src="${esc(k.capa)}" alt="${esc(k.nome)}" fetchpriority="high" decoding="async"></figure>`
    : `<figure class="cover empty"><img src="/assets/simbolo-claro.svg" alt="" width="80" height="44"><figcaption class="label">Imagens em breve</figcaption></figure>`;
  const compare = has(k.antes) && has(k.depois) ? `
    <section class="cs-compare">
      <div class="wrap">
        <p class="label">Antes e depois</p>
        <div class="compare" style="--pos:50%">
          <img src="${esc(k.depois)}" alt="${esc(k.nome)}, depois" loading="lazy">
          <div class="before"><img src="${esc(k.antes)}" alt="${esc(k.nome)}, antes" loading="lazy"></div>
          <input type="range" min="0" max="100" value="50" aria-label="Arraste para comparar antes e depois">
          <span class="tag a">Antes</span><span class="tag b">Depois</span>
        </div>
      </div>
    </section>` : '';
  const gallery = (k.galeria || []).filter(has);
  const blocks = [['O desafio', has(k.desafio) ? `<p>${esc(k.desafio)}</p>` : ''], ['O que foi feito', md(k.corpo)], ['Resultado', has(k.resultado) ? `<p>${esc(k.resultado)}</p>` : '']].filter(([, x]) => x);
  const body = `
  <article class="cs">
    <section class="cs-hero">
      <div class="wrap">
        <a class="back" href="/#cases"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" stroke="currentColor" stroke-width="1.5"/></svg>Todos os cases</a>
        <p class="label">Case ${String(i + 1).padStart(2, '0')} / ${String(cases.length).padStart(2, '0')}</p>
        <h1 class="split">${split(k.nome)}</h1>
        <div class="cs-intro">
          ${has(k.resumo) ? `<p class="lead">${esc(k.resumo)}</p>` : '<span></span>'}
          <div class="cs-side">
            ${meta.length ? `<dl>${meta.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
            <div class="cs-links">${behanceBtn(k)}${has(site.cases.behance) ? `<a class="more-link" href="${esc(site.cases.behance)}" target="_blank" rel="noopener">Ver todos os projetos</a>` : ''}</div>
          </div>
        </div>
      </div>
      <div class="wrap">${cover}</div>
    </section>
    ${blocks.length ? `<section class="cs-text"><div class="wrap">${blocks.map(([t, x]) => `
      <div class="cs-block"><h2>${t}</h2><div class="rich">${x}</div></div>`).join('')}
    </div></section>` : ''}
    ${compare}
    ${gallery.length ? `<section class="cs-gallery"><div class="wrap"><div class="gal">${gallery.map((g, j) => `<figure><img src="${esc(g)}" alt="${esc(k.nome)}, imagem ${j + 1}" loading="lazy" decoding="async"></figure>`).join('')}</div></div></section>` : ''}
    ${cases.length > 1 ? `<nav class="cs-next" aria-label="Próximo case"><a href="/cases/${next.slug}" class="wrap"><span class="label">Próximo case</span><span class="name">${esc(next.nome)}${arrow}</span></a></nav>` : ''}
    <section class="cs-cta"><div class="wrap"><h2>Tem um negócio assim?</h2><a class="btn solid" href="/#contato">Vamos conversar${arrow}</a></div></section>
  </article>`;
  return layout({ title: `${k.nome} — Case ennestudio`, desc: k.resumo || site.seo.descricao, image: k.capa, url: `/cases/${k.slug}`, body });
}

// ---------- briefing e 404 ----------
const briefing = () => layout({ title: 'Briefing — ennestudio', desc: 'Briefing de projeto da ennestudio.', url: '/briefing', body: read('templates/briefing-main.html'), noindex: true, headerLabel: 'Método enne · Entender' });
const notFound = () => layout({ title: 'Página não encontrada — ennestudio', desc: site.seo.descricao, url: '/404', noindex: true, body: `
  <section class="hero nf">
    <div class="wrap">
      <p class="label kicker">Erro 404</p>
      <h1 class="split">${split('Essa página ainda não nasceu.')}</h1>
      <p class="lead">O endereço pode ter mudado ou nunca existiu. O resto do site está onde sempre esteve.</p>
      <div class="ctas"><a class="btn solid" href="/">Voltar ao início${arrow}</a><a class="btn" href="/#cases">Ver cases</a></div>
    </div>
  </section>` });

// ---------- saída ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'cases'), { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
const write = (f, s) => fs.writeFileSync(path.join(OUT, f), s);
write('index.html', home());
write('briefing.html', briefing());
write('404.html', notFound());
cases.forEach((k, i) => write(`cases/${k.slug}.html`, casePage(k, i)));
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /briefing\nSitemap: ${SITE_URL}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...cases.map(k => `/cases/${k.slug}`)].map(u => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Site gerado em dist/: início, briefing, 404 e ${cases.length} cases.`);
