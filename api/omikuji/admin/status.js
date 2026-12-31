import { getDb } from '../../../services-firebase.js';

function checkPass(req) {
  const pass = req.query.pass || req.headers['x-admin-password'];
  return Boolean(process.env.WEB_PASSWORD) && pass === process.env.WEB_PASSWORD;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!checkPass(req)) return res.status(401).json({ error: 'パスワードが一致しません。' });

  const db = getDb();
  if (!db) return res.status(500).json({ error: 'Firebase未設定' });

  try {
    const stateDoc = await db.collection('omikuji_state').doc('global').get();
    const state = stateDoc.exists ? stateDoc.data() : { currentSession: 0, totalRemaining: 0, totalDrawn: 0 };

    let boxes = [];
    if (state.currentSession > 0) {
      const boxSnap = await db.collection('omikuji_sessions')
        .doc(`session_${state.currentSession}`)
        .collection('boxes')
        .get();
      boxes = boxSnap.docs
        .map((d) => ({ boxNumber: parseInt(d.id, 10), remaining: (d.data().pool || []).length, drawn: d.data().drawnCount || 0 }))
        .sort((a, b) => a.boxNumber - b.boxNumber);
    }

    const blockedSnap = await db.collection('omikuji_users').where('isBlocked', '==', true).get();
    const blockedUsers = blockedSnap.docs.map((d) => ({ userId: d.id, ...d.data() }));

    return res.status(200).json({
      currentSession: state.currentSession || 0,
      totalRemaining: boxes.reduce((sum, b) => sum + b.remaining, 0),
      totalDrawn: state.totalDrawn || 0,
      lastResetAt: state.lastResetAt || null,
      boxes,
      blockedUsers,
    });
  } catch (err) {
    console.error('admin status error:', err);
    return res.status(500).json({ error: err.message });
  }
}
