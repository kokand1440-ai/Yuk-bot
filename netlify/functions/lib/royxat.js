'use strict';
// Kunlik roʻyxat: "/royxat sarlavha" + har qator "Ism 3ta qop 350.000"
const { tokenize, norm, takeAmount, MIN, MAX } = require('./parse');
const MAXL = 20;

// "Qoqon Abu saxiy" -> Qoʻqon → Abu Saxiy; "Abu saxiy Qoqon" -> Abu Saxiy → Qoʻqon
function dirOf(text) {
  const n = norm(text), q = n.search(/qoqon|kokand|quqon/), a = n.search(/abu/);
  if (q < 0 || a < 0) return '';
  return q < a ? 'Qoʻqon → Abu Saxiy' : 'Abu Saxiy → Qoʻqon';
}
function parseList(text) {
  const lines = String(text || '').split('\n').map(x => x.trim()).filter(Boolean);
  let head = '';
  if (lines[0] && /^\/?royxat/i.test(lines[0])) head = lines.shift().replace(/^\/?royxat\S*\s*/i, '').trim();
  const rows = [], errors = [];
  let cur = dirOf(head);
  lines.slice(0, MAXL).forEach((l, i) => {
    const t = tokenize(l.replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1'));
    while (t.length && ['som', 'sum', 'soum'].includes(t[t.length - 1])) t.pop();
    const am = takeAmount(t);
    if (!am && dirOf(l) && t.length <= 5) { cur = dirOf(l); return; }
    if (!am) return void errors.push(`${i + 1}-qator: xizmat haqqi topilmadi → ${l}`);
    if (am.amount < MIN || am.amount > MAX) return void errors.push(`${i + 1}-qator: summa notoʻgʻri (${am.amount}) → ${l}`);
    const r = am.rest, k = r.findIndex(x => /^\d+(ta|dona)?$/.test(x));
    if (k < 1) return void errors.push(`${i + 1}-qator: ism va sonini yozing (Asadillo 3ta qop 350.000) → ${l}`);
    let j = k + 1;
    if (r[j] === 'ta' || r[j] === 'dona') j++;
    rows.push({ name: r.slice(0, k).join(' '), qty: parseInt(r[k], 10), unit: r.slice(j).join(' ') || 'dona', fee: am.amount, yon: cur });
  });
  return { head, rows, errors, dir: dirOf(head), extra: Math.max(0, lines.length - MAXL) };
}
module.exports = { parseList, dirOf, MAXL };
