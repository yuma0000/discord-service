import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { FIREBASE_CREDENTIALS } from './config.js';

let dbInstance = null;

function getDb() {
  if (dbInstance) return dbInstance;
  if (getApps().length) {
    dbInstance = getFirestore();
    return dbInstance;
  }

  try {
    const raw = FIREBASE_CREDENTIALS || '{}';
    let credJson = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (typeof credJson === 'string') credJson = JSON.parse(credJson);

    if (credJson.private_key) {
      credJson.private_key = credJson.private_key
        .replace(/\\n/g, '\n')
        .replace(/\r\n/g, '\n');
     }

    // 切り分け用ログ（秘密鍵の中身は出さない）
    console.log('Firebase auth check:', {
      project_id: credJson.project_id,
      client_email: credJson.client_email,
      private_key_id: credJson.private_key_id,
      hasBegin: credJson.private_key?.includes('BEGIN PRIVATE KEY'),
      hasEnd: credJson.private_key?.includes('END PRIVATE KEY'),
      newlineCount: (credJson.private_key?.match(/\n/g) || []).length,
    });
    
    if (credJson && credJson.project_id) {
      if (credJson.private_key) {
        credJson.private_key = credJson.private_key.replace(/\\n/g, '\n');
      }
      initializeApp({
        credential: cert(credJson),
      });
      console.log("🔥 Firebase 初期化完了");
      dbInstance = getFirestore();
      return dbInstance;
    } else {
      console.warn("⚠️ FIREBASE_CREDENTIALS が設定されていないため Firebase はスキップされます。");
    }
  } catch (err) {
    console.error("Firebase 初期化エラー:", err.message);
  }

  return null;
}

// プロフィール保存
export async function saveProfile(userId, intro) {
  const db = getDb();
  if (!db) return;
  const docRef = db.collection("profiles").doc(userId);
  await docRef.set({ intro }, { merge: true });
}

// プロフィール読み込み
export async function loadProfile(userId) {
  const db = getDb();
  if (!db) return null;
  const docRef = db.collection("profiles").doc(userId);
  const doc = await docRef.get();
  if (!doc.exists) return null;
  return doc.data().intro;
}

// コレクション追加・削除・取得処理
export async function handleDiscordCollections(message, documentName, notMess, addMess, delMess) {
  const db = getDb();
  if (!db) return "Firebase 設定が無効のため利用できません。";

  try {
    const docRef = db.collection("discord_collections").doc(documentName);
    const doc = await docRef.get();
    const data = doc.exists ? doc.data() : {};

    if (!message) {
      const values = Object.values(data);
      return values.length === 0 ? notMess : values[Math.floor(Math.random() * values.length)];
    } else {
      let targetKey = null;
      for (const [k, v] of Object.entries(data)) {
        if (v === message) {
          targetKey = k;
          break;
        }
      }

      if (targetKey) {
        await docRef.update({ [targetKey]: FieldValue.delete() });
        return delMess;
      } else {
        const key = new Date().toISOString().replace(/[-:T.]/g, "").slice(0, 17);
        await docRef.set({ [key]: message }, { merge: true });
        return addMess;
      }
    }
  } catch (error) {
    console.error("Firestore Error:", error);
    return "エラーが発生いたしました。";
  }
}

// --- 3. なでしこプログラムの保存・取得・検索関数 ---

// 名前指定で保存
export async function saveNakoScriptByName(userId, name, code) {
  const db = getDb();
  if (!db) return null;
  const cleanName = name.trim();
  const docRef = db.collection("nako_scripts").doc(cleanName);
  const data = {
    id: cleanName,
    name: cleanName,
    code: code.trim(),
    userId,
    createdAt: new Date().toISOString()
  };
  await docRef.set(data, { merge: true });
  return data;
}

// 名前指定で取得
export async function getNakoScriptByName(name) {
  const db = getDb();
  if (!db) return null;
  try {
    const cleanName = name.trim();
    const doc = await db.collection("nako_scripts").doc(cleanName).get();
    if (doc.exists) return doc.data();

    // 完全一致検索フォールバック
    const snapshot = await db.collection("nako_scripts")
      .where("name", "==", cleanName)
      .limit(1)
      .get();
    return snapshot.empty ? null : snapshot.docs[0].data();
  } catch (e) {
    console.error("getNakoScriptByName error:", e);
    return null;
  }
}

// オートコンプリート用名前検索
export async function searchNakoScriptNames(queryStr = '') {
  const db = getDb();
  if (!db) return [];
  try {
    const snapshot = await db.collection("nako_scripts")
      .orderBy("createdAt", "desc")
      .limit(25)
      .get();
    const scripts = snapshot.docs.map(doc => doc.data());

    if (!queryStr || !queryStr.trim()) {
      return scripts.slice(0, 10);
    }

    const lowerQuery = queryStr.toLowerCase();
    return scripts.filter(s =>
      s.name && s.name.toLowerCase().includes(lowerQuery)
    ).slice(0, 10);
  } catch (e) {
    console.error("searchNakoScriptNames error:", e);
    return [];
  }
}

