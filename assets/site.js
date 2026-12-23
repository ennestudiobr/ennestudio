var EN = document.documentElement.lang === 'en';
// ennestudio — comportamento do site. O conteúdo vem pronto do gerador (scripts/build.mjs).
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const navH = () => parseInt(getComputedStyle(root).getPropertyValue('--nav')) || 68;

  // ---------- navegação: fica sólida ao rolar e se recolhe ao descer ----------
  const top = document.getElementById('top');
  let lastY = scrollY;
  const onScroll = () => {
    if (!top) return;
    const y = scrollY;
    top.classList.toggle('solid', y > 24);
    if (!root.classList.contains('menu-open')) top.classList.toggle('hide', y > 480 && y > lastY + 2);
    if (y < lastY - 2 || y < 480) top.classList.remove('hide');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- menu do celular ----------
  const mb = document.querySelector('.menu-btn'), mn = document.getElementById('mnav');
  if (mb && mn) {
    const set = open => {
      mn.classList.toggle('open', open); root.classList.toggle('menu-open', open);
      if (window.enneLenis) open ? enneLenis.stop() : enneLenis.start();
      mb.setAttribute('aria-expanded', open); mb.textContent = open ? (EN ? 'Close' : 'Fechar') : 'Menu';
    };
    mb.addEventListener('click', () => set(!mn.classList.contains('open')));
    mn.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && mn.classList.contains('open')) { set(false); mb.focus(); } });
  }

  // ---------- botões de vidro: a luz acompanha o cursor ----------
  document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // ---------- rodapé: ano e horário de Brasília ----------
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 15000);
  }

  // ---------- tipografia: palavras curtas não ficam soltas no fim da linha ----------
  const NB = '\u00a0';
  document.querySelectorAll('main p, main h2, main h3, main li, main dd, main small, main legend, .rich *').forEach(el => {
    if (el.closest('.split, .opts, .sig, .progress')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => { n.nodeValue = n.nodeValue.replace(/(?<=^|[\s(\u00a0])([A-Za-zÀ-ÿ]{1,2}|R\$)\s+/g, '$1' + NB); });
    if (!CSS.supports('text-wrap', 'pretty')) {
      const last = nodes.reverse().find(n => /\S\s+\S+\s*$/.test(n.nodeValue));
      if (last) last.nodeValue = last.nodeValue.replace(/\s+(\S+\s*)$/, NB + '$1');
    }
  });

  // ---------- "e-mail" nunca quebra no hífen ----------
  {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => /e-mail/i.test(n.nodeValue) && !n.parentElement.closest('script,style,textarea,option,.nw') ? 1 : 2 });
    const hits = []; while (tw.nextNode()) hits.push(tw.currentNode);
    hits.forEach(n => {
      const f = document.createDocumentFragment();
      n.nodeValue.split(/(e-mail)/i).forEach((s, k) => { if (!s) return; if (k % 2) { const sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = s; f.appendChild(sp); } else f.appendChild(document.createTextNode(s)); });
      n.replaceWith(f);
    });
  }

  // ---------- rolagem suave ----------
  let lenis = null;
  if (!calm && window.Lenis) {
    lenis = window.enneLenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const goTo = (id, push) => {
    const el = id === '#' ? null : document.querySelector(id);
    if (id !== '#' && !el) return false;
    if (lenis) lenis.scrollTo(el || 0, { offset: el ? -navH() : 0, duration: 1.3 });
    else el ? el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }) : scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    // a âncora não fica no endereço: ao recarregar, o navegador volta para onde a pessoa parou
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    return true;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute('href');
    let id = null;
    // o ícone/logo sempre leva ao início: na própria home, sobe até o topo e limpa o endereço
    if (a.classList.contains('brand') && a.pathname === location.pathname) {
      e.preventDefault();
      if (root.classList.contains('menu-open')) document.querySelector('.menu-btn')?.click();
      goTo('#', true);
      history.replaceState(null, '', location.pathname);
      return;
    }
    if (href.startsWith('#')) id = href;
    else if (href.startsWith('/#') && location.pathname === '/') id = href.slice(1);
    if (!id) return;
    if (goTo(id, true)) e.preventDefault();
  });
  // Ao chegar de outra página com âncora (ex.: /#contato), desconta a altura da navegação.
  if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  if (location.hash.length > 1) addEventListener('load', () => setTimeout(() => goTo(location.hash, false), 60));
  addEventListener('hashchange', () => { if (location.hash.length > 1) { const h = location.hash; setTimeout(() => goTo(h, false), 30); } });

  // ---------- títulos revelados palavra por palavra ----------
  const splits = [...document.querySelectorAll('.split')];
  // ---------- entrada gradual dos blocos ----------
  const groups = ['.hero .kicker', '.hero .lead', '.hero .ctas', '.proof .wrap > *', '.head p', '.head .mail', '.index > .case', '.layers > .layer', '.sobre .txt > :not(h2)', '.form', '.block', '.cs-intro > *', '.cover', '.cs-block', '.gal figure', '.compare', 'footer .wrap > *'];
  const items = [];
  groups.forEach(sel => document.querySelectorAll(sel).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms'); items.push(el); }));
  document.querySelectorAll('.hero .rv').forEach((el, i) => el.style.setProperty('--d', 350 + i * 120 + 'ms'));
  const all = [...items, ...splits];
  const reveal = () => {
    if (calm || !('IntersectionObserver' in window)) return all.forEach(el => el.classList.add('in'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    all.forEach(el => io.observe(el));
  };

  // ---------- pré-carregamento: logo com brilho, uma vez por visita ----------
  if (root.classList.contains('pl')) {
    if (window.enneLenis) enneLenis.stop();
    const t0 = performance.now();
    const loaded = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    const max = new Promise(r => setTimeout(r, 5000));
    Promise.race([Promise.all([loaded, fonts]), max]).then(() => {
      setTimeout(() => {
        root.classList.add('pl-out');
        if (window.enneLenis) enneLenis.start();
        setTimeout(reveal, 220);
        setTimeout(() => root.classList.remove('pl', 'pl-out'), 900);
      }, Math.max(0, 3150 - (performance.now() - t0)));
    });
  } else reveal();

  // ---------- cases: imagem que acompanha o cursor (só com mouse e quando há capa) ----------
  const peek = document.querySelector('.peek'), list = document.getElementById('caseList');
  if (peek && list && fine && !calm) {
    const img = peek.querySelector('img');
    let tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
    const loop = () => { x += (tx - x) * 0.14; y += (ty - y) * 0.14; peek.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`; raf = on || Math.abs(tx - x) > 0.5 ? requestAnimationFrame(loop) : 0; };
    list.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
    list.addEventListener('pointerover', e => {
      const row = e.target.closest('.row'); if (!row) return;
      const src = row.dataset.img;
      if (src) { if (img.getAttribute('src') !== src) img.src = src; if (!on) { x = tx = e.clientX; y = ty = e.clientY; } on = true; peek.classList.add('on'); }
      else { on = false; peek.classList.remove('on'); }
    });
    list.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
  }

  // ---------- Método: destaca no índice a etapa que está em cima da pilha ----------
  const cards = [...document.querySelectorAll('.stack .card')], marks = [...document.querySelectorAll('.progress li')];
  if (cards.length && marks.length) {
    const upd = () => {
      const line = innerHeight * 0.55; let cur = 0;
      cards.forEach((c, i) => { if (c.getBoundingClientRect().top <= line) cur = i; });
      marks.forEach((m, i) => m.classList.toggle('on', i === cur));
      cards.forEach((c, i) => c.classList.toggle('under', i < cur));
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  // ---------- copiar e-mail ----------
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = EN ? 'Copied' : 'Copiado'; }
    catch (_) { b.textContent = EN ? 'Select and copy' : 'Selecione e copie'; }
    setTimeout(() => { b.textContent = EN ? 'Copy' : 'Copiar'; }, 2200);
  }));

  // ---------- comparador antes/depois ----------
  document.querySelectorAll('.compare').forEach(c => {
    const r = c.querySelector('input[type=range]');
    const set = () => c.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', set); set();
  });
}

// DNA em 3D na seção Sobre: carrega só quando a seção se aproxima; sem WebGL, a imagem continua.
{
  const box = document.querySelector('.dna[data-dna]');
  const gl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; } })();
  if (box && !(gl && 'IntersectionObserver' in window)) box.classList.add('no3d');
  if (box && gl && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import(box.dataset.dna).then(m => m.mount(box)).catch(() => box.classList.add('no3d'));
    }, { rootMargin: '600px 0px' });
    io.observe(box);
  }
}

// Bandeiras do topo: a apontada (ou tocada) se destaca e mostra o país; ao abrir, acendem uma vez em sequência.
{
  const box = document.querySelector('.hero .flags'), its = box ? [...box.children] : [];
  const usa = k => { its.forEach((e, i) => { e.classList.toggle('on', i === k); e.classList.toggle('antes', k >= 0 && i < k); e.classList.toggle('depois', k >= 0 && i > k); }); if (box) box.classList.toggle('tem', k >= 0); };
  let mexeu = false, tm = 0;
  its.forEach((e, i) => {
    e.addEventListener('pointerenter', () => { mexeu = true; clearTimeout(tm); usa(i); });
    e.addEventListener('pointerleave', v => { clearTimeout(tm); tm = setTimeout(() => usa(-1), v.pointerType === 'mouse' ? 60 : 1600); });
  });
  const onda = i => { if (mexeu) return; usa(i < its.length ? i : -1); if (i < its.length) setTimeout(onda, 650, i + 1); };
  const espera = () => { if (document.documentElement.classList.contains('pl')) return setTimeout(espera, 200); setTimeout(onda, 1800, 0); };
  if (its.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) espera();
}
