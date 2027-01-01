import fs from 'fs';
import path from 'path';
import { getOmikujiState, drawOmikujiTx, getUserOmikujiHistory } from './services-firebase.js';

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
  } else if (subName === 'hiku') {
    const boxNum = subOpts.find((o) => o.name === 'box')?.value ?? null;
    data = await respondDeferred(res, interaction, () => handleOmikujiHiku(interaction, boxNum));
  } else {
    data = await buildOmikujiPanel();
  }

  return data;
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
  const state = await getOmikujiState();

  // DB未設定
  if (state.status === 'NO_DB') {
    return {
      content: '⚠️ データベースが未設定です。',
      flags: 64,
    };
  }

  // くじ箱がまだ作成されていない（サイトから初回リセット前）
  if (state.status === 'NOT_INITIALIZED') {
    return {
      embeds: [{
        title: '🎋 元三大師百籖和解 おみくじ',
        description: [
          'まだおみくじ箱が作成されていません。',
          '管理者サイト（`/omikuji/admin`）からリセットして新しい回を開始してください。',
        ].join('\n'),
        color: 0xFFA500,
        footer: { text: '出典：元三大師百籖和解（文化十年再刻）' },
        timestamp: new Date().toISOString(),
      }],
    };
  }

  const { currentSession: session, totalRemaining, boxes } = state;
  const isAllEmpty = totalRemaining === 0;

  // 各箱の残り表示（1〜5 / 6〜10 で改行して見やすく整形）
  const formatBox = (b) => `箱${b.boxNumber}: \`${b.remaining}/100\``;
  const row1 = boxes.slice(0, 5).map(formatBox).join('　');
  const row2 = boxes.slice(5, 10).map(formatBox).join('　');
  const boxLines = [row1, row2].filter(Boolean).join('\n') || 'なし';

  const fields = [];
  // SITE_URL 未設定時に Discord の URL バリデーションエラー(50035)になるのを防止
  if (SITE_URL) {
    fields.push({
      name: '🔗 関連リンク',
      value: `[📖 百籖リスト（1〜100番）](${SITE_URL}/omikuji/list)`,
      inline: false,
    });
  }

  return {
    embeds: [{
      title: `🎋 元三大師百籖和解 第${session}回目`,
      description: [
        isAllEmpty
          ? '⚠️ **すべての箱が空（0枚）になりました。** 管理者サイトからリセットしてください。'
          : [
              '1〜10番の箱があり、各箱に100枚（合計1000枚）のおみくじが入っています。',
              '引くごとに1枚ずつ減っていき、0枚になるとその箱は引けなくなります。',
              '下のボタンを押して箱番号を入力すると、**別メッセージ**で結果が届きます。',
            ].join('\n'),
        '',
        `**全体残り枚数**: \`${totalRemaining} / 1000 枚\``,
        `**各箱の残り**\n${boxLines}`,
      ].join('\n'),
      color: isAllEmpty ? 0x808080 : 0x2ECC71,
      fields,
      footer: { text: '出典：元三大師百籖和解（文化十年再刻）' },
      timestamp: new Date().toISOString(),
    }],
    components: [{
      type: 1,
      components: [{
        type: 2,
        custom_id: 'omikuji_open_modal',
        label: isAllEmpty ? 'くじ箱は空です' : '🎋 箱を選んでくじを引く',
        style: isAllEmpty ? 2 : 1,
        disabled: isAllEmpty,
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

  const { id: userId, name: userName } = getUserInfo(interaction);

  try {
    const txResult = await drawOmikujiTx(userId, userName, boxNumber);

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
  const userResultUrl = `${SITE_URL}/omikuji/user.html?userId=${userId}&session=${tx.session}`;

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
        { name: '🔢 あなたの回数', value: `第${tx.session}回中 **${tx.userDrawOrder}回目**`, inline: true },
        { name: '📦 引いた箱の回数', value: `箱${tx.boxNumber}（${tx.boxDrawOrder}枚目 / 残り${tx.boxRemaining}枚）\n全体残り: ${tx.totalRemaining}/1000枚`, inline: true },
        {
          name: '🌐 専用サイト（今回の結果）',
          value: `[第${tx.session}回目のあなたの結果を見る](${userResultUrl})`,
          inline: false,
        },
      ],
      footer: { text: `出典：${data['出典']}` },
    }],
  };
}

// /omikuji status [session]（ユーザーの簡略結果表示）
export async function handleOmikujiStatus(interaction, sessionInput = null) {
  const user = interaction.member?.user || interaction.user || {};
  const userId = user.id || '';
  const userName = user.global_name || user.username || 'ユーザー';

  if (!userId) {
    return {
      content: '⚠️ ユーザー情報を取得できませんでした。',
      flags: 64,
    };
  }

  const { status, session, records } = await getUserOmikujiHistory(userId, sessionInput);

  if (status === 'NO_DB') {
    return { content: '⚠️ データベースが未設定です。', flags: 64 };
  }
  if (status === 'INVALID_SESSION') {
    return { content: '⚠️ 回数は1以上の数字で指定してください。', flags: 64 };
  }

  const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '');
  const userUrl = siteUrl ? `${siteUrl}/omikuji/user/${userId}/${session}` : '';

  if (!records || records.length === 0) {
    return {
      content: userUrl
        ? `第${session}回目では、まだおみくじを引いていません。\n[サイトで確認する](${userUrl})`
        : `第${session}回目では、まだおみくじを引いていません。`,
      flags: 64,
    };
  }

  const summary = records
    .slice(0, 20)
    .map((r) => `${r.userDrawOrder}回目: 箱${r.boxNumber} → **【${r.fortune}】第${r.number}番**`)
    .join('\n');

  const moreNote = records.length > 20 ? `\n…他 ${records.length - 20} 件` : '';

  const fields = [
    { name: '合計', value: `${records.length} 回`, inline: true },
  ];

  if (userUrl) {
    fields.push({
      name: '🌐 サイトで詳しく見る',
      value: `[第${session}回目の結果一覧](${userUrl})`,
      inline: false,
    });
  }

  return {
    embeds: [{
      title: `📋 ${userName} さんの結果（第${session}回目）`,
      description: `${summary}${moreNote}`,
      color: 0x5865F2,
      fields,
      timestamp: new Date().toISOString(),
    }],
    flags: 64,
  };
}

