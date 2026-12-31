import { getOmikujiAdminStatus } from '../../../js/services-firebase.js';

function checkPass(req) {
  const pass = req.query.pass || req.headers['x-admin-password'];
  return Boolean(process.env.WEB_PASSWORD) && pass === process.env.WEB_PASSWORD;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!checkPass(req)) return res.status(401).json({ error: 'パスワードが一致しません。' });

  try {
    return res.status(200).json(await getOmikujiAdminStatus());
  } catch (err) {
    console.error('admin status error:', err);
    return res.status(500).json({ error: err.message });
  }
}
