// Formulaire « Demander mon logiciel » : validation, message prérempli, lien WhatsApp. Rien n'est envoyé à un serveur.
export const FIELDS = ['nom', 'prenom', 'organisation', 'pays', 'telephone', 'categorie', 'logiciel', 'utilisateurs', 'etablissements', 'fonctions', 'hebergement', 'installation', 'formation', 'budget', 'description'];
export const REQUIRED = ['nom', 'pays', 'logiciel', 'description'];
export const MAX = { nom: 80, prenom: 80, organisation: 120, pays: 80, telephone: 30, categorie: 60, logiciel: 80, utilisateurs: 7, etablissements: 5, fonctions: 600, hebergement: 60, installation: 60, formation: 60, budget: 40, description: 1200 };
const MIN_DESCRIPTION = 10;

export function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim(); }

export function luhnValid(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) { let d = digits.charCodeAt(i) - 48; if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; }
  return sum % 10 === 0;
}
// Détecte un numéro de carte (13 à 19 chiffres, séparés ou non par espaces/tirets) qui passe le contrôle de Luhn.
export function containsCardNumber(text) {
  for (const m of String(text || '').matchAll(/\d(?:[ -]?\d){12,18}/g)) if (luhnValid(m[0].replace(/[ -]/g, ''))) return true;
  return false;
}

// t : fonction de traduction. Retourne { ok, errors: { champ: clé de message } }.
export function validate(values) {
  const v = {}, errors = {};
  for (const k of FIELDS) v[k] = clean(values[k]);
  for (const k of REQUIRED) if (!v[k]) errors[k] = 'form.err.required';
  if (v.description && v.description.length < MIN_DESCRIPTION) errors.description = 'form.err.short';
  for (const k of FIELDS) if (v[k].length > MAX[k]) errors[k] = 'form.err.long';
  for (const k of ['utilisateurs', 'etablissements']) if (v[k] && !/^\d{1,7}$/.test(v[k])) errors[k] = 'form.err.number';
  if (v.telephone && !/^\+?[\d\s().-]{6,30}$/.test(v.telephone)) errors.telephone = 'form.err.phone';
  if (v.budget && !/^[\d\s.,]+ ?[A-Z]{0,3}$/.test(v.budget)) errors.budget = 'form.err.number';
  for (const k of FIELDS) if (!errors[k] && containsCardNumber(v[k])) errors[k] = 'form.err.card';
  return { ok: Object.keys(errors).length === 0, errors, values: v };
}

// opts : { demoAvailable } — si la démonstration n'existe pas encore, le message ne prétend pas qu'elle a été essayée.
export function buildMessage(values, t, opts) {
  const v = {}; for (const k of FIELDS) v[k] = clean(values[k]);
  const name = v.logiciel || t('msg.nosoft');
  const lines = [t((opts && opts.demoAvailable) ? 'msg.opening.tried' : 'msg.opening.viewed', { logiciel: name }), ''];
  for (const k of FIELDS) { if (v[k]) lines.push(t('form.label.' + k) + ' : ' + v[k]); }
  lines.push('', t('msg.closing'));
  return lines.join('\n');
}
export function waUrl(numero, message) { return 'https://wa.me/' + String(numero).replace(/\D/g, '') + '?text=' + encodeURIComponent(message); }
export function telUrl(appel) { return 'tel:+' + String(appel).replace(/\D/g, ''); }
