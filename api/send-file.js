'use strict';
// Zaxira/Excel faylini xoʻjayinning Telegram chatiga yuboradi (eng ishonchli joy)
const crypto = require('crypto');
const E = process.env;
function verify(init) {
  if (!init) return null;
  const p = new URLSearchParams(init), hash = p.get('hash');
  p.delete('hash');
  const str = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(E.BOT_TOKEN).digest();
  if (!hash || crypto.createHmac('sha256', key).update(str).digest('hex') !== hash) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 3 * 86400) return null;
  try { return JSON.parse(p.get('user')); } catch { return null; }
}
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    const u = verify(req.headers['x-tg-init']);
    if (!u) return res.status(401).json({ error: 'Telegram orqali kiring' });
    if (!String(E.BOSS_ID).split(',').map(s => s.trim()).includes(String(u.id))) return res.status(403).json({ error: 'Faqat xoʻjayin' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = String(b.filename || 'zaxira.txt').replace(/[^\w.\-]/g, '_').slice(0, 60);
    const data = String(b.data || '');
    if (!data || data.length > 4000000) return res.status(400).json({ error: 'Fayl boʻsh yoki juda katta' });
    const fd = new FormData();
    fd.append('chat_id', String(u.id));
    fd.append('caption', '💾 ' + name);
    fd.append('document', new Blob([data], { type: 'text/plain' }), name);
    const r = await fetch(`https://api.telegram.org/bot${E.BOT_TOKEN}/sendDocument`, { method: 'POST', body: fd });
    const j = await r.json();
    if (!j.ok) throw new Error(j.description || 'Telegram xatosi');
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: String(e.message || e).slice(0, 160) });
  }
};
