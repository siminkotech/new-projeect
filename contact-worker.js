// Cloudflare Worker : reçoit le formulaire, vérifie Turnstile, envoie un email via Resend.
// Variables à définir dans Cloudflare : ALLOWED_ORIGIN = une ou plusieurs adresses de sites séparées par des virgules, sans chemin ni slash final (ex. https://siminkotech.pages.dev,https://siminkotech.com), TURNSTILE_SECRET (secret), RESEND_API_KEY (secret), MAIL_FROM, MAIL_TO.
const MAX = { nom: 80, ent: 100, tel: 30, mail: 120, svc: 80, bud: 40, msg: 2000 };
const json = (o, s, h) => new Response(JSON.stringify(o), { status: s, headers: Object.assign({ 'Content-Type': 'application/json' }, h) });
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export default {
  async fetch(req, env) {
    const allowed = String(env.ALLOWED_ORIGIN || '').split(',').map((x) => x.trim().replace(/\/+$/, '')).filter(Boolean), origin = req.headers.get('Origin'), okOrigin = allowed.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : (allowed[0] || 'null'), 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json({ error: 'Méthode refusée' }, 405, cors);
    if (!okOrigin) return json({ error: 'Origine refusée' }, 403, cors);
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'Requête invalide' }, 400, cors); }
    if (b.site) return json({ ok: true }, 200, cors); // champ piège rempli : robot, on ne fait rien
    const f = {}; for (const k in MAX) f[k] = String(b[k] == null ? '' : b[k]).trim().slice(0, MAX[k]);
    if (!f.nom || f.tel.replace(/\D/g, '').length < 8) return json({ error: 'Nom ou téléphone invalide' }, 400, cors);
    if (f.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.mail)) return json({ error: 'Email invalide' }, 400, cors);
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(b.token || ''), remoteip: req.headers.get('CF-Connecting-IP') || '' }) });
    if (!(await v.json()).success) return json({ error: 'Vérification anti-robot échouée' }, 403, cors);
    const html = '<h2>Nouvelle demande Siminkotech</h2><p>' + [['Nom', f.nom], ['Entreprise', f.ent], ['Téléphone', f.tel], ['Email', f.mail], ['Service', f.svc], ['Budget', f.bud]].map((x) => '<b>' + x[0] + ' :</b> ' + esc(x[1])).join('<br>') + '</p><p>' + esc(f.msg).replace(/\n/g, '<br>') + '</p>';
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO], reply_to: f.mail || undefined, subject: ('Nouvelle demande : ' + f.svc + ' – ' + f.nom).replace(/[\r\n]+/g, ' '), html }) });
    return r.ok ? json({ ok: true }, 200, cors) : json({ error: 'Envoi impossible' }, 502, cors);
  }
};