const FORTUNE_ORDER = ['大吉', '中吉', '小吉', '吉', '末吉', '凶', '大凶'];

// 残りがある箱からランダムに1枚引く（競合で空になっていた場合は別の箱へ自動リトライ）
async function drawOmikujiRandomBox(userId, userName) {
  const state = await getOmikujiState();
  if (state.status === 'NO_DB' || state.status === 'NOT_INITIALIZED') {
    return state;
  }

  const available = (state.boxes || []).filter((b) => b.remaining > 0);
  if (available.length === 0) {
    return { status: 'ALL_EMPTY', session: state.currentSession };
  }

  // 空でない箱をランダム順に並び替え
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }

  for (const box of available) {
    const result = await drawOmikujiTx(userId, userName, box.boxNumber);
    if (result.status !== 'BOX_EMPTY') return result;
  }

  return { status: 'ALL_EMPTY', session: state.currentSession };
}

// 共通：クイックボタン行（1行最大5個まで）
function buildQuickButtons({ boxNumber = null, boxRemaining = 0, totalRemaining = 1, detailUrl = '', historyUrl = '' } = {}) {
  const buttons = [];

  if (boxNumber !== null) {
    buttons.push({
      type: 2,
      custom_id: `omikuji_quick_box_${boxNumber}`,
      label: `🎋 箱${boxNumber}をもう一度`,
      style: 1,
      disabled: boxRemaining <= 0,
    });
  }

  buttons.push({
    type: 2,
    custom_id: 'omikuji_quick_random',
    label: '🎲 ランダムで引く',
    style: 3,
    disabled: totalRemaining <= 0,
  });

  buttons.push({
    type: 2,
    custom_id: 'omikuji_open_modal',
    label: '🔢 箱を選ぶ',
    style: 2,
    disabled: totalRemaining <= 0,
  });

  if (detailUrl) {
    buttons.push({ type: 2, style: 5, label: '📖 詳細', url: detailUrl });
  } else if (historyUrl) {
    buttons.push({ type: 2, style: 5, label: '📜 履歴サイト', url: historyUrl });
  }

  return [{ type: 1, components: buttons.slice(0, 5) }];
}

