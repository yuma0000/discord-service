import { getDb } from '../../services-firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const db = getDb();
  if (!db) return res.status(500).json({ error: 'Firebase未設定' });

  const { userId, session } = req.query;
  if (!userId) {
    return res.status(400).json({ error: 'userId が必要です。' });
  }

  try {
    let query = db.collection('omikuji_history').where('userId', '==', String(userId));
    if (session !== undefined && session !== '') {
      query = query.where('session', '==', parseInt(session, 10));
    }

    const snap = await query.orderBy('timestamp', 'desc').limit(100).get();
    const history = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    return res.status(200).json({ userId, session: session || 'all', count: history.length, history });
  } catch (err) {
    console.error('history API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
