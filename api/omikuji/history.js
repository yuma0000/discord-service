import { getUserOmikujiHistory } from '../../js/services-firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // クエリパラメータから userId / session を取得
  const userId = String(req.query?.userId ?? '').trim();
  const session = req.query?.session ? String(req.query.session).trim() : 'all';

  if (!userId) {
    return res.status(400).json({ error: 'userId が必要です。' });
  }

  try {
    const result = await getUserOmikujiHistory(userId, session);

    if (result.status === 'NO_DB') {
      return res.status(500).json({ error: 'Firebase未設定' });
    }
    if (result.status === 'INVALID_SESSION') {
      return res.status(400).json({ error: '回数の指定が不正です。' });
    }

    return res.status(200).json({
      userId,
      session: result.session,
      count: result.records.length,
      history: result.records,
    });
  } catch (err) {
    console.error('history API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
