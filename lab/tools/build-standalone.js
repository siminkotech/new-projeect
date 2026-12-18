'use strict';
// Construit UNIQUEMENT le Lab dans dist/ (sans le reste du site) : sert aux tests quand on n'a pas tout le dépôt.
// Usage : node lab/tools/build-standalone.js   (le vrai build reste « node build.js »)
const fs = require('fs'), path = require('path');
const OUT = path.resolve(__dirname, '../../dist');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0"?>\n<urlset>\n</urlset>\n');
fs.writeFileSync(path.join(OUT, '_headers'), "/*\n  X-Content-Type-Options: nosniff\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'\n");
fs.writeFileSync(path.join(OUT, 'logo-header.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); // logo factice (le vrai vient du site)
fs.writeFileSync(path.join(OUT, 'index.html'), '<!doctype html><title>stub</title>');
for (const f of ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'mentions-legales.html', 'confidentialite.html', 'cookies.html']) fs.writeFileSync(path.join(OUT, f), 'stub'); // pages et icônes du vrai site (absentes ici)
require('../build-lab.js')({ OUT, BASE: 'https://siminkotech.com/', C: { numero: '21651555603', appel: '224627593500' }, MAJ: '2026-12-18' });
