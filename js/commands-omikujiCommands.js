import fs from 'fs';
import path from 'path';
import { getDb } from './services-firebase.js';

process.env.TZ = 'Asia/Tokyo';

const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

let cachedOmikujiMap = null;

export async function handleOmikujiCommands(interaction) {
  const sub = interaction.data.options?.[0];
  const subName = sub?.name;
  const subOpts = sub?.options || [];

  let data;
  if (subName === 'panel') {
    data = await buildOmikujiPanel();
  } else if (subName === 'draw') {
    const boxNum = subOpts.find((o) => o.name === 'box')?.value;
    data = await drawOmikujiFromBox(interaction, boxNum);
  } else if (subName === 'status') {
    const sessionNum = subOpts.find((o) => o.name === 'session')?.value ?? null;
    data = await handleOmikujiStatus(interaction, sessionNum);
  } else {
    data = await buildOmikujiPanel();
  }

  return res.status(200).json({
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data,
  });
}

// omikuji_data.json を読み込み、番号 => データ の Map でキャッシュ
function getOmikujiData(number) {
  if (!cachedOmikujiMap) {
    const filePath = path.resolve(process.cwd(), 'omikuji_data.json');
    const raw = fs.readFileSync(filePath, 'utf-8');
    const json = JSON.parse(raw);
    cachedOmikujiMap = new Map();
    for (const item of json['籤データ'] || []) {
      cachedOmikujiMap.set(Number(item['番号']), item);
    }
  }
  return cachedOmikujiMap.get(Number(number)) || null;
}

// 運勢に応じた Embed カラー
function getFortuneColor(fortune) {
  switch (fortune) {
    case '大吉': return 0xFFD700;
    case '中吉': return 0xFF8C00;
    case '小吉': return 0x32CD32;
    case '吉':   return 0x00BFFF;
    case '末吉': return 0x9370DB;
    case '凶':   return 0x808080;
    case '大凶': return 0x8B0000;
    default:     return 0x5865F2;
  }
}

// interaction からユーザー情報を取得
function getUserInfo(interaction) {
  const user = interaction.member?.user || interaction.user || {};
  return {
    id: user.id || '',
    name: user.global_name || user.username || 'ユーザー',
  };
}

// /omikuji panel の表示（説明 + モーダルを開くボタン）
export async function buildOmikujiPanel() {
  const db = getDb();
  if (!db) {
    return { content: '⚠️ データベースが未設定です。', flags: 64 };
  }

  const stateDoc = await db.collection('omikuji_state').doc('global').get();
  if (!stateDoc.exists || !stateDoc.data().currentSession) {
    return {
      embeds: [{
        title: '🎋 元三大師百籖和解 おみくじ',
        description: 'まだおみくじ箱が用意されていません。\n管理画面サイトからリセット（作成）してください。',
        color: 0xFFA500,
      }],
    };
  }

  const state = stateDoc.data();
  const session = state.currentSession;

  const boxSnap = await db.collection('omikuji_sessions')
    .doc(`session_${session}`)
    .collection('boxes')
    .get();

  const boxes = boxSnap.docs
    .map((d) => ({
      boxNumber: Number(d.id),
      remaining: (d.data().pool || []).length,
    }))
    .sort((a, b) => a.boxNumber - b.boxNumber);

  const totalRemaining = boxes.reduce((sum, b) => sum + b.remaining, 0);
  const boxLines = boxes.length
    ? boxes.map((b) => `箱${b.boxNumber}: \`${b.remaining}/100\``).join('　')
    : 'なし';

  return {
    embeds: [{
      title: `🎋 元三大師百籖和解（第${session}回目）`,
      description: [
        '1〜10番の箱があり、各箱に100枚（合計1000枚）のおみくじが入っています。',
        '引くごとに1枚ずつ減っていき、0枚になるとその箱は引けなくなります。',
        '',
        `**全体残り枚数**: \`${totalRemaining} / 1000 枚\``,
        `**各箱の残り**\n${boxLines}`,
      ].join('\n'),
      color: 0x2ECC71,
      fields: [
        {
          name: '🔗 関連リンク',
          value: `[📖 百籖リスト（1〜100番）](${SITE_URL}/omikuji/list)`,
        },
      ],
      footer: { text: '出典：元三大師百籖和解（文化十年再刻）' },
      timestamp: new Date().toISOString(),
    }],
    components: [{
      type: 1,
      components: [{
        type: 2,
        custom_id: 'omikuji_open_modal',
        label: '🎋 箱を選んでくじを引く',
        style: 1,
      }],
    }],
  };
}

