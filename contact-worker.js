// Siminkotech : Worker du formulaire de contact (Cloudflare Workers).
//   GET  /        page d'état (HTML)
//   GET  /health  état en JSON (sans aucun secret)
//   POST /        reçoit le formulaire, vérifie Turnstile, envoie l'email via Resend
// Réglages : uniquement des variables Cloudflare, jamais de domaine écrit dans le code.
//   ALLOWED_ORIGIN    adresses des sites autorisés, séparées par des virgules (ex. https://monsite.pages.dev,https://monsite.github.io)
//   MAIL_TO           destinataire (sans domaine à vous : l'adresse du compte Resend)
//   MAIL_FROM         expéditeur (défaut : Siminkotech <onboarding@resend.dev>, utilisable sans domaine)
//   TURNSTILE_SECRET  secret Turnstile (secret)       RESEND_API_KEY  clé Resend (secret)
const MAX = { nom: 80, ent: 100, tel: 30, mail: 120, svc: 80, bud: 40, msg: 2000 };
const MAX_BODY = 10000;
// Limite de fréquence par adresse IP (mémoire du Worker : suffisant contre l'abus simple) : 5 demandes par 10 minutes.
const RATE = { max: 5, ms: 10 * 60 * 1000, hits: new Map() };
const tooMany = (ip) => { const now = Date.now(), l = (RATE.hits.get(ip) || []).filter((t) => now - t < RATE.ms); if (l.length >= RATE.max) { RATE.hits.set(ip, l); return true; } l.push(now); RATE.hits.set(ip, l); if (RATE.hits.size > 5000) RATE.hits.clear(); return false; };
const SERVICE = 'API Siminkotech opérationnelle';
const BASE_HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const send = (body, status, extra, type) => new Response(body, { status, headers: Object.assign({ 'Content-Type': type || 'application/json; charset=utf-8' }, BASE_HEADERS, extra) });
const json = (o, status, extra) => send(JSON.stringify(o), status, extra);
const fail = (status, code, error, extra) => json({ ok: false, code, error }, status, extra);
const origins = (env) => String(env.ALLOWED_ORIGIN || '').split(',').map((x) => x.trim().replace(/\/+$/, '')).filter(Boolean);
const hostOf = (o) => { try { return new URL(o).hostname; } catch (e) { return ''; } };

export default {
  async fetch(req, env) {
    const allowed = origins(env), origin = req.headers.get('Origin'), okOrigin = allowed.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : (allowed[0] || 'null'), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: Object.assign({}, BASE_HEADERS, cors) });

    if (req.method === 'GET' || req.method === 'HEAD') {
      const configured = { turnstile: !!env.TURNSTILE_SECRET, email: !!env.RESEND_API_KEY, origins: allowed.length };
      if (path === '/health') return json({ ok: true, service: 'siminkotech-contact', configured: { turnstile: configured.turnstile, email: configured.email, origins: configured.origins } }, 200, cors);
      if (path !== '/') return fail(404, 'not_found', 'Page introuvable', cors);
      const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + SERVICE + '</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;color:#0A2E73}b{color:#1a9d4f}</style></head><body><h1>' + SERVICE + '</h1><p><b>●</b> Le formulaire de contact de Siminkotech est en ligne.</p><p>Cette adresse reçoit les demandes du site ; il n’y a rien à faire ici.</p></body></html>';
      return req.method === 'HEAD' ? send(null, 200, cors, 'text/html; charset=utf-8') : send(html, 200, cors, 'text/html; charset=utf-8');
    }

    if (req.method !== 'POST') return fail(405, 'method_not_allowed', 'Méthode non autorisée', Object.assign({ Allow: 'GET, POST, OPTIONS' }, cors));
    if (path !== '/') return fail(404, 'not_found', 'Page introuvable', cors);
    if (!okOrigin) return fail(403, 'origin_not_allowed', 'Origine refusée', cors);
    if (!env.TURNSTILE_SECRET || !env.RESEND_API_KEY) return fail(503, 'not_configured', 'Service non configuré', cors);
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return fail(413, 'too_large', 'Requête trop volumineuse', cors);

    let b; try { const t = await req.text(); if (t.length > MAX_BODY) return fail(413, 'too_large', 'Requête trop volumineuse', cors); b = JSON.parse(t); } catch (e) { return fail(400, 'invalid_json', 'Requête invalide', cors); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(400, 'invalid_json', 'Requête invalide', cors);
    if (b.site) return json({ ok: true }, 200, cors); // champ piège rempli : robot, on répond « ok » sans rien faire

    if (tooMany(req.headers.get('CF-Connecting-IP') || 'inconnu')) return fail(429, 'rate_limited', 'Trop de demandes, réessayez dans quelques minutes', cors);
    const f = {}; for (const k in MAX) f[k] = String(b[k] == null ? '' : b[k]).trim().slice(0, MAX[k]);
    if (!f.nom || f.tel.replace(/\D/g, '').length < 8) return fail(400, 'invalid_fields', 'Nom ou téléphone invalide', cors);
    if (f.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.mail)) return fail(400, 'invalid_email', 'Email invalide', cors);

    let ts; try {
      const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(b.token || ''), remoteip: req.headers.get('CF-Connecting-IP') || '' }) });
      ts = await v.json();
    } catch (e) { return fail(502, 'turnstile_unreachable', 'Vérification indisponible', cors); }
    // Le jeton doit avoir été émis pour l'un de nos sites (hostname renvoyé par Turnstile).
    if (!ts.success || (ts.hostname && !allowed.some((o) => hostOf(o) === ts.hostname))) return fail(403, 'turnstile_failed', 'Vérification anti-robot échouée', cors);

    const html = '<h2>Nouvelle demande Siminkotech</h2><p>' + [['Nom', f.nom], ['Entreprise', f.ent], ['Téléphone', f.tel], ['Email', f.mail], ['Service', f.svc], ['Budget', f.bud]].map((x) => '<b>' + x[0] + ' :</b> ' + esc(x[1])).join('<br>') + '</p><p>' + esc(f.msg).replace(/\n/g, '<br>') + '</p>';
    let r; try {
      r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_FROM || 'Siminkotech <onboarding@resend.dev>', to: [env.MAIL_TO], reply_to: f.mail || undefined, subject: ('Nouvelle demande : ' + f.svc + ' – ' + f.nom).replace(/[\r\n]+/g, ' '), html }) });
    } catch (e) { return fail(502, 'email_unreachable', 'Envoi impossible', cors); }
    if (!r.ok) { console.log('Resend a refusé l’envoi : HTTP ' + r.status); return fail(502, 'email_failed', 'Envoi impossible', cors); }
    return json({ ok: true }, 200, cors);
  }
};
