// Tests du Worker sans réseau : « node test.mjs »
import w from './contact-worker.js'; import assert from 'node:assert';
const O1 = 'https://siminkotech.pages.dev', O2 = 'https://siminkotech.github.io';
const env = { ALLOWED_ORIGIN: O1 + ', ' + O2 + '/', TURNSTILE_SECRET: 's', RESEND_API_KEY: 'k', MAIL_TO: 'd@e.f' };
let seq = 0, calls = [], ts = { success: true, hostname: 'siminkotech.pages.dev' }, resend = 200, resendThrows = false;
globalThis.fetch = async (u, o) => { calls.push({ u, o }); if (u.includes('siteverify')) return new Response(JSON.stringify(ts)); if (resendThrows) throw new Error('réseau'); return new Response('{}', { status: resend }); };
const req = (method, o = {}) => w.fetch(new Request('https://w.test' + (o.path || '/'), { method, headers: Object.assign({ 'Content-Type': 'application/json', 'CF-Connecting-IP': o.ip || '10.0.0.' + (++seq) }, o.origin === null ? {} : { Origin: o.origin || O1 }, o.headers), body: method === 'POST' ? (typeof o.body === 'string' ? o.body : JSON.stringify(o.body)) : undefined }), o.env || env);
const good = { nom: 'Sami', tel: '+216 20 000 000', svc: 'Boutique en ligne', msg: 'Bonjour', token: 't', site: '' };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const j = async (r) => JSON.parse(await r.text());
let r;

// GET / HEAD / OPTIONS
r = await req('GET'); ok(r.status === 200 && /text\/html/.test(r.headers.get('Content-Type')) && (await r.text()).includes('API Siminkotech opérationnelle'), 'GET / : page « API Siminkotech opérationnelle »');
r = await req('GET', { path: '/health' }); let h = await j(r); ok(r.status === 200 && h.ok && h.configured.turnstile === true && h.configured.email === true && !JSON.stringify(h).includes('"s"') && !JSON.stringify(h).includes('"k"'), 'GET /health : JSON sans secret');
r = await req('GET', { path: '/health', env: {} }); h = await j(r); ok(h.configured.turnstile === false && h.configured.email === false, '/health indique les clés manquantes');
r = await req('GET', { path: '/inconnu' }); ok(r.status === 404 && (await j(r)).code === 'not_found', 'GET inconnu : 404 JSON');
r = await req('HEAD'); ok(r.status === 200, 'HEAD /');
r = await req('OPTIONS'); ok(r.status === 204 && r.headers.get('Access-Control-Allow-Origin') === O1 && /POST/.test(r.headers.get('Access-Control-Allow-Methods')) && r.headers.get('Access-Control-Allow-Headers') === 'Content-Type' && r.headers.get('Vary') === 'Origin', 'préflight : méthodes, en-têtes, origine');
r = await req('OPTIONS', { origin: O2 }); ok(r.headers.get('Access-Control-Allow-Origin') === O2, 'préflight : GitHub Pages (slash final toléré dans la variable)');
r = await req('PUT', {}); ok(r.status === 405 && r.headers.get('Allow') && (await j(r)).code === 'method_not_allowed', 'PUT refusé (405 + Allow)');

// POST valide, depuis chaque origine
calls = []; r = await req('POST', { body: good }); ok(r.status === 200 && (await j(r)).ok === true && calls.length === 2, 'POST valide : Turnstile puis email');
ok(r.headers.get('Content-Type').startsWith('application/json') && r.headers.get('Access-Control-Allow-Origin') === O1 && r.headers.get('Cache-Control') === 'no-store', 'en-têtes de réponse POST');
const sent = JSON.parse(calls[1].o.body); ok(sent.from === 'Siminkotech <onboarding@resend.dev>' && sent.to[0] === 'd@e.f', 'expéditeur Resend par défaut (sans domaine)');
ts = { success: true, hostname: 'siminkotech.github.io' }; r = await req('POST', { origin: O2, body: good }); ok(r.status === 200, 'POST depuis GitHub Pages'); ts = { success: true, hostname: 'siminkotech.pages.dev' };

