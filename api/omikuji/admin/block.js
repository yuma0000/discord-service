import { getDb } from '../../../services-firebase.js';

function checkPass(req) {
  const pass = req.query.pass || req.headers['x-admin-password'] || req.body?.pass;
  return Boolean(process.env.WEB_PASSWORD) && pass === process.env.WEB_PASSWORD;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!checkPass(req)) return res.status(401).json({ error: 'パスワードが一致しません。' });

  const db = getDb();
  if (!db) return res.status(500).json({ error: 'Firebase未設定' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const userId = String(body.userId || req.query.userId || '').trim();
  const isBlocked = body.isBlocked === true || body.isBlocked === 'true';

  if (!userId) {
    return res.status(400).json({ error: 'userId を指定してください。' });
  }

  try {
    await db.collection('omikuji_users').doc(userId).set(
      {
        isBlocked,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return res.status(200).json({
      success: true,
      userId,
      isBlocked,
      message: isBlocked
        ? `ユーザー ${userId} をブロックしました。`
        : `ユーザー ${userId} のブロックを解除しました。`,
    });
  } catch (err) {
    console.error('admin block error:', err);
    return res.status(500).json({ error: err.message });
  }
}
