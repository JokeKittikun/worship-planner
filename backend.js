// ส่วนที่คุยกับ Firebase ทั้งหมดอยู่ในไฟล์นี้
import config from './config.js';
const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
// โฟลเดอร์ที่เว็บอยู่ เช่น /worship-planner/ ใช้ทำที่อยู่แบบ /worship-planner/bc2027
export const root = new URL('.', import.meta.url).pathname;
export const ready = Boolean(config.apiKey && config.projectId);

let auth, db, A, F;
export async function init(onUser) {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${V}firebase-${m}.js`)));
  A = a; F = f;
  const fb = app.initializeApp(config);
  auth = A.getAuth(fb);
  auth.languageCode = 'th';
  // เก็บสำเนาไว้ในเครื่อง เปิดดูได้แม้เน็ตที่ค่ายหลุด
  try {
    db = F.initializeFirestore(fb, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch { db = F.getFirestore(fb); }
  A.onAuthStateChanged(auth, u => onUser(u && { email: (u.email || '').toLowerCase(), name: u.displayName || '', photo: (u.photoURL || '').replace(/=s\d+-c$/, '=s192-c') }));
}
export function login() {
  const p = new A.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return A.signInWithPopup(auth, p);
}
export async function logout() {
  await A.signOut(auth);
  // ลบสำเนาในเครื่องเมื่อออกจากระบบ
  try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch { /* มีแท็บอื่นเปิดอยู่ */ }
  location.reload();
}
const read = d => { const x = d.data({ serverTimestamps: 'estimate' }); if (x.at?.toMillis) x.at = x.at.toMillis(); return { ...x, id: d.id }; };
export const watch = (path, cb, err) => F.onSnapshot(F.collection(db, path), s => cb(s.docs.map(read)), err);
// อ่านจากเซิร์ฟเวอร์เท่านั้น ใช้ตอนสำรองข้อมูล เพื่อให้ได้ข้อมูลครบและล่าสุด
export const list = async path => (await F.getDocsFromServer(F.collection(db, path))).docs.map(read);
export const watchDoc = (path, cb, err) => F.onSnapshot(F.doc(db, path), d => cb(d.exists() ? read(d) : null, d.metadata.fromCache), err);

// ops: { type: 'set' | 'update' | 'delete', path, data }  ค่า undefined ใน update หมายถึงลบช่องนั้น
export function commit(ops, by) {
  const b = F.writeBatch(db);
  for (const o of ops) {
    const ref = F.doc(db, o.path);
    if (o.type === 'delete') { b.delete(ref); continue; }
    const data = { by, at: F.serverTimestamp() };
    for (const k in o.data) {
      if (o.data[k] !== undefined) data[k] = o.data[k];
      else if (o.type === 'update') data[k] = F.deleteField();
    }
    b[o.type](ref, data);
  }
  return b.commit();
}
