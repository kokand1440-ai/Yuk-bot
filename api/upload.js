'use strict';
// Rasm yuklash: Telegram a'zosini tekshiradi, rasmni Supabase Storage (rasm) ga saqlaydi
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
async function isMember(uid) {
  if (String(uid) === String(E.BOSS_ID).split(',').map(s => s.trim()).find(x => x === String(uid))) return true;
  try {
    const r = await fetch(`https://api.telegram.org/bot${E.BOT_TOKEN}/getChatMember`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: E.GROUP_ID, user_id: uid }),
    });
    const j = await r.json();
    return !!(j.ok && ['creator', 'administrator', 'member', 'restricted'].includes(j.result.status));
  } catch { return false; }
}
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    const u = verify(req.headers['x-tg-init']);
    if (!u) return res.status(401).json({ error: 'Telegram orqali kiring' });
    if (!(await isMember(u.id))) return res.status(403).json({ error: 'Ruxsat yoʻq' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const type = String(b.type || '');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) return res.status(400).json({ error: 'Faqat rasm' });
    const buf = Buffer.from(String(b.data || ''), 'base64');
    if (!buf.length || buf.length > 3.5 * 1048576) return res.status(400).json({ error: 'Rasm hajmi 3.5 MB dan oshmasin' });
    const id = crypto.randomUUID();
    const r = await fetch(`${E.SUPABASE_URL}/storage/v1/object/rasm/${id}`, {
      method: 'POST', headers: { apikey: E.SUPABASE_KEY, Authorization: `Bearer ${E.SUPABASE_KEY}`, 'Content-Type': type }, body: buf,
    });
    if (!r.ok) throw new Error('storage ' + r.status + ' ' + (await r.text()).slice(0, 100));
    return res.status(200).json({ id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: String(e.message || e).slice(0, 160) });
  }
};
