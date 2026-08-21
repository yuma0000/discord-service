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
