import { resetOmikujiSession } from '../../../js/services-firebase.js';

process.env.TZ = 'Asia/Tokyo';

function checkPass(req) {
  const pass = req.query.pass || req.headers['x-admin-password'] || req.body?.pass;
  return Boolean(process.env.WEB_PASSWORD) && pass === process.env.WEB_PASSWORD;
}

// 1箱（100枚）の配分定義
const FORTUNE_QUOTA = [
  { name: '大吉', count: 5 },
  { name: '中吉', count: 10 },
  { name: '小吉', count: 18 },
  { name: '吉',   count: 30 },
  { name: '末吉', count: 16 },
  { name: '凶',   count: 20 },
  { name: '大凶', count: 1 },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 1箱100枚を生成（1〜100番の重複なしシャッフル＋指定配分の運勢割り当て）
function createBoxPool() {
  const numbers = shuffle(Array.from({ length: 100 }, (_, i) => i + 1));
  const fortunes = shuffle(
    FORTUNE_QUOTA.flatMap((q) => Array.from({ length: q.count }, () => q.name))
  );
  return numbers.map((number, idx) => ({
    number,
    fortune: fortunes[idx],
  }));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!checkPass(req)) return res.status(401).json({ error: 'パスワードが一致しません。' });
  
  try {
    return await resetOmikujiSession();
  } catch (err) {
    console.error('admin reset error:', err);
    return res.status(500).json({ error: err.message });
  }
}
