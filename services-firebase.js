import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { FIREBASE_CREDENTIALS } from './config.js';

if (!getApps().length) {
  const credJson = JSON.parse(FIREBASE_CREDENTIALS || '{}');

  if (!credJson.project_id) {
    throw new Error("FIREBASE_CREDENTIALS JSON 内に 'project_id' キーが見つかりません。");
  }
  else {
    initializeApp({
      credential: cert(credJson),
    });
  }
}

export const db = getFirestore();

export async function saveProfile(userId, intro) {
  const docRef = db.collection("profiles").doc(userId);
  await docRef.set({ intro }, { merge: true });
}

export async function loadProfile(userId) {
  const docRef = db.collection("profiles").doc(userId);
  const doc = await docRef.get();
  if (!doc.exists) return null;
  return doc.data().intro;
}

export async function handleDiscordCollections(message, documentName, notMess, addMess, delMess) {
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