// 共通：txResult エラーをメッセージに変換
function formatDrawError(tx, boxNumber) {
  switch (tx.status) {
    case 'NO_DB':
      return { content: '⚠️ データベースが未設定です。', flags: 64 };
    case 'INVALID_BOX':
      return { content: '⚠️ 箱の番号は **1〜10** の数字で指定してください。', flags: 64 };
    case 'USER_BLOCKED':
      return { content: '⚠️ 現在あなたはおみくじを引けないように制限されています。', flags: 64 };
    case 'NOT_INITIALIZED':
      return { content: '⚠️ くじ箱がまだ作成されていません。管理画面サイトからリセットしてください。', flags: 64 };
    case 'BOX_NOT_FOUND':
      return { content: `⚠️ 第${tx.session}回目の箱 ${boxNumber} が見つかりませんでした。`, flags: 64 };
    case 'BOX_EMPTY':
      return { content: `⚠️ 第${tx.session}回目の **箱${tx.boxNumber}** はもう空（0枚）です。`, flags: 64 };
    case 'ALL_EMPTY':
      return { content: `⚠️ 第${tx.session}回目のくじ箱はすべて空（0枚）です。管理画面からリセットしてください。`, flags: 64 };
    default:
      return { content: '⚠️ おみくじの取得中にエラーが発生しました。', flags: 64 };
  }
}

// /omikuji hiku [box]（簡易版 Embed + ワンタップボタン）
export async function handleOmikujiHiku(interaction, rawBoxNumber = null) {
  const user = interaction.member?.user || interaction.user || {};
  const userId = user.id || '';
  const userName = user.global_name || user.username || 'ユーザー';

  if (!userId) {
    return { content: '⚠️ ユーザー情報を取得できませんでした。', flags: 64 };
  }

  const hasBox = rawBoxNumber !== null && rawBoxNumber !== undefined && String(rawBoxNumber).trim() !== '';

  let tx;
  try {
    tx = hasBox
      ? await drawOmikujiTx(userId, userName, rawBoxNumber)
      : await drawOmikujiRandomBox(userId, userName);
  } catch (err) {
    console.error('handleOmikujiHiku error:', err);
    return { content: `⚠️ おみくじの取得中にエラーが発生しました: ${err.message}`, flags: 64 };
  }

  if (tx.status !== 'SUCCESS') {
    const errPayload = formatDrawError(tx, rawBoxNumber);
    // 1箱だけ空の場合はそのまま別の箱を引けるようにボタンも添付
    if (tx.status === 'BOX_EMPTY') {
      errPayload.components = buildQuickButtons({ totalRemaining: 1 });
    }
    return errPayload;
  }

  const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '');
  const detailUrl = siteUrl ? `${siteUrl}/omikuji/list?num=${tx.number}` : '';

  return {
    embeds: [{
      color: getFortuneColor(tx.fortune),
      description: [
        `第${tx.session}回目 <@${userId}>さんが**${tx.userDrawOrder}回目**のおみくじを箱${tx.boxNumber}から引きました！`,
        `### 【${tx.fortune}】百籤 第${tx.number}番`,
      ].join('\n'),
    }],
    components: buildQuickButtons({
      boxNumber: tx.boxNumber,
      boxRemaining: tx.boxRemaining,
      totalRemaining: tx.totalRemaining,
      detailUrl,
    }),
  };
}
