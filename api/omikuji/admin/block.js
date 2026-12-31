import { setOmikujiUserBlocked } from '../../../js/services-firebase.js';

function checkPass(req) {
  const pass = req.query.pass || req.headers['x-admin-password'] || req.body?.pass;
  return Boolean(process.env.WEB_PASSWORD) && pass === process.env.WEB_PASSWORD;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!checkPass(req)) return res.status(401).json({ error: 'パスワードが一致しません。' });  

  try {
    return await setOmikujiUserBlocked(userId, isBlocked);
  } catch (err) {
    console.error('admin block error:', err);
    return res.status(500).json({ error: err.message });
  }
}
