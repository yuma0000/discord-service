import { getUserOmikujiHistory } from '../../js/services-firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { status, session, records } = await getUserOmikujiHistory(userId, req.query.session);
    return res.status(200).json({ userId, session: session || 'all', count: history.length, history });
  } catch (err) {
    console.error('history API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