// ============================================================================
// 4. おみくじ管理（10箱 × 100枚 = 1000枚 / guild_id 制限なし）
// ============================================================================

// 1箱（100枚）の運勢配分
const OMIKUJI_FORTUNE_QUOTA = [
  { name: '大吉', count: 5 },
  { name: '中吉', count: 10 },
  { name: '小吉', count: 18 },
  { name: '吉',   count: 30 },
  { name: '末吉', count: 16 },
  { name: '凶',   count: 20 },
  { name: '大凶', count: 1 },
];

// Fisher-Yates シャッフル
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 1箱100枚のくじプール生成（1〜100番重複なし＋指定配分の運勢をランダム割当）
function createOmikujiBoxPool() {
  const numbers = shuffleArray(Array.from({ length: 100 }, (_, i) => i + 1));
  const fortunes = shuffleArray(
    OMIKUJI_FORTUNE_QUOTA.flatMap((q) => Array.from({ length: q.count }, () => q.name))
  );
  return numbers.map((number, idx) => ({
    number,
    fortune: fortunes[idx],
  }));
}

/**
 * 現在のセッションと各箱の残り枚数を取得（/omikuji panel 用）
 */
export async function getOmikujiState() {
  const db = getDb();
  if (!db) return { status: 'NO_DB' };

  const stateDoc = await db.collection('omikuji_state').doc('global').get();
  if (!stateDoc.exists || !stateDoc.data().currentSession) {
    return { status: 'NOT_INITIALIZED', currentSession: 0, totalRemaining: 0, totalDrawn: 0, boxes: [] };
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
      remaining: Array.isArray(d.data().pool) ? d.data().pool.length : 0,
      drawn: d.data().drawnCount || 0,
    }))
    .sort((a, b) => a.boxNumber - b.boxNumber);

  const totalRemaining = boxes.reduce((sum, b) => sum + b.remaining, 0);

  return {
    status: 'OK',
    currentSession: session,
    totalRemaining,
    totalDrawn: state.totalDrawn || 0,
    lastResetAt: state.lastResetAt || null,
    boxes,
  };
}

/**
 * 指定された箱（1〜10）からおみくじを1枚引く（トランザクション）
 */
export async function drawOmikujiTx(userId, userName, boxNumber) {
  const db = getDb();
  if (!db) return { status: 'NO_DB' };

  const uid = String(userId);
  const bNum = parseInt(boxNumber, 10);
  if (isNaN(bNum) || bNum < 1 || bNum > 10) {
    return { status: 'INVALID_BOX' };
  }

  return await db.runTransaction(async (t) => {
    const userRef = db.collection('omikuji_users').doc(uid);
    const stateRef = db.collection('omikuji_state').doc('global');

    // 先に読取（Firestore トランザクションは全 read を write より前に実行する）
    const [userDoc, stateDoc] = await Promise.all([
      t.get(userRef),
      t.get(stateRef),
    ]);

    if (userDoc.exists && userDoc.data().isBlocked === true) {
      return { status: 'USER_BLOCKED' };
    }

    if (!stateDoc.exists || !stateDoc.data().currentSession) {
      return { status: 'NOT_INITIALIZED' };
    }

    const state = stateDoc.data();
    const session = state.currentSession;

    const boxRef = db.collection('omikuji_sessions')
      .doc(`session_${session}`)
      .collection('boxes')
      .doc(String(bNum));

    const userHistQuery = db.collection('omikuji_history')
      .where('userId', '==', uid)
      .where('session', '==', session);

    const [boxDoc, userHistSnap] = await Promise.all([
      t.get(boxRef),
      t.get(userHistQuery),
    ]);

    if (!boxDoc.exists) {
      return { status: 'BOX_NOT_FOUND', session, boxNumber: bNum };
    }

    const boxData = boxDoc.data();
    const pool = Array.isArray(boxData.pool) ? [...boxData.pool] : [];
    if (pool.length === 0) {
      return { status: 'BOX_EMPTY', session, boxNumber: bNum };
    }

    // 先頭から1枚取り出す（箱作成時にシャッフル済み）
    const slip = pool.shift(); // { number, fortune }
    const newBoxDrawnCount = (boxData.drawnCount || 0) + 1;
    const newBoxRemaining = pool.length;
    const newTotalDrawn = (state.totalDrawn || 0) + 1;
    const newTotalRemaining = Math.max(0, (state.totalRemaining ?? 1000) - 1);
    const userDrawOrder = userHistSnap.size + 1;
    const now = new Date().toISOString();

    const historyRef = db.collection('omikuji_history').doc();

    // ここから write
    t.set(historyRef, {
      number: slip.number,
      fortune: slip.fortune,
      timestamp: now,
      session,
      boxNumber: bNum,
      userId: uid,
      userName: userName || 'ユーザー',
      boxDrawOrder: newBoxDrawnCount,
      userDrawOrder,
      boxRemaining: newBoxRemaining,
      totalRemaining: newTotalRemaining,
      isBlockedAtDraw: false,
    });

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
      boxNumber: bNum,
      number: slip.number,
      fortune: slip.fortune,
      boxDrawOrder: newBoxDrawnCount,
      userDrawOrder,
      boxRemaining: newBoxRemaining,
      totalRemaining: newTotalRemaining,
      timestamp: now,
    };
  });
}

