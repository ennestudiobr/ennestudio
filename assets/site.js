{
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Cases: edite aqui. Quando houver estudo de caso publicado, adicione `link: '/cases/nome'`.
  const cases = [
    { nome: 'ELEWAR', seg: 'Educação para barbeiros', job: 'Identidade' },
    { nome: "Araujo's Studio", seg: 'Barbearia', job: 'Identidade visual' },
    { nome: 'JDF Estética Automotiva', seg: 'Estética automotiva', job: 'Reposicionamento' },
    { nome: 'SAMÉ', seg: 'Moda feminina', job: 'Direção visual' },
    { nome: 'Flector Engenharia', seg: 'Engenharia e reformas', job: 'Identidade e comunicação' }
  ];
  const list = document.getElementById('caseList');
  if (list) list.innerHTML = cases.map(c => `
    <li><h3>${c.link ? `<a href="${esc(c.link)}">${esc(c.nome)}</a>` : esc(c.nome)}</h3><span>${esc(c.seg)}</span><span>${esc(c.job)}</span></li>`).join('');

  const steps = [
    ['E', 'Entender', 'Uma conversa longa sobre o negócio, a história, o público e o mercado. É aqui que começa o briefing.', 'Diagnóstico'],
    ['N', 'Nortear', 'Com o que aprendi, defino o norte: posicionamento, conceito e o lugar da marca no mercado.', 'Posicionamento'],
    ['N', 'Narrar', 'A marca ganha voz: linguagem verbal, tom e a narrativa que sustenta a comunicação.', 'Linguagem'],
    ['E', 'Expressar', 'Só então vem a forma: logotipo, sistema visual, aplicações e manual de uso.', 'Forma']
  ];
  const st = document.getElementById('steps');
  if (st) st.innerHTML = steps.map(([l, n, t, d]) => `
    <div class="step"><div class="L" aria-hidden="true">${l}</div><h3>${n}</h3><p>${t}</p><span class="label">${d}</span></div>`).join('');

  const layers = [
    { k: 'Identidade', h: 'O ponto de partida', items: [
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
    <div class="layer">
      <span class="label">${x.k}</span>
      <h3>${x.h}</h3>
      <ul>${x.items.map(([a, b, c]) => `<li><strong>${a}</strong><span>${b}</span>${c ? `<em>${c}</em>` : ''}</li>`).join('')}</ul>
    </div>`).join('');

  const top = document.getElementById('top');
  const onScroll = () => top && top.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const mb = document.querySelector('.menu-btn'), mn = document.getElementById('mnav');
  if (mb && mn) {
    const set = open => { mn.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); mb.textContent = open ? 'Fechar' : 'Menu'; };
    mb.addEventListener('click', () => set(!mn.classList.contains('open')));
    mn.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && mn.classList.contains('open')) { set(false); mb.focus(); } });
  }
}
