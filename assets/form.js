var EN = document.documentElement.lang === 'en';
const L = (pt, en) => (EN ? en : pt);
{
  const form = document.getElementById('form');
  if (form) {
    const started = Date.now();
    const msg = form.querySelector('.msg');
    const btn = form.querySelector('button[type=submit]');
    const btnHTML = btn.innerHTML;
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
      if (missing) { msg.className = 'msg err'; msg.textContent = L('Preencha nome, negócio e e-mail para eu conseguir responder.', 'Please fill in your name, business and email so I can reply.'); missing.focus(); return; }
      const email = form.querySelector('#email');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { msg.className = 'msg err'; msg.textContent = L('Confira o e-mail.', 'Please check your email address.'); email.focus(); return; }

      const semEscolha = [...form.querySelectorAll('.opts[data-required]')].find(g => !g.querySelector('input:checked'));
      if (semEscolha) { msg.className = 'msg err'; msg.textContent = L('Escolha uma faixa de investimento. Se tiver dúvida, marque “Prefiro conversar antes”.', 'Please choose a budget range. If unsure, pick “I\'d rather talk first”.'); semEscolha.querySelector('input').focus(); return; }

      btn.disabled = true; btn.textContent = L('Enviando...', 'Sending...');
      // O serviço de e-mail às vezes demora mais de um minuto: avisa, sem cancelar o envio.
      const slow = setTimeout(() => { msg.textContent = L('Ainda enviando. Está demorando mais que o normal; deixe esta página aberta até a confirmação.', "Still sending. It's taking longer than usual; please keep this page open until it's confirmed."); msg.scrollIntoView({ block: 'center' }); }, 8000);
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
        if (EN) payload['Idioma'] = 'Inglês (site em inglês)';
        payload._captcha = 'false';
        const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(cfg.email), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || 'Falha no envio');
        clearTimeout(slow);
        try { localStorage.removeItem(DRAFT); } catch (_) {}
        const nome = get('Nome').split(' ')[0].replace(/[<>&"']/g, '');
        let zap = '';
        if (cfg.whatsapp) {
          const texto = [`*${payload._subject}*`, ...respostas.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)].join('\n').slice(0, 1800);
          zap = `<p style="margin-top:20px"><a class="btn orange" href="https://wa.me/${encodeURIComponent(cfg.whatsapp)}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">${L('Enviar também pelo WhatsApp', 'Also send via WhatsApp')}</a></p>`;
        }
        form.innerHTML = `<div class="done"><h3>${L('Recebido', 'Received')}${nome ? ', ' + nome : ''}<span class="dot">.</span></h3><p>${L('Já está comigo. Vou ler com calma e volto a falar com você em breve.', "It's with me now. I'll read it carefully and get back to you soon.")}</p>${zap}</div>`;
      } catch (e) {
        clearTimeout(slow);
        btn.disabled = false; btn.innerHTML = btnHTML;
        msg.className = 'msg err';
        msg.textContent = /activat/i.test(e.message)
          ? L('Formulário aguardando ativação: confira o e-mail do FormSubmit na caixa de entrada do estúdio.', 'This form is waiting to be activated. Please try again later or write to the email above.')
          : L('Não consegui enviar agora. Tente de novo em instantes; suas respostas continuam aqui.', "I couldn't send it just now. Please try again in a moment; your answers are still here.");
      }
    });
  }
}
