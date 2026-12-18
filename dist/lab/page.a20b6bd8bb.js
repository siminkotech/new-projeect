// Point d'entrée de toutes les pages du Lab : langue, préférences, sélecteurs, formulaire WhatsApp.
import { h, clear } from '/lab/core.f18606d8b0.js';
import { prefs } from '/lab/core.f18606d8b0.js';
import { pickLang, dirOf, makeT, applyDom } from '/lab/core.f18606d8b0.js';
import { format, convert, parseAmount } from '/lab/core.f18606d8b0.js';
import { nameOf, byCode } from '/lab/core.f18606d8b0.js';
import { FIELDS, validate, buildMessage, waUrl, telUrl } from '/lab/core.f18606d8b0.js';
import { createCountryPicker } from '/lab/core.f18606d8b0.js';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

async function getJson(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' : ' + r.status); return r.json(); }

async function main() {
  const man = JSON.parse($('#lab-manifest').textContent);
  const S = { lang: 'fr', t: null, main: null, mod: {}, demoApi: null, countries: null, currencies: [], fx: null, country: prefs.get('country', null), currency: prefs.get('currency', 'GNF'), favs: prefs.get('favs', []), pickers: [], demo: {} };
  const q = new URLSearchParams(location.search).get('lang');
  S.lang = pickLang(prefs.get('lang', null), q, navigator.language);

  const [dict, cs, cur, fx] = await Promise.allSettled([getJson(man.dict[S.lang]), getJson(man.countries), getJson(man.currencies), getJson(man.fx)]);
  if (dict.status !== 'fulfilled') { console.error(dict.reason); return; }
  S.main = dict.value; rebuildT();
  S.countries = cs.status === 'fulfilled' ? cs.value.countries : null;
  S.currencies = cur.status === 'fulfilled' ? cur.value.currencies : [];
  S.fx = fx.status === 'fulfilled' ? fx.value : null;
  for (const m of man.modules) S.demo[m.id] = m.demoAvailable;
  const strict = () => document.documentElement;
  const form = $('#demande-form');
  let lastErrors = {};

  // ---------- langue ----------
  function rebuildT() { S.t = makeT({ ...S.main, ...S.mod }); }
  async function setLang(lang, persist) {
    if (lang !== S.lang) { S.main = await getJson(man.dict[lang]); if (S.demoId) S.mod = await getJson(man.demos[S.demoId].dict[lang]); rebuildT(); S.lang = lang; }
    if (persist) prefs.set('lang', lang);
    renderAll();
  }
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.getAttribute('data-lang'), true)));

  // ---------- rendu ----------
  function renderAll() {
    const t = S.t, root = strict();
    root.lang = S.lang; root.dir = dirOf(S.lang);
    applyDom(document, t);
    const tk = document.body.getAttribute('data-title-key');
    if (tk) { const vars = {}; (document.body.getAttribute('data-title-name') || '').split('|').forEach((p, i) => { if (i === 0 && p) vars.name = t(p); }); const pr = document.body.getAttribute('data-title-promise'); if (pr) vars.promise = t(pr); document.title = t(tk, vars); }
    const dk = document.body.getAttribute('data-desc-key');
    if (dk) { const vars = {}; const pr = document.body.getAttribute('data-title-promise'); if (pr) vars.promise = t(pr); const nm = document.body.getAttribute('data-title-name'); if (nm) vars.name = t(nm); const md = $('meta[name="description"]'); if (md) md.setAttribute('content', t(dk, vars)); }
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === S.lang)));
    renderCurrency(); renderCountryCount(); renderSoftware();
    S.pickers.forEach((p) => p.refresh());
    renderHint(); updatePreview(); renderErrors(lastErrors);
    if (S.demoApi) S.demoApi.render();
  }

  // ---------- devise ----------
  function renderCurrency() {
    $$('select[data-currency]').forEach((sel) => {
      clear(sel);
      S.currencies.forEach((c) => sel.append(h('option', { value: c.code }, c.code + ' — ' + (S.lang === 'en' ? c.en : c.fr))));
      sel.value = S.currency;
    });
  }
  $$('select[data-currency]').forEach((sel) => sel.addEventListener('change', () => { S.currency = sel.value; prefs.set('currency', S.currency); renderCurrency(); renderHint(); updatePreview(); }));
  function renderHint() {
    $$('[data-budget-hint]').forEach((el) => { el.textContent = S.t('form.hint.budget', { devise: S.currency }); });
    const eq = $('#budget-eq'); if (!eq) return;
    const n = parseAmount($('#f-budget') && $('#f-budget').value);
    if (n == null || !S.fx || S.currency === 'EUR') { eq.textContent = ''; return; }
    const cur = S.currencies.find((c) => c.code === 'EUR');
    try { eq.textContent = '≈ ' + format(convert(n, S.currency, 'EUR', S.fx.rates, cur ? cur.digits : 2), 'EUR', S.lang) + ' — ' + S.t('prefs.fx'); } catch { eq.textContent = ''; }
  }

  // ---------- pays ----------
  function renderCountryCount() { const el = $('#country-count'); if (el && S.countries) el.textContent = S.t('country.count', { n: S.countries.length }); }
  function setCountry(code, from) {
    S.country = code; prefs.set('country', code);
    S.pickers.forEach((p) => { if (p !== from) p.setValue(code); });
    const c = code && S.countries ? byCode(S.countries, code) : null;
    const plain = $('#f-pays-text'); if (plain && c) plain.value = nameOf(c, S.lang);
    updatePreview();
  }
  $$('[data-country-mount]').forEach((mount) => {
    if (!S.countries) {
      const inp = h('input', { id: 'f-pays-text', type: 'text', maxlength: '80', class: 'cp-input', autocomplete: 'country-name' });
      mount.append(inp, h('p', { class: 'hint', role: 'alert' }, S.t('country.loaderror')));
      inp.addEventListener('input', updatePreview); return;
    }
    const picker = createCountryPicker({
      mount, id: mount.getAttribute('data-country-mount'), t: (k, v) => S.t(k, v), required: mount.hasAttribute('data-required'),
      getCountries: () => S.countries, getLang: () => S.lang, getFavs: () => S.favs,
      toggleFav: (code) => { S.favs = S.favs.includes(code) ? S.favs.filter((x) => x !== code) : S.favs.concat(code); prefs.set('favs', S.favs); },
      onChange: (code) => setCountry(code, picker)
    });
    S.pickers.push(picker); picker.setValue(S.country);
  });

  // ---------- logiciel ----------
  function moduleOptions() { return $('#f-logiciel') ? $$('option[data-mod]', $('#f-logiciel')) : []; }
  function renderSoftware() { moduleOptions().forEach((o) => { o.textContent = S.t('mod.' + o.getAttribute('data-mod') + '.name'); }); $$('optgroup[data-cat]').forEach((g) => g.setAttribute('label', S.t('cat.' + g.getAttribute('data-cat')))); }
  function selectSoftware(id) { const s = $('#f-logiciel'); if (s && moduleOptions().some((o) => o.value === id)) { s.value = id; updatePreview(); } }
  $$('[data-select]').forEach((a) => a.addEventListener('click', () => selectSoftware(a.getAttribute('data-select'))));
  if (document.body.getAttribute('data-module')) selectSoftware(document.body.getAttribute('data-module'));

  // ---------- formulaire ----------
  function values() {
    const v = {}; for (const k of FIELDS) { const el = form && form.elements['f-' + k]; v[k] = el ? el.value : ''; }
    const pays = S.country && S.countries ? byCode(S.countries, S.country) : null;
    if (pays) v.pays = nameOf(pays, S.lang); else { const plain = $('#f-pays-text'); v.pays = plain ? plain.value : ((S.pickers[S.pickers.length - 1] || {}).input || {}).value || ''; }
    const sel = $('#f-logiciel'), opt = sel && sel.selectedOptions[0];
    v.logiciel = opt && opt.getAttribute('data-mod') ? S.t('mod.' + opt.getAttribute('data-mod') + '.name') : (opt && opt.value === 'autre' ? S.t('form.opt.other') : '');
    v.categorie = opt && opt.getAttribute('data-cat') ? S.t('cat.' + opt.getAttribute('data-cat')) : '';
    for (const k of ['hebergement', 'installation', 'formation']) v[k] = v[k] ? S.t('form.opt.' + v[k]) : '';
    if (v.budget && parseAmount(v.budget) != null) v.budget = v.budget.trim() + ' ' + S.currency;
    return v;
  }
  function demoAvailable() { const sel = $('#f-logiciel'), opt = sel && sel.selectedOptions[0]; const id = opt && opt.getAttribute('data-mod'); return id ? !!S.demo[id] : false; }
  function message() { return buildMessage(values(), (k, v) => S.t(k, v), { demoAvailable: demoAvailable() }); }
  function updatePreview() { const p = $('#msg-preview'); if (p) p.textContent = message(); }
  function renderErrors(errors) {
    lastErrors = errors || {};
    for (const k of FIELDS) {
      const el = $('#e-' + k); if (!el) continue;
      const key = lastErrors[k], inputs = $$('[id="f-' + k + '"],[id="f-' + k + '-pick"]');
      if (key) { el.hidden = false; el.textContent = S.t(key); } else { el.hidden = true; el.textContent = ''; }
      inputs.forEach((i) => { if (key) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    }
    const st = $('#form-status'); if (st && !Object.keys(lastErrors).length && st.getAttribute('data-kind') === 'error') { st.textContent = ''; st.removeAttribute('data-kind'); }
  }
  function status(kind, key) { const st = $('#form-status'); if (!st) return; st.setAttribute('data-kind', kind); st.textContent = S.t(key); }
  if (form) {
    form.addEventListener('input', () => { renderHint(); updatePreview(); });
    form.addEventListener('change', () => { renderHint(); updatePreview(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); // jamais de soumission native : la politique de sécurité l'interdit et rien ne part vers un serveur
      const res = validate(values());
      renderErrors(res.errors);
      if (!res.ok) { status('error', 'form.fix'); const first = FIELDS.find((k) => res.errors[k]); const el = first && ($('#f-' + first + '-pick') || $('#f-' + first)); if (el) el.focus(); return; }
      const url = waUrl(man.numero, message());
      const link = $('#wa-link'); if (link) { link.href = url; link.hidden = false; }
      window.open(url, '_blank', 'noopener');
    });
    const copy = $('#btn-copy');
    if (copy) copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(message()); status('ok', 'form.copied'); }
      catch { const p = $('#msg-preview'); try { const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch { /* ignoré */ } status('error', 'form.copyfail'); }
    });
  }
  const call = $('#call-link'); if (call) call.setAttribute('href', telUrl(man.appel));
  $$('a[data-wa-direct]').forEach((a) => { a.setAttribute('href', waUrl(man.numero, S.t('msg.opening.viewed', { logiciel: S.t('msg.nosoft') }))); });

  renderAll();
  // démonstration d'un logiciel (chargée à la demande, sans bloquer le reste de la page)
  const demoRoot = $('#demo-root');
  if (demoRoot && man.demos[demoRoot.getAttribute('data-demo')]) {
    S.demoId = demoRoot.getAttribute('data-demo');
    try {
      const d = man.demos[S.demoId]; S.mod = await getJson(d.dict[S.lang]); rebuildT();
      const mod = await import(d.js);
      S.demoApi = await mod.mount(demoRoot, { t: (k, v) => S.t(k, v), lang: () => S.lang, pdfUrl: man.pdflib });
    } catch (e) { console.error(e); clear(demoRoot); demoRoot.append(h('p', { class: 'err', role: 'alert' }, S.t('demo.error'))); }
  }
  document.documentElement.setAttribute('data-ready', '1');
}
main().catch((e) => { console.error(e); document.documentElement.setAttribute('data-ready', 'error'); });
