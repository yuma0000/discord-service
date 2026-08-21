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

// プログラムの保存
export async function saveNakoScript(userId, name, code) {
  const db = getDb();
  if (!db) return null;
  const docRef = db.collection("nako_scripts").doc();
  const data = {
    id: docRef.id,
    userId,
    name: name.slice(0, 50),
    code,
    createdAt: new Date().toISOString()
  };
  await docRef.set(data);
  return data;
}

// ★ 一覧の取得 (最新20件)
export async function getNakoScripts(limitCount = 20) {
  const db = getDb();
  if (!db) return [];
  try {
    const snapshot = await db.collection("nako_scripts")
      .orderBy("createdAt", "desc")
      .limit(limitCount)
      .get();
    return snapshot.docs.map(doc => doc.data());
  } catch (e) {
    console.error("getNakoScripts error:", e);
    return [];
  }
}

// ID指定で1件取得
export async function getNakoScriptById(id) {
  const db = getDb();
  if (!db) return null;
  try {
    const doc = await db.collection("nako_scripts").doc(id).get();
    return doc.exists ? doc.data() : null;
  } catch (e) {
    console.error("getNakoScriptById error:", e);
    return null;
  }
}

// --- オートコンプリート用プログラム検索関数 ---
export async function searchNakoScripts(queryStr = '') {
  const scripts = await getNakoScripts(25);
  
  // キーワード未入力時は最新の10件をそのまま返す
  if (!queryStr || !queryStr.trim()) {
    return scripts.slice(0, 10);
  }

  // キーワード(タイトルまたはコード内容)で部分一致検索
  const lowerQuery = queryStr.toLowerCase();
  return scripts.filter(s =>
    (s.name && s.name.toLowerCase().includes(lowerQuery)) ||
    (s.code && s.code.toLowerCase().includes(lowerQuery))
  ).slice(0, 10);
}
