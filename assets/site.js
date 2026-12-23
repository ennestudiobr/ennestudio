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
  // Recarregar começa no topo; o "voltar" do navegador devolve a pessoa ao ponto em que estava.
  if ('scrollRestoration' in history) {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    // no recarregar, o modo manual já foi ligado no <head>, antes de o navegador restaurar a posição
    if (!(nav && nav.type === 'reload' && location.hash.length < 2)) history.scrollRestoration = 'auto';
    else {
      // o Chrome pode já ter começado a descer com rolagem suave: segura no topo até pouco depois de carregar, ou até a pessoa agir
      root.style.scrollBehavior = 'auto';
      let hold = true, end = Infinity;
      const free = () => { hold = false; root.style.scrollBehavior = ''; };
      const zero = () => { if (!hold) return; if (scrollY > 0) lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0); if (scrollY > 0) scrollTo(0, 0); performance.now() > end ? free() : requestAnimationFrame(zero); };
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, free, { once: true, passive: true, capture: true }));
      const arm = () => { end = performance.now() + 500; };
      document.readyState === 'complete' ? arm() : addEventListener('load', arm, { once: true });
      zero(); addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; });
    }
  }
  if (location.hash.length > 1) addEventListener('load', () => setTimeout(() => goTo(location.hash, false), 60));
  addEventListener('hashchange', () => { if (location.hash.length > 1) { const h = location.hash; setTimeout(() => goTo(h, false), 30); } });

  // ---------- títulos revelados palavra por palavra ----------
  const heroH = document.querySelector('.hero h1');
  const splits = [...document.querySelectorAll('.split')].filter(e => e !== heroH);

  // ---------- frase escrita pela luz: uma frente de brasa passa por cada linha e deixa o texto branco ----------
  const writeLight = (el, wait = 0) => {
    (el._t || []).forEach(clearTimeout); el._t = [];
    const txt = el._x || (el._x = el.textContent.trim().replace(/\s+/g, ' ')), dot = el._p = el._p ?? !!el.querySelector('.dot');
    const done = () => { el.textContent = dot ? txt.slice(0, -1) : txt; if (dot) { const s = document.createElement('span'); s.className = 'dot'; s.textContent = txt.slice(-1); el.append(s); } el.removeAttribute('aria-label'); };
    if (calm) return done();
    el.replaceChildren(...txt.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
    const lines = []; let y = null;
    for (const s of el.children) { if (y === null || Math.abs(s.offsetTop - y) > 4) { lines.push([]); y = s.offsetTop; } lines[lines.length - 1].push(s.textContent); }
    let t = wait; el.setAttribute('aria-label', txt);
    el.replaceChildren(...lines.flatMap((l, i) => { const s = document.createElement('span'), d = 420 + l.join(' ').length * 34; s.className = 'lz'; s.textContent = l.join(' '); s.style.setProperty('--t', Math.round(t) + 'ms'); s.style.setProperty('--du', d + 'ms'); t += d * 0.55; return i ? [' ', document.createElement('br'), s] : [s]; }));
    el._t.push(setTimeout(done, t + 1500));
  };
  // ---------- efeitos ligados à rolagem ----------
  const onRoll = []; let rolling = 0;
  const roll = () => { rolling = 0; onRoll.forEach(f => f()); };
  addEventListener('scroll', () => { rolling = rolling || requestAnimationFrame(roll); }, { passive: true }); addEventListener('resize', roll);
  window.enneMove = { calm, writeLight, onRoll: f => { onRoll.push(f); f(); } };
  // manifesto: as palavras se acendem conforme a leitura avança
  if (!calm) {
    const ws = [];
    document.querySelectorAll('.sobre .txt > p').forEach(p => {
      if (p.children.length || p.classList.contains('label') || p.textContent.length < 31) return;
      p.replaceChildren(...p.textContent.trim().split(/ +/).flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; ws.push(s); return i ? [' ', s] : [s]; }));
    });
    if (ws.length) window.enneMove.onRoll(() => { const v = innerHeight; for (const w of ws) { const r = w.getBoundingClientRect(); if (r.top > v * 1.1 || r.bottom < -50) continue; w.style.opacity = (0.2 + 0.8 * Math.max(0, Math.min(1, (v * 0.9 - r.top - r.left * 0.1) / (v * 0.22)))).toFixed(3); } });
  }
  // ---------- entrada gradual dos blocos ----------
  const groups = ['.hero .kicker', '.hero .lead', '.hero .ctas', '.head p', '.head .mail', '.index > .case', '.sobre .txt > :not(h2)', '.form', '.block', '.cs-intro > *', '.cover', '.cs-block', '.gal figure', '.compare', 'footer .wrap > *'];
  const items = [];
  groups.forEach(sel => document.querySelectorAll(sel).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms'); items.push(el); }));
  document.querySelectorAll('.hero .rv').forEach((el, i) => el.style.setProperty('--d', 350 + i * 120 + 'ms'));
  const all = [...items, ...splits];
  const reveal = () => {
    if (heroH) { heroH.classList.add('in'); if (!calm) writeLight(heroH, 120); }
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

  // ---------- formulário: detalhes opcionais recolhidos ----------
  document.querySelectorAll('.adianta').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-expanded', document.getElementById('mais').classList.toggle('abre'))));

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