// sécurité
calls = []; r = await req('POST', { origin: 'https://autre-site.com', body: good }); ok(r.status === 403 && (await j(r)).code === 'origin_not_allowed' && calls.length === 0, 'origine inconnue refusée sans appel externe');
r = await req('POST', { origin: null, body: good }); ok(r.status === 403, 'sans Origin : refusé');
calls = []; r = await req('POST', { origin: 'https://siminkotech.pages.dev.evil.com', body: good }); ok(r.status === 403 && calls.length === 0, 'faux sous-domaine refusé');
ts = { success: false }; r = await req('POST', { body: good }); ok(r.status === 403 && (await j(r)).code === 'turnstile_failed', 'Turnstile refusé'); 
ts = { success: true, hostname: 'autre.pages.dev' }; calls = []; r = await req('POST', { body: good }); ok(r.status === 403 && calls.length === 1, 'jeton émis pour un autre site refusé : aucun email'); ts = { success: true, hostname: 'siminkotech.pages.dev' };
calls = []; r = await req('POST', { body: Object.assign({}, good, { nom: '<script>alert(1)</script>', msg: 'a\n<b>x</b>' }) }); const html = JSON.parse(calls[1].o.body).html; ok(!html.includes('<script>') && html.includes('&lt;script&gt;'), 'HTML échappé dans l’email');
calls = []; await req('POST', { body: Object.assign({}, good, { svc: 'X\r\nBcc: a@a.a' }) }); ok(!/[\r\n]/.test(JSON.parse(calls[1].o.body).subject), 'pas d’injection dans le sujet');
calls = []; r = await req('POST', { body: Object.assign({}, good, { site: 'robot' }) }); ok(r.status === 200 && calls.length === 0, 'champ piège : rien n’est envoyé');
calls = []; await req('POST', { body: Object.assign({}, good, { msg: 'x'.repeat(5000) }) }); ok(JSON.parse(calls[1].o.body).html.length < 3000, 'message tronqué à 2000 caractères');
r = await req('POST', { body: 'x'.repeat(20000) }); ok(r.status === 413, 'corps trop gros refusé');
r = await req('POST', { body: '{pas du json' }); ok(r.status === 400 && (await j(r)).code === 'invalid_json', 'JSON invalide');
r = await req('POST', { body: '[1,2]' }); ok(r.status === 400, 'tableau refusé');
r = await req('POST', { body: Object.assign({}, good, { tel: '12' }) }); ok(r.status === 400 && (await j(r)).code === 'invalid_fields', 'téléphone invalide');
r = await req('POST', { body: Object.assign({}, good, { mail: 'pas-un-email' }) }); ok(r.status === 400 && (await j(r)).code === 'invalid_email', 'email invalide');

// clés absentes : prêt à fonctionner dès qu'elles sont ajoutées
r = await req('POST', { body: good, env: Object.assign({}, env, { RESEND_API_KEY: '' }) }); ok(r.status === 503 && (await j(r)).code === 'not_configured', 'sans clé Resend : 503 propre');
r = await req('POST', { body: good, env: Object.assign({}, env, { TURNSTILE_SECRET: undefined }) }); ok(r.status === 503, 'sans secret Turnstile : 503 propre');
resend = 403; r = await req('POST', { body: good }); ok(r.status === 502 && (await j(r)).code === 'email_failed', 'Resend refuse : 502 JSON'); resend = 200;
resendThrows = true; r = await req('POST', { body: good }); ok(r.status === 502, 'Resend injoignable : 502'); resendThrows = false;
r = await req('POST', { body: good, env: Object.assign({}, env, { MAIL_FROM: 'Moi <contact@mondomaine.com>' }) }); ok(r.status === 200, 'MAIL_FROM personnalisé (futur domaine) accepté');
// limite de fréquence : la 6e demande de la même adresse IP est refusée (429), une autre adresse passe
calls = []; for (let i = 0; i < 5; i++) { r = await req('POST', { body: good, ip: '9.9.9.9' }); ok(r.status === 200, 'demande ' + (i + 1) + '/5 acceptée'); }
calls = []; r = await req('POST', { body: good, ip: '9.9.9.9' }); ok(r.status === 429 && (await j(r)).code === 'rate_limited' && calls.length === 0, '6e demande de la même IP : 429, aucun appel externe');
r = await req('POST', { body: good, ip: '8.8.8.8' }); ok(r.status === 200, 'autre IP : acceptée');
console.log('Worker : ' + n + ' contrôles OK');
