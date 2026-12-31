import fs from 'fs';
import path from 'path';

let cachedData = null;

function loadOmikujiJson() {
  if (cachedData) return cachedData;
  const filePath = path.resolve(process.cwd(), 'omikuji_data.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  cachedData = JSON.parse(raw);
  return cachedData;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const json = loadOmikujiJson();
    const list = json['籤データ'] || [];
    const meta = json['メタデータ'] || {};

    // ?num= / ?number= / ?n= のいずれでも指定可能
    const numParam = req.query.num ?? req.query.number ?? req.query.n;

    if (numParam !== undefined && numParam !== '') {
      const targetNum = parseInt(numParam, 10);
      if (isNaN(targetNum) || targetNum < 1 || targetNum > 100) {
        return res.status(400).json({ error: '番号は1〜100で指定してください。' });
      }
      const selected = list.find((item) => item['番号'] === targetNum);
      if (!selected) {
        return res.status(404).json({ error: `第${targetNum}番が見つかりません。` });
      }
      return res.status(200).json({
        mode: 'single',
        selected,
        meta,
        items: list.map((i) => ({ 番号: i['番号'], 運勢: i['運勢'] })),
      });
    }

    return res.status(200).json({
      mode: 'list',
      total: list.length,
      meta,
      items: list,
    });
  } catch (err) {
    console.error('list API error:', err);
    return res.status(500).json({ error: 'おみくじデータの読み込みに失敗しました。' });
  }
}
