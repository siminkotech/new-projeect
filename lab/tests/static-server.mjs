// Serveur statique de test : sert dist/ comme Cloudflare (adresses sans .html, index de dossier) et applique les règles de dist/_headers
// (dont la politique de sécurité CSP), afin que les tests voient exactement ce que verrait un visiteur. Compression gzip pour mesurer les poids.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };

export function parseHeaders(text) {
  const rules = []; let cur = null;
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), headers: [] }; rules.push(cur); }
    else if (cur) { const i = line.indexOf(':'); if (i > 0) cur.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]); }
  }
  return rules;
}
const toRe = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
export function headersFor(rules, urlPath) {
  const h = {};
  for (const r of rules) if (toRe(r.pattern).test(urlPath)) for (const [k, v] of r.headers) h[k] = v; // les règles plus précises (placées après) l'emportent
  return h;
}

export function startServer(dist, port = 0) {
  const root = path.resolve(dist), rules = parseHeaders(fs.readFileSync(path.join(root, '_headers'), 'utf8')), log = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname);
    let file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) { if (!p.endsWith('/')) { res.writeHead(308, { Location: p + '/' }); return res.end(); } file = path.join(file, 'index.html'); }
    else if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    log.push(p);
    if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end('404'); }
    const h = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...headersFor(rules, p) };
    let body = fs.readFileSync(file);
    if (/^(text\/|application\/(json|javascript))/.test(h['Content-Type']) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); h['Content-Encoding'] = 'gzip'; }
    h['Content-Length'] = body.length; res.writeHead(200, h); res.end(body);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port, log, close: () => new Promise((r) => server.close(r)) })));
}
