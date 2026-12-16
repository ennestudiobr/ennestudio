{
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Cases: troque os textos e, quando tiver imagens, adicione `img: '/assets/cases/arquivo.jpg'`.
  const cases = [
    { nome: 'ELEWAR', seg: 'Educação para barbeiros', job: 'Identidade', c1: '#ff8a00', c2: '#b60500' },
    { nome: "Araujo's Studio", seg: 'Barbearia', job: 'Identidade visual', c1: '#d9a066', c2: '#5a2a0a' },
    { nome: 'JDF', seg: 'Estética automotiva', job: 'Reposicionamento', c1: '#e24a00', c2: '#3a0a00' },
    { nome: 'SAMÉ', seg: 'Moda feminina', job: 'Direção visual', c1: '#e6c3b0', c2: '#6b3b2b' },
    { nome: 'Flector', seg: 'Engenharia e reformas', job: 'Identidade e comunicação', c1: '#9b9b9b', c2: '#2a2a2a' }
  ];
  const list = document.getElementById('caseList');
  if (list) list.innerHTML = cases.map(c => `
    <article class="case reveal">
      <div class="art" style="--c1:${esc(c.c1)};--c2:${esc(c.c2)}">${c.img ? `<img src="${esc(c.img)}" alt="${esc(c.nome)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : `<b>${esc(c.nome)}</b>`}</div>
      <div><h3>${esc(c.nome)}</h3><div class="sub"><span>${esc(c.seg)}</span><span>${esc(c.job)}</span></div></div>
    </article>`).join('');

  const steps = [
    { l: 'E', n: 'Entender', t: 'Conversa longa sobre o negócio, a história, o público e o mercado. É aqui que começa o briefing.', d: 'Diagnóstico' },
    { l: 'N', n: 'Nortear', t: 'Com o que aprendi, defino o norte: posicionamento, conceito e o lugar da marca no mercado.', d: 'Posicionamento' },
    { l: 'N', n: 'Narrar', t: 'A marca ganha voz: linguagem verbal, tom e a narrativa que vai sustentar a comunicação.', d: 'Linguagem' },
    { l: 'E', n: 'Expressar', t: 'Só então vem a forma: logotipo, sistema visual, aplicações e manual de uso.', d: 'Forma' }
  ];
  const st = document.getElementById('steps');
  if (st) st.innerHTML = steps.map(s => `
    <div class="step"><div class="L">${s.l}<span>.</span></div><span class="pill">${s.n}</span><p>${s.t}</p><small>${s.d}</small></div>`).join('');

  const layers = [
    { k: 'Identidade', h: 'O ponto de partida', main: true, items: [
      ['Identidade essencial', 'Logotipo, paleta, tipografia e aplicações essenciais.', 'A partir de R$ 1.800'],
      ['Branding completo', 'Método enne completo: estratégia, identidade, manual de marca e aplicações.', '']] },
    { k: 'Digital', h: 'Site', items: [
      ['Site institucional', 'Site com a identidade aplicada, pensado para apresentar o negócio e gerar contato.', ''],
      ['Páginas e landing pages', 'Para lançamentos, serviços específicos e campanhas.', '']] },
    { k: 'Continuidade', h: 'Depois da marca', items: [
      ['Social media mensal', 'Posts, carrosséis e direção de arte do perfil.', ''],
      ['Papelaria e embalagens', 'A identidade aplicada em materiais físicos.', ''],
      ['Consultoria', 'Acompanhamento da aplicação e evolução da marca.', '']], note: 'Para clientes de identidade' }
  ];
  const ly = document.getElementById('layers');
  if (ly) ly.innerHTML = layers.map(x => `
    <div class="layer${x.main ? ' main' : ''}">
      <span class="info">${x.k}${x.note ? ' · ' + x.note : ''}</span>
      <h3>${x.h}<span class="dot">.</span></h3>
      <ul>${x.items.map(([a, b, c]) => `<li><strong>${a}</strong><span>${b}</span>${c ? `<em>${c}</em>` : ''}</li>`).join('')}</ul>
    </div>`).join('');

  const top = document.getElementById('top');
  const onScroll = () => top && top.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const reveal = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('in'));
}
