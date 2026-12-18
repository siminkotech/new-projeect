import { h, clear } from './dom.js';
import { search, nameOf, byCode, norm } from './countries.js';

// Sélecteur de pays avec recherche (clavier et tactile), groupe « Favoris » et liste complète.
// opts : { mount, id, getCountries(), getLang(), t, getFavs(), toggleFav(code), onChange(code|null), required }
export function createCountryPicker(opts) {
  const { mount, id, t } = opts;
  let value = null, open = false, active = -1, items = [];
  const input = h('input', { id, class: 'cp-input', type: 'text', role: 'combobox', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-expanded': 'false', 'aria-controls': id + '-list', 'aria-autocomplete': 'list', 'aria-required': opts.required ? 'true' : null });
  const list = h('ul', { id: id + '-list', class: 'cp-list', role: 'listbox', hidden: true });
  const fav = h('button', { type: 'button', class: 'cp-fav', 'aria-pressed': 'false' }, h('span', { 'aria-hidden': 'true' }, '☆'), h('span', { class: 'sr' }));
  const box = h('div', { class: 'cp-box' }, input, fav, list);
  mount.append(box);

  const countries = () => opts.getCountries() || [];
  const lang = () => opts.getLang();
  const favs = () => opts.getFavs() || [];

  function setText() { const c = value && byCode(countries(), value); input.value = c ? nameOf(c, lang()) : ''; }
  function paintFav() {
    const on = !!value && favs().includes(value);
    fav.disabled = !value; fav.setAttribute('aria-pressed', String(on));
    fav.firstChild.textContent = on ? '★' : '☆';
    fav.lastChild.textContent = t(on ? 'prefs.fav.remove' : 'prefs.fav.add');
  }
  function render(query) {
    clear(list); items = [];
    const all = countries(), res = search(all, query, lang());
    const add = (c) => { const li = h('li', { id: id + '-o-' + c.c, role: 'option', class: 'cp-opt', 'aria-selected': String(c.c === value), 'data-code': c.c }, h('span', { class: 'cp-code' }, c.c), ' ', nameOf(c, lang())); items.push(li); return li; };
    if (!res.length) { list.append(h('li', { class: 'cp-empty', role: 'presentation' }, t('country.none'))); return; }
    const fv = !query ? res.filter((c) => favs().includes(c.c)) : [];
    if (fv.length) { list.append(h('li', { class: 'cp-h', role: 'presentation' }, t('country.favs'))); fv.forEach((c) => list.append(add(c))); list.append(h('li', { class: 'cp-h', role: 'presentation' }, t('country.all'))); }
    res.forEach((c) => list.append(add(c)));
    active = Math.max(0, items.findIndex((li) => li.getAttribute('data-code') === value));
    if (query) active = 0;
    paintActive(false);
  }
  function paintActive(scroll) {
    items.forEach((li, i) => li.classList.toggle('on', i === active));
    const cur = items[active];
    if (cur) { input.setAttribute('aria-activedescendant', cur.id); if (scroll) cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  }
  function show(query) { render(query); list.hidden = false; open = true; input.setAttribute('aria-expanded', 'true'); paintActive(true); }
  function hide() { list.hidden = true; open = false; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function choose(code) { value = code; setText(); paintFav(); hide(); if (opts.onChange) opts.onChange(code); }

  input.addEventListener('focus', () => { input.select(); });
  input.addEventListener('input', () => show(input.value));
  input.addEventListener('click', () => { if (!open) show(''); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) show(''); else { active = Math.min(items.length - 1, active + 1); paintActive(true); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) { active = Math.max(0, active - 1); paintActive(true); } }
    else if (e.key === 'Home' && open) { e.preventDefault(); active = 0; paintActive(true); }
    else if (e.key === 'End' && open) { e.preventDefault(); active = items.length - 1; paintActive(true); }
    else if (e.key === 'Enter') { if (open && items[active]) { e.preventDefault(); choose(items[active].getAttribute('data-code')); } }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); hide(); setText(); } }
  });
  input.addEventListener('blur', () => {
    const q = norm(input.value), exact = countries().find((c) => norm(c.fr) === q || norm(c.en) === q || c.c.toLowerCase() === q);
    if (exact && exact.c !== value) choose(exact.c); else { if (!input.value.trim() && value) { value = null; paintFav(); if (opts.onChange) opts.onChange(null); } hide(); setText(); }
  });
  list.addEventListener('pointerdown', (e) => { e.preventDefault(); });
  list.addEventListener('click', (e) => { const li = e.target.closest('li[data-code]'); if (li) choose(li.getAttribute('data-code')); });
  fav.addEventListener('click', () => { if (value) { opts.toggleFav(value); paintFav(); } });

  setText(); paintFav();
  return {
    input,
    value: () => value,
    setValue(code) { value = code && byCode(countries(), code) ? code : null; setText(); paintFav(); },
    refresh() { input.setAttribute('placeholder', t('country.placeholder')); setText(); paintFav(); if (open) show(input.value); }
  };
}
