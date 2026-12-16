{
  const form = document.getElementById('form');
  if (form) {
    const started = Date.now();
    const msg = form.querySelector('.msg');
    const btn = form.querySelector('button[type=submit]');
    const btnText = btn.textContent;
    const DRAFT = 'enne-draft-' + (form.dataset.tipo || 'form');

    // Guarda um rascunho no navegador da pessoa, para não perder o que digitou.
    const fields = () => [...form.querySelectorAll('input,select,textarea')].filter(e => e.id && e.id !== 'site_empresa');
    const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(fields().map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value])))); } catch (_) {} };
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) || '{}');
      fields().forEach(e => { if (e.id in d) { if (/checkbox|radio/.test(e.type)) e.checked = !!d[e.id]; else e.value = d[e.id]; } });
    } catch (_) {}
    form.addEventListener('input', save);
    form.addEventListener('change', save);

    // Monta a lista [pergunta, resposta] a partir dos rótulos do próprio formulário.
    const collect = () => {
      const out = [];
      form.querySelectorAll('[data-label]').forEach(el => {
        const label = el.dataset.label;
        let val = '';
        if (el.classList.contains('opts')) val = [...el.querySelectorAll('input:checked')].map(i => i.value).join(', ');
        else val = el.value.trim();
        out.push([label, val]);
      });
      return out;
    };

    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      msg.className = 'msg'; msg.textContent = '';
      const req = [...form.querySelectorAll('[required]')];
      const missing = req.find(e => !e.value.trim());
      if (missing) { msg.className = 'msg err'; msg.textContent = 'Preencha nome, negócio e e-mail para eu conseguir responder.'; missing.focus(); return; }
      const email = form.querySelector('#email');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { msg.className = 'msg err'; msg.textContent = 'Confira o e-mail.'; email.focus(); return; }

      btn.disabled = true; btn.textContent = 'Enviando...';
      try {
        if (Date.now() - started < 3000 || form.querySelector('#site_empresa')?.value) throw new Error('spam');
        const cfg = window.ENNE || {};
        const respostas = collect();
        const get = k => (respostas.find(([a]) => a === k) || [])[1] || '';
        const tipo = form.dataset.tipo || 'Contato';
        const payload = Object.fromEntries(respostas.filter(([, v]) => v));
        payload._subject = `${tipo}: ${get('Negócio') || get('Nome')}`;
        payload._replyto = get('E-mail');
        payload._template = 'table';
        payload._captcha = 'false';
        const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(cfg.email), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || 'Falha no envio');
        try { localStorage.removeItem(DRAFT); } catch (_) {}
        const nome = get('Nome').split(' ')[0].replace(/[<>&"']/g, '');
        let zap = '';
        if (cfg.whatsapp) {
          const texto = [`*${payload._subject}*`, ...respostas.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)].join('\n').slice(0, 1800);
          zap = `<p style="margin-top:20px"><a class="btn orange" href="https://wa.me/${encodeURIComponent(cfg.whatsapp)}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar também pelo WhatsApp</a></p>`;
        }
        form.innerHTML = `<div class="done"><h3>Recebido${nome ? ', ' + nome : ''}<span class="dot">.</span></h3><p>Já está comigo. Vou ler com calma e volto a falar com você em breve.</p>${zap}</div>`;
      } catch (e) {
        btn.disabled = false; btn.textContent = btnText;
        msg.className = 'msg err';
        msg.textContent = /activat/i.test(e.message)
          ? 'Formulário aguardando ativação: confira o e-mail do FormSubmit na caixa de entrada do estúdio.'
          : 'Não consegui enviar agora. Tente de novo em instantes; suas respostas continuam aqui.';
      }
    });
  }
}
