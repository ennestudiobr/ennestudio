// Recebe o formulário do site e envia por e-mail (Resend) e WhatsApp (CallMeBot).
// Variáveis de ambiente (configure na Vercel > Settings > Environment Variables):
//   RESEND_API_KEY     chave da Resend (resend.com)
//   EMAIL_TO           e-mail que recebe os briefings
//   EMAIL_FROM         remetente; padrão "ennestudio <onboarding@resend.dev>" (troque após verificar seu domínio)
//   CALLMEBOT_PHONE    seu WhatsApp com DDI e DDD, só números (ex.: 5511999999999)
//   CALLMEBOT_APIKEY   chave recebida do CallMeBot ao ativar o serviço

const MAX_FIELDS = 60;
const MAX_LEN = 4000;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s, n = MAX_LEN) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, erro: 'Método não permitido' }); }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || !Array.isArray(body.respostas)) return res.status(400).json({ ok: false, erro: 'Dados inválidos' });

  // Anti-spam: campo invisível preenchido ou envio rápido demais.
  if (body.hp || Number(body.t) < 3000) return res.status(200).json({ ok: true });

  const tipo = clean(body.tipo, 40) || 'Contato';
  const respostas = body.respostas.slice(0, MAX_FIELDS)
    .filter(p => Array.isArray(p) && p.length === 2)
    .map(([k, v]) => [clean(k, 80), clean(v)]);

  const get = k => (respostas.find(([a]) => a === k) || [])[1] || '';
  const nome = get('Nome'), email = get('E-mail'), negocio = get('Negócio');
  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, erro: 'Nome e e-mail são obrigatórios' });

  const preenchidas = respostas.filter(([, v]) => v);
  const assunto = `${tipo}: ${negocio || nome}`;
  const texto = preenchidas.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:640px;color:#111">
    <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#888;margin:0 0 6px">ennestudio · ${esc(tipo)}</p>
    <h2 style="font-weight:400;margin:0 0 20px">${esc(negocio || nome)}</h2>
    ${preenchidas.map(([k, v]) => `<p style="margin:0 0 4px;font-size:13px;color:#888">${esc(k)}</p><p style="margin:0 0 16px;white-space:pre-wrap">${esc(v)}</p>`).join('')}
  </div>`;

  const tarefas = [];

  if (process.env.RESEND_API_KEY && process.env.EMAIL_TO) {
    tarefas.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'ennestudio <onboarding@resend.dev>',
        to: process.env.EMAIL_TO.split(',').map(s => s.trim()),
        reply_to: email,
        subject: assunto,
        html, text: texto
      })
    }).then(r => { if (!r.ok) throw new Error('email ' + r.status); return 'email'; }));
  }

  if (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) {
    const resumo = [`*${assunto}*`, ...preenchidas.map(([k, v]) => `${k}: ${v}`)].join('\n');
    const msg = resumo.length > 1400 ? resumo.slice(0, 1380) + '\n(... resposta completa no e-mail)' : resumo;
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(process.env.CALLMEBOT_PHONE)}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`;
    tarefas.push(fetch(url).then(r => { if (!r.ok) throw new Error('whatsapp ' + r.status); return 'whatsapp'; }));
  }

  if (!tarefas.length) {
    console.error('Nenhum canal configurado: defina RESEND_API_KEY/EMAIL_TO e/ou CALLMEBOT_PHONE/CALLMEBOT_APIKEY.');
    return res.status(500).json({ ok: false, erro: 'Envio não configurado' });
  }

  const resultado = await Promise.allSettled(tarefas);
  resultado.filter(r => r.status === 'rejected').forEach(r => console.error('Falha no envio:', r.reason?.message));
  const algum = resultado.some(r => r.status === 'fulfilled');
  return res.status(algum ? 200 : 502).json(algum ? { ok: true } : { ok: false, erro: 'Falha no envio' });
};
