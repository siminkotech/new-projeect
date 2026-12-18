// Documents PDF de démonstration (pdf-lib, chargé à la demande). Chaque page porte : bandeau + filigrane « DOCUMENT FICTIF », mention d'essai, pied de page.
const SYMBOLS = { '≥': '>=', '≤': '<=', '→': '->', '←': '<-', '✓': 'OK', '✗': 'X', '×': 'x', '…': '...', '\u202f': ' ', '\u00a0': ' ', '\u2009': ' ' };
// Les polices standard PDF n'écrivent que l'encodage WinAnsi (français et anglais compris). Tout autre caractère est remplacé, jamais refusé.
export function toWinAnsi(s, allowed) {
  let out = '';
  for (const ch of String(s == null ? '' : s)) { const cp = ch.codePointAt(0); out += (cp >= 32 && cp < 127) || allowed.has(cp) ? ch : (SYMBOLS[ch] != null ? SYMBOLS[ch] : (cp < 32 ? ' ' : '?')); }
  return out;
}
export function wrapText(text, widthOf, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + word : word; if (widthOf(t) <= maxWidth || !cur) cur = t; else { lines.push(cur); cur = word; } }
    lines.push(cur);
  }
  return lines;
}
// PL : le module pdf-lib (global PDFLib dans le navigateur). opts : { title, fictionalLabel, trialText, footerLabel }
export async function createPdf(PL, opts) {
  const { PDFDocument, StandardFonts, rgb, degrees } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(opts.title); doc.setAuthor('SIMINKOTECH LAB'); doc.setProducer('SIMINKOTECH LAB — document de démonstration'); doc.setCreator('SIMINKOTECH LAB');
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const allowed = new Set(font.getCharacterSet());
  const W = 595.28, H = 841.89, M = 40, ink = rgb(0.043, 0.07, 0.125), gray = rgb(0.42, 0.45, 0.5);
  const san = (s) => toWinAnsi(s, allowed);
  const width = (s, size, b) => (b ? bold : font).widthOfTextAtSize(san(s), size);
  const pages = [];
  function newPage() {
    const page = doc.addPage([W, H]); pages.push(page);
    page.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: ink });
    page.drawText(san(opts.fictionalLabel), { x: M, y: H - 22, size: 10, font: bold, color: rgb(1, 1, 1) });
    const wm = san(opts.fictionalLabel), size = 21, w = bold.widthOfTextAtSize(wm, size), d = w * Math.SQRT1_2;
    page.drawText(wm, { x: (W - d) / 2, y: (H - d) / 2, size, font: bold, color: rgb(0.55, 0.58, 0.62), opacity: 0.16, rotate: degrees(45) });
    const foot = wrapText(opts.trialText, (t) => width(t, 7), W - 2 * M);
    foot.forEach((l, i) => page.drawText(san(l), { x: M, y: 46 - i * 9, size: 7, font, color: gray }));
    page.drawText(san(opts.footerLabel), { x: M, y: 18, size: 8, font: bold, color: ink });
    return page;
  }
  function text(page, str, x, y, o) { const f = o && o.bold ? bold : font, size = (o && o.size) || 10; page.drawText(san(str), { x, y, size, font: f, color: (o && o.color) || ink }); return width(str, size, o && o.bold); }
  function lines(page, str, x, y, maxWidth, o) { const size = (o && o.size) || 10, ls = wrapText(san(str), (t) => width(t, size, o && o.bold), maxWidth); ls.forEach((l, i) => text(page, l, x, y - i * size * 1.35, o)); return ls.length; }
  function line(page, x1, y1, x2, y2, c) { page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6, color: c || rgb(0.78, 0.82, 0.87) }); }
  function rect(page, x, y, w, h, c) { page.drawRectangle({ x, y, width: w, height: h, color: c }); }
  return { doc, W, H, M, ink, gray, rgb, newPage, text, lines, line, rect, width, san, pageCount: () => pages.length, save: () => doc.save() };
}