// 箱番号入力モーダル（type: 9）
export function getOmikujiModal() {
  return {
    type: 9,
    data: {
      custom_id: 'omikuji_draw_modal',
      title: '🎋 おみくじを引く',
      components: [{
        type: 1,
        components: [{
          type: 4,
          custom_id: 'omikuji_box_input',
          label: '箱の番号を入力してください（1〜10）',
          style: 1,
          placeholder: '1〜10 の半角数字',
          min_length: 1,
          max_length: 2,
          required: true,
        }],
      }],
    },
  };
}

// おみくじを引く処理（トランザクションで重複防止）
export async function drawOmikujiFromBox(interaction, rawBoxNumber) {
  const boxNumber = parseInt(rawBoxNumber, 10);
  if (isNaN(boxNumber) || boxNumber < 1 || boxNumber > 10) {
    return {
      content: '⚠️ 箱の番号は **1〜10** の数字で指定してください。',
      flags: 64,
    };
  }

  const db = getDb();
  if (!db) {
    return { content: '⚠️ データベースが未設定です。', flags: 64 };
  }

  const { id: userId, name: userName } = getUserInfo(interaction);

  // ユーザーブロック確認
  const userDoc = await db.collection('omikuji_users').doc(userId).get();
  if (userDoc.exists && userDoc.data().isBlocked === true) {
    return {
      content: '⚠️ 現在あなたはおみくじを引けないように制限されています。',
      flags: 64,
    };
  }

  try {
    const txResult = await db.runTransaction(async (t) => {
      const stateRef = db.collection('omikuji_state').doc('global');
      const stateDoc = await t.get(stateRef);

      if (!stateDoc.exists || !stateDoc.data().currentSession) {
        return { status: 'NOT_INITIALIZED' };
      }

      const state = stateDoc.data();
      const session = state.currentSession;

      const boxRef = db.collection('omikuji_sessions')
        .doc(`session_${session}`)
        .collection('boxes')
        .doc(String(boxNumber));
      const boxDoc = await t.get(boxRef);

      if (!boxDoc.exists) {
        return { status: 'BOX_NOT_FOUND', session };
      }

      const boxData = boxDoc.data();
      const pool = Array.isArray(boxData.pool) ? [...boxData.pool] : [];

      if (pool.length === 0) {
        return { status: 'BOX_EMPTY', session, boxNumber };
      }

      // 先頭から1枚引く（リセット時にランダム格納済み）
      const slip = pool.shift(); // { number, fortune }
      const newBoxDrawnCount = (boxData.drawnCount || 0) + 1;
      const newBoxRemaining = pool.length;
      const newTotalDrawn = (state.totalDrawn || 0) + 1;
      const newTotalRemaining = Math.max(0, (state.totalRemaining ?? 1000) - 1);

      // 該当セッション内でこのユーザーが何回目かを取得（複合インデックス不要のクエリ）
      const userHistQuery = db.collection('omikuji_history')
        .where('userId', '==', userId)
        .where('session', '==', session);
      const userHistSnap = await t.get(userHistQuery);
      const userDrawOrder = userHistSnap.size + 1;

      const now = new Date().toISOString();
      const historyRef = db.collection('omikuji_history').doc();

      // 履歴保存
      t.set(historyRef, {
        number: slip.number,
        fortune: slip.fortune,
        timestamp: now,
        session,
        boxNumber,
        userId,
        userName,
        boxDrawOrder: newBoxDrawnCount,
        userDrawOrder,
        boxRemaining: newBoxRemaining,
        totalRemaining: newTotalRemaining,
        isBlockedAtDraw: false,
      });

      // 箱と全体状態の更新
      t.update(boxRef, {
        pool,
        drawnCount: newBoxDrawnCount,
      });

      t.update(stateRef, {
        totalDrawn: newTotalDrawn,
        totalRemaining: newTotalRemaining,
      });

      return {
        status: 'SUCCESS',
        session,
        boxNumber,
        number: slip.number,
        fortune: slip.fortune,
        boxDrawOrder: newBoxDrawnCount,
        userDrawOrder,
        boxRemaining: newBoxRemaining,
        totalRemaining: newTotalRemaining,
        timestamp: now,
      };
    });

    if (txResult.status === 'NOT_INITIALIZED') {
      return {
        content: '⚠️ くじ箱がまだ作成されていません。管理画面サイトからリセットしてください。',
        flags: 64,
      };
    }
    if (txResult.status === 'BOX_NOT_FOUND') {
      return {
        content: `⚠️ 第${txResult.session}回目の箱 ${boxNumber} が見つかりませんでした。`,
        flags: 64,
      };
    }
    if (txResult.status === 'BOX_EMPTY') {
      return {
        content: `⚠️ 第${txResult.session}回目の **箱 ${txResult.boxNumber}** はもう空（0枚）です。別の箱を選ぶか、サイトからリセットしてください。`,
        flags: 64,
      };
    }

    const slipDetail = getOmikujiData(txResult.number);
    if (!slipDetail) {
      return {
        content: `⚠️ 第${txResult.number}番の定義データが omikuji_data.json に見つかりませんでした。`,
        flags: 64,
      };
    }

    return buildResultEmbed(slipDetail, txResult, userId);
  } catch (err) {
    console.error('drawOmikujiFromBox error:', err);
    return { content: `⚠️ おみくじの取得中にエラーが発生しました: ${err.message}`, flags: 64 };
  }
}

