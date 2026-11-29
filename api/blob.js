'use strict';
// Rasmni koʻrsatish: /_blob/<id> -> Supabase Storage (id oʻzi tasodifiy uzun kalit)
const E = process.env;
module.exports = async (req, res) => {
  try {
    const id = String((req.query && req.query.id) || '');
    if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(404).send('yoʻq');
    const r = await fetch(`${E.SUPABASE_URL}/storage/v1/object/rasm/${id}`, { headers: { apikey: E.SUPABASE_KEY, Authorization: `Bearer ${E.SUPABASE_KEY}` } });
    if (!r.ok) return res.status(404).send('yoʻq');
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).send(buf);
  } catch (e) { console.error(e); return res.status(500).send('xato'); }
};
