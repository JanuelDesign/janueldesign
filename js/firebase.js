// Carga Firebase desde el CDN oficial solo cuando se necesita.
// Si falla (sin internet, bloqueador, etc.) la web sigue funcionando con los valores por defecto.
import { firebaseConfig } from "./config.js";

const V = "10.12.4";
const CDN = (m) => `https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`;
let core, authP, storageP;

export function fb() {
  return core ||= (async () => {
    const [{ initializeApp }, fs] = await Promise.all([import(CDN("app")), import(CDN("firestore"))]);
    const app = initializeApp(firebaseConfig);
    return { app, fs, db: fs.getFirestore(app) };
  })();
}

export function fbAuth() {
  return authP ||= (async () => {
    const { app } = await fb();
    const a = await import(CDN("auth"));
    return { ...a, auth: a.getAuth(app) };
  })();
}

export function fbStorage() {
  return storageP ||= (async () => {
    const { app } = await fb();
    const s = await import(CDN("storage"));
    return { ...s, storage: s.getStorage(app) };
  })();
}

// Lee config/<id> y la mezcla con el valor por defecto
export async function leerConfig(id, porDefecto) {
  try {
    const { fs, db } = await Promise.race([fb(), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 6000))]);
    const snap = await Promise.race([
      fs.getDoc(fs.doc(db, "config", id)),
      new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 4000))
    ]);
    return snap.exists() ? { ...porDefecto, ...snap.data() } : porDefecto;
  } catch (e) {
    return porDefecto;
  }
}

export const money = (n) => "$" + Math.round(n || 0).toLocaleString("en-US");
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