// 指定項目の Embed 生成
function buildResultEmbed(data, tx, userId) {
  const itemFields = Object.entries(data['項目'] || {}).map(([key, value]) => ({
    name: key,
    value: String(value).slice(0, 1024),
    inline: true,
  }));

  const refLinks = data['参考リンク'] || {};
  const kaucimUrl = refLinks['kaucim.ai（現代語訳・項目解説）'] || 'https://www.kaucim.ai/';
  const listUrl = `${SITE_URL}/omikuji/list?num=${data['番号']}`;
  const userResultUrl = `${SITE_URL}/omikuji/user/${userId}/${tx.session}`;

  return {
    content: `🎋 <@${userId}> さんが **箱 ${tx.boxNumber}** からおみくじを引きました！`,
    embeds: [{
      title: `🎋 第${tx.session}回目 おみくじ結果`,
      color: getFortuneColor(tx.fortune),
      description: [
        `### 【${tx.fortune}】百籖 第${data['番号']}番`,
        `> ${data['漢詩']}`,
        '',
        data['現代語訳'],
      ].join('\n'),
      fields: [
        ...itemFields,
        { name: '👤 引いた人', value: `<@${userId}>`, inline: true },
        { name: '🔢 あなたの回数', value: `第${tx.session}回中 **${tx.userDrawOrder}回目**`, inline: true },
        { name: '📦 引いた箱の回数', value: `箱${tx.boxNumber}（${tx.boxDrawOrder}枚目 / 残り${tx.boxRemaining}枚）\n全体残り: ${tx.totalRemaining}/1000枚`, inline: true },
        {
          name: '🔗 出典・百籖リスト',
          value: `[📖 百籖リスト 第${data['番号']}番](${listUrl})｜[🏛️ 京都大学 底本](${data['底本リンク']})｜[🔍 kaucim.ai](${kaucimUrl})`,
          inline: false,
        },
        {
          name: '🌐 専用サイト（今回の結果）',
          value: `[第${tx.session}回目のあなたの結果を見る](${userResultUrl})`,
          inline: false,
        },
      ],
      footer: { text: `出典：${data['出典']}` },
      timestamp: tx.timestamp,
    }],
  };
}

// /omikuji status [session]（ユーザーの簡略結果表示）
export async function handleOmikujiStatus(interaction, sessionInput = null) {
  const db = getDb();
  if (!db) {
    return { content: '⚠️ データベースが未設定です。', flags: 64 };
  }

  const { id: userId, name: userName } = getUserInfo(interaction);

  let targetSession = sessionInput ? parseInt(sessionInput, 10) : null;
  if (!targetSession) {
    const stateDoc = await db.collection('omikuji_state').doc('global').get();
    targetSession = stateDoc.exists ? stateDoc.data().currentSession : 1;
  }

  const snap = await db.collection('omikuji_history')
    .where('userId', '==', userId)
    .where('session', '==', targetSession)
    .get();

  const records = snap.docs
    .map((d) => d.data())
    .sort((a, b) => (a.userDrawOrder || 0) - (b.userDrawOrder || 0));

  const userUrl = `${SITE_URL}/omikuji/user/${userId}/${targetSession}`;

  if (records.length === 0) {
    return {
      content: `第${targetSession}回目では、まだおみくじを引いていません。\n[サイトで確認する](${userUrl})`,
      flags: 64,
    };
  }

  const summary = records
    .slice(0, 20)
    .map((r) => `${r.userDrawOrder}回目: 箱${r.boxNumber} → **【${r.fortune}】第${r.number}番**`)
    .join('\n');

  const moreNote = records.length > 20 ? `\n…他 ${records.length - 20} 件` : '';

  return {
    embeds: [{
      title: `📋 ${userName} さんの結果（第${targetSession}回目）`,
      description: `${summary}${moreNote}`,
      color: 0x5865F2,
      fields: [
        { name: '合計', value: `${records.length} 回`, inline: true },
        { name: '🌐 サイトで詳しく見る', value: `[第${targetSession}回目の結果一覧](${userUrl})`, inline: false },
      ],
      timestamp: new Date().toISOString(),
    }],
    flags: 64,
  };
}