/**
 * ユーザーのくじ履歴を取得（/omikuji status と /api/omikuji/history 用）
 * session に数値指定 → その回のみ / 'all' → 全回 / 省略 → 最新回
 */
export async function getUserOmikujiHistory(userId, session = null) {
  const db = getDb();
  if (!db) return { status: 'NO_DB', session: null, records: [] };

  const uid = String(userId);
  let targetSession = session;

  if (targetSession === null || targetSession === undefined || targetSession === '') {
    const stateDoc = await db.collection('omikuji_state').doc('global').get();
    targetSession = stateDoc.exists && stateDoc.data().currentSession
      ? stateDoc.data().currentSession
      : 1;
  }

  let snap;
  if (targetSession === 'all') {
    snap = await db.collection('omikuji_history')
      .where('userId', '==', uid)
      .get();
    const records = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
    return { status: 'OK', session: 'all', records };
  }

  const sessionNum = parseInt(targetSession, 10);
  if (isNaN(sessionNum) || sessionNum < 1) {
    return { status: 'INVALID_SESSION', session: targetSession, records: [] };
  }

  // 複合インデックス不要のクエリ（並べ替えはJS側で実施）
  snap = await db.collection('omikuji_history')
    .where('userId', '==', uid)
    .where('session', '==', sessionNum)
    .get();

  const records = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.userDrawOrder || 0) - (b.userDrawOrder || 0));

  return { status: 'OK', session: sessionNum, records };
}

/**
 * 管理者用：全体のくじ状態＋ブロック中ユーザー一覧を取得
 */
export async function getOmikujiAdminStatus() {
  const db = getDb();
  if (!db) return null;

  const stateInfo = await getOmikujiState();
  const blockedSnap = await db.collection('omikuji_users')
    .where('isBlocked', '==', true)
    .get();
  const blockedUsers = blockedSnap.docs.map((d) => ({ userId: d.id, ...d.data() }));

  return {
    currentSession: stateInfo.currentSession,
    totalRemaining: stateInfo.totalRemaining,
    totalDrawn: stateInfo.totalDrawn,
    lastResetAt: stateInfo.lastResetAt || null,
    boxes: stateInfo.boxes,
    blockedUsers,
  };
}

/**
 * 管理者用：新しい回を作成（10箱 × 100枚 = 1000枚生成、過去回は保持）
 */
export async function resetOmikujiSession() {
  const db = getDb();
  if (!db) throw new Error('Firebase未設定');

  const stateRef = db.collection('omikuji_state').doc('global');
  const stateDoc = await stateRef.get();
  const nextSession = stateDoc.exists ? (stateDoc.data().currentSession || 0) + 1 : 1;
  const now = new Date().toISOString();

  const batch = db.batch();
  const sessionRef = db.collection('omikuji_sessions').doc(`session_${nextSession}`);

  batch.set(sessionRef, {
    session: nextSession,
    createdAt: now,
    totalSlips: 1000,
  });

  for (let boxNum = 1; boxNum <= 10; boxNum++) {
    const boxRef = sessionRef.collection('boxes').doc(String(boxNum));
    batch.set(boxRef, {
      boxNumber: boxNum,
      pool: createOmikujiBoxPool(),
      drawnCount: 0,
    });
  }

  batch.set(stateRef, {
    currentSession: nextSession,
    totalDrawn: 0,
    totalRemaining: 1000,
    lastResetAt: now,
  });

  await batch.commit();
  return { session: nextSession, createdAt: now, totalSlips: 1000 };
}

/**
 * 管理者用：ユーザーのくじ引き制限フラグを更新
 */
export async function setOmikujiUserBlocked(userId, isBlocked) {
  const db = getDb();
  if (!db) throw new Error('Firebase未設定');

  const uid = String(userId).trim();
  const blocked = Boolean(isBlocked);
  await db.collection('omikuji_users').doc(uid).set(
    {
      isBlocked: blocked,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return { userId: uid, isBlocked: blocked };
}
