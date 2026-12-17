{
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Cases: edite aqui. Para mostrar imagens, coloque os arquivos em /assets/cases/
  // e liste em `imgs` (até 3, a primeira é a maior).
  const cases = [
    { nome: 'ELEWAR', seg: 'Educação para barbeiros', job: 'Identidade',
      ctx: 'Marca de educação voltada ao desenvolvimento de barbeiros e à gestão de barbearias.',
      feito: 'Construção da identidade', imgs: [] },
    { nome: "Araujo's Studio", seg: 'Barbearia', job: 'Identidade visual',
      ctx: 'Estúdio e barbearia. O conceito parte de três ideias que o cliente sente na cadeira: tempo, experiência e confiança.',
      feito: 'Desenvolvimento visual', imgs: [] },
    { nome: 'JDF Estética Automotiva', seg: 'Estética automotiva', job: 'Reposicionamento',
      ctx: 'Um lava-jato que já entregava trabalho de estética automotiva e precisava ser reconhecido assim.',
      feito: 'Reposicionamento visual', imgs: [] },
    { nome: 'SAMÉ', seg: 'Moda feminina', job: 'Direção visual',
      ctx: 'Marca de moda feminina em busca de uma linguagem visual própria.',
      feito: 'Direção visual e exploração de linguagem', imgs: [] },
    { nome: 'Flector Engenharia', seg: 'Engenharia e reformas', job: 'Identidade e comunicação',
      ctx: 'Empresa de engenharia, construção, reformas e consultoria técnica.',
      feito: 'Identidade e comunicação', imgs: [] }
  ];
  const shot = (c, i) => `<div class="shot">${c.imgs[i] ? `<img src="${esc(c.imgs[i])}" alt="${esc(c.nome)}, imagem ${i + 1}" loading="lazy">` : 'Imagem em breve'}</div>`;
  const list = document.getElementById('caseList');
  if (list) {
    list.innerHTML = cases.map((c, i) => `
    <li class="case">
      <button class="row" type="button" aria-expanded="false" aria-controls="case-${i}">
        <h3>${esc(c.nome)}</h3><span>${esc(c.seg)}</span><span class="job">${esc(c.job)}</span><i class="plus" aria-hidden="true"></i>
      </button>
      <div class="more" id="case-${i}"><div><div class="inner">
        <div class="media">${shot(c, 0)}${shot(c, 1)}${shot(c, 2)}</div>
        <div class="txt">
          <span class="label">Contexto</span>
          <p>${esc(c.ctx)}</p>
          <dl><dt>Segmento</dt><dd>${esc(c.seg)}</dd><dt>Entrega</dt><dd>${esc(c.feito)}</dd></dl>
        </div>
      </div></div></div>
    </li>`).join('');
    // No toque não existe hover: o clique abre e fecha.
    const touch = matchMedia('(hover: none)').matches;
    if (touch) list.classList.add('touch');
    list.addEventListener('click', e => {
      const btn = e.target.closest('.row'); if (!btn) return;
      const li = btn.parentElement, open = !li.classList.contains('open');
      list.querySelectorAll('.case.open').forEach(x => { x.classList.remove('open'); x.querySelector('.row').setAttribute('aria-expanded', 'false'); });
      li.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
    });
  }

  const steps = [
    ['E', 'Entender', 'Uma conversa longa sobre o negócio, a história, o público e o mercado. É aqui que começa o briefing.'],
    ['N', 'Nortear', 'Com o que aprendi, defino o norte: posicionamento, conceito e o lugar da marca no mercado.'],
    ['N', 'Narrar', 'A marca ganha voz: linguagem verbal, tom e a narrativa que sustenta a comunicação.'],
    ['E', 'Expressar', 'Só então vem a forma: logotipo, sistema visual, aplicações e manual de uso.']
  ];
  const st = document.getElementById('steps');
  if (st) {
    st.innerHTML = steps.map(([l, n, t], i) => `
    <button type="button" class="step" aria-expanded="false" aria-controls="step-${i}">
      <span class="L" aria-hidden="true">${l}</span>
      <span class="plus" aria-hidden="true"></span>
      <span class="foot"><span class="capsule">${n}</span><span class="more" id="step-${i}"><span><span class="txt">${t}</span></span></span></span>
    </button>`).join('');
    const sync = (el, on) => { el.classList.toggle('open', on); el.setAttribute('aria-expanded', on); };
    st.querySelectorAll('.step').forEach(el => {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sync(el, true); });
      el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') sync(el, false); });
      el.addEventListener('click', e => { if (e.pointerType === 'mouse') return; sync(el, !el.classList.contains('open')); });
    });
  }

  const layers = [
    { k: 'Identidade', h: 'O ponto de partida', main: true, items: [
      ['Identidade essencial', 'Logotipo, paleta, tipografia e aplicações essenciais.', 'A partir de R$ 1.800'],
      ['Branding completo', 'O Método enne completo: estratégia, identidade, manual de marca e aplicações.', '']] },
    { k: 'Digital', h: 'Site', items: [
      ['Site institucional', 'A identidade aplicada num site pensado para apresentar o negócio e gerar contato.', ''],
      ['Páginas e landing pages', 'Para lançamentos, serviços específicos e campanhas.', '']] },
    { k: 'Para clientes de identidade', h: 'Continuidade', items: [
      ['Social media mensal', 'Posts, carrosséis e direção de arte do perfil.', ''],
      ['Papelaria e embalagens', 'A identidade aplicada em materiais físicos.', ''],
      ['Consultoria', 'Acompanhamento da aplicação e da evolução da marca.', '']] }
  ];
  const ly = document.getElementById('layers');
  if (ly) ly.innerHTML = layers.map(x => `
    <div class="layer${x.main ? ' main' : ''}">
      <span class="label">${x.k}</span>
      <h3>${x.h}</h3>
      <ul>${x.items.map(([a, b, c]) => `<li><strong>${a}</strong><span>${b}</span>${c ? `<em>${c}</em>` : ''}</li>`).join('')}</ul>
    </div>`).join('');

  const top = document.getElementById('top');
  const onScroll = () => top && top.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const mb = document.querySelector('.menu-btn'), mn = document.getElementById('mnav');
  if (mb && mn) {
    const set = open => { mn.classList.toggle('open', open); document.documentElement.classList.toggle('menu-open', open); if (window.enneLenis) open ? enneLenis.stop() : enneLenis.start(); mb.setAttribute('aria-expanded', open); mb.firstChild.textContent = open ? 'Fechar' : 'Menu'; };
    mb.addEventListener('click', () => set(!mn.classList.contains('open')));
    mn.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && mn.classList.contains('open')) { set(false); mb.focus(); } });
  }

  // Luz do botão de vidro acompanha o cursor.
  document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Rolagem suave (Lenis) com âncoras respeitando a altura da navegação.
  let lenis = null;
  if (!calm && window.Lenis) {
    lenis = window.enneLenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href');
    const el = id === '#' ? document.body : document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const nav = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 68;
    if (lenis) lenis.scrollTo(id === '#' ? 0 : el, { offset: id === '#' ? 0 : -nav, duration: 1.4 });
    else (id === '#' ? scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }) : el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }));
    if (id !== '#') history.replaceState(null, '', id);
  });

  // Tipografia: palavras curtas não ficam soltas no fim da linha e o último par de palavras anda junto.
  const NB = '\u00a0';
  document.querySelectorAll('main p, main h1, main h2, main h3, main li, main dd, main small, main legend, .txt').forEach(el => {
    if (el.closest('.marquee, .opts, .sig')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => { n.nodeValue = n.nodeValue.replace(/(?<=^|[\s(\u00a0])([A-Za-zÀ-ÿ]{1,2}|R\$)\s+/g, '$1' + NB); });
    const lastNode = nodes.reverse().find(n => /\S\s+\S+\s*$/.test(n.nodeValue));
    if (lastNode && !CSS.supports('text-wrap', 'pretty')) lastNode.nodeValue = lastNode.nodeValue.replace(/\s+(\S+\s*)$/, NB + '$1');
  });

  // Faixa infinita do Método: anda sozinha e acelera com a rolagem.
  const mq = document.querySelector('.marquee .track');
  if (mq && !calm) {
    let x = 0, last = performance.now(), lastY = scrollY, boost = 0;
    const loop = now => {
      const dt = Math.min(64, now - last); last = now;
      const dy = scrollY - lastY; lastY = scrollY;
      boost += (Math.min(40, Math.abs(dy)) * 0.6 - boost) * 0.08;
      const dir = dy < -1 ? -1 : 1;
      x -= (0.045 + boost * 0.03) * dt * (dy < -1 ? dir : 1);
      const w = mq.firstElementChild.offsetWidth;
      if (w) { if (x <= -w) x += w; if (x > 0) x -= w; }
      mq.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Entrada gradual dos elementos ao rolar, em cascata dentro de cada grupo.
  // Ano e horário de Brasília no rodapé.
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 15000);
  }

  const groups = ['.hero .wrap > *', '.proof .wrap > *', '.head > *', '.index > .case', '.steps > .step', '.layers > .layer', '.sobre .txt > *', '.form', '.block', 'footer .wrap > *'];
  const items = [];
  groups.forEach(sel => document.querySelectorAll(sel).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 6) * 90 + 'ms'); items.push(el); }));
  if (calm || !('IntersectionObserver' in window)) items.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(el => io.observe(el));
  }
}
