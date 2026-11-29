// Tout koneksyon ak Firebase pase isit la. Sekirite a li menm nan firebase/firestore.rules.
import { initializeApp } from "firebase/app";
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  updateProfile, sendPasswordResetEmail, signOut as fbSignOut, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
} from "firebase/auth";
import {
  getFirestore, connectFirestoreEmulator, doc, collection, query, where, orderBy, onSnapshot, getDoc, getDocs, setDoc,
  runTransaction, writeBatch, serverTimestamp, increment, Timestamp,
} from "firebase/firestore";
import { FIREBASE_CONFIG } from "../config.js";
import { cleanBanners } from "../lib/banners.js";
import {
  UserError, STATUS, DEFAULT_PAYMENTS, AUTO_COVER_ID, cleanAccount, cleanPhotos, cleanSecret, cleanOrderInput, cleanPayments, cleanDepositAmount,
  isBuyable, refKeyFor, sortNewest,
} from "../lib/shared.js";

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);

// Pou tès lokal yo: VITE_EMULATOR=1 npm run dev
if (import.meta.env.VITE_EMULATOR) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8086);
}

const TAKEN = "Yon lòt moun fenk rezève kont sa a. Chwazi yon lòt kont.";
const WALLET = { id: "wallet", name: "Balans Wallet" };

// Timestamp Firebase → milisgond, pou paj yo pa bezwen konnen Firebase
function plain(snap) {
  const out = { id: snap.id };
  for (const [k, v] of Object.entries(snap.data())) out[k] = v instanceof Timestamp ? v.toMillis() : v;
  return out;
}

function friendly(err) {
  if (err instanceof UserError) return err;
  const code = err?.code || "";
  const map = {
    "auth/invalid-credential": "Imel oswa modpas la pa bon.",
    "auth/wrong-password": "Modpas la pa bon.",
    "auth/user-not-found": "Pa gen kont ak imel sa a.",
    "auth/email-already-in-use": "Imel sa a deja gen yon kont. Konekte pito.",
    "auth/weak-password": "Modpas la twò kout (6 karaktè omwen).",
    "auth/invalid-email": "Imel la pa bon.",
    "auth/too-many-requests": "Twòp esè. Tann kèk minit epi eseye ankò.",
    "auth/network-request-failed": "Pa gen koneksyon entènèt.",
    "auth/popup-closed-by-user": "Ou fèmen fenèt Google la.",
    "auth/cancelled-popup-request": "Ou fèmen fenèt Google la.",
    "auth/operation-not-allowed": "Koneksyon sa a poko aktive. Kontakte sipò a.",
    "auth/unauthorized-domain": "Sit sa a poko otorize pou koneksyon Google. Kontakte sipò a.",
    "permission-denied": "Ou pa gen dwa fè operasyon sa a.",
    "resource-exhausted": "Sit la twò chaje kounye a. Eseye ankò pita.",
    unavailable: "Pa gen koneksyon entènèt.",
  };
  return new UserError(map[code] || err?.message || "Gen yon erè. Eseye ankò.");
}

async function wrap(fn) {
  try {
    return await fn();
  } catch (err) {
    throw friendly(err);
  }
}

const watchDoc = (ref, cb, onError) =>
  onSnapshot(ref, (s) => cb(s.exists() ? plain(s) : null), (e) => onError?.(friendly(e)));
const watchList = (q, cb, onError) =>
  onSnapshot(q, (s) => cb(sortNewest(s.docs.map(plain))), (e) => onError?.(friendly(e)));

/* ---------------- Kont itilizatè ---------------- */

// Chak kliyan gen yon dokiman users/{uid} pou balans Wallet li
async function ensureProfile(u) {
  const ref = doc(db, "users", u.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      email: u.email || "",
      name: (u.displayName || u.email?.split("@")[0] || "").slice(0, 40),
      balance: 0,
      createdAt: serverTimestamp(),
    });
  }
}

export function onUser(cb) {
  return onAuthStateChanged(auth, async (u) => {
    if (!u) return cb(null);
    let isAdmin = false;
    try {
      const [adminSnap] = await Promise.all([getDoc(doc(db, "admins", u.uid)), ensureProfile(u)]);
      isAdmin = adminSnap.exists();
    } catch {
      isAdmin = false;
    }
    cb({ uid: u.uid, email: u.email, name: u.displayName || u.email?.split("@")[0] || "", isAdmin });
  });
}

export const watchProfile = (uid, cb, onError) => watchDoc(doc(db, "users", uid), cb, onError);

export const signIn = (email, password) => wrap(() => signInWithEmailAndPassword(auth, email.trim(), password));

export const signUp = (name, email, password) =>
  wrap(async () => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim().slice(0, 40) });
  });

export const signInWithGoogle = () =>
  wrap(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      // Kèk telefòn bloke fenèt popup yo: n ap ouvri Google nan menm paj la
      if (err?.code === "auth/popup-blocked" || err?.code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw err;
    }
  });

export const resetPassword = (email) => wrap(() => sendPasswordResetEmail(auth, email.trim()));

export const signOut = () => fbSignOut(auth);

/* ---------------- Kont Free Fire (piblik) ---------------- */

// Kont disponib yo + kont rezève ki gen tan ekspire (kliyan an pa t peye nan 30 minit)
export function watchListedAccounts(cb, onError) {
  const q = query(collection(db, "accounts"), where("status", "in", [STATUS.available, STATUS.reserved]));
  return watchList(q, (list) => cb(list.filter((a) => isBuyable(a))), onError);
}

export const watchAccount = (id, cb, onError) => watchDoc(doc(db, "accounts", id), cb, onError);

// Tout foto yon kont, nan lòd admin nan te mete yo
const photosOf = (accountId) => collection(db, "accountPhotos", accountId, "photos");
const photoList = (snap) => snap.docs.map((d) => ({ id: d.id, image: d.data().image, order: d.data().order }));

export function watchAccountPhotos(accountId, cb, onError) {
  return onSnapshot(query(photosOf(accountId), orderBy("order")), (s) => cb(photoList(s)), (e) => onError?.(friendly(e)));
}

export const getAccountPhotos = (accountId) =>
  wrap(async () => photoList(await getDocs(query(photosOf(accountId), orderBy("order")))));

// Afich bànyè yo: null si admin nan poko chanje yo (sit la montre afich pa defo yo)
export function watchBanners(cb) {
  return onSnapshot(
    doc(db, "config", "banners"),
    (s) => cb(s.exists() ? s.data().items || [] : null),
    () => cb(null),
  );
}

export const saveBanners = (items) =>
  wrap(() => setDoc(doc(db, "config", "banners"), { items: cleanBanners(items), updatedAt: serverTimestamp() }));

export function watchPayments(cb) {
  return onSnapshot(
    doc(db, "config", "payments"),
    (s) => cb(s.exists() ? s.data().methods || [] : DEFAULT_PAYMENTS),
    () => cb(DEFAULT_PAYMENTS),
  );
}

/* ---------------- Acha: rezève, peye, anile ---------------- */

function requireUser() {
  const user = auth.currentUser;
  if (!user) throw new UserError("Konekte anvan w achte.");
  return user;
}

// Etap 1: kont lan rezève pou kliyan an pandan 30 minit. Retounen ID kòmand lan.
export const reserveAccount = (accountId) =>
  wrap(async () => {
    const user = requireUser();
    const accRef = doc(db, "accounts", accountId);
    const orderRef = doc(collection(db, "orders"));
    try {
      return await runTransaction(db, async (tx) => {
        const snap = await tx.get(accRef);
        if (!snap.exists()) throw new UserError("Kont sa a pa egziste ankò.");
        const acc = plain(snap);
        // Kliyan an deja rezève l: kontinye ak menm kòmand lan
        if (acc.status === STATUS.reserved && acc.reservedBy === user.uid && !isBuyable(acc)) return acc.orderId;
        if (!isBuyable(acc)) throw new UserError(TAKEN);
        const image = acc.images?.[0] || "";
        tx.set(orderRef, {
          uid: user.uid,
          email: user.email || "",
          accountId,
          accountTitle: acc.title,
          accountImage: image.length <= 2048 ? image : "",
          price: acc.price,
          status: "awaiting_payment",
          createdAt: serverTimestamp(),
        });
        tx.update(accRef, { status: STATUS.reserved, reservedBy: user.uid, orderId: orderRef.id, reservedAt: serverTimestamp() });
        return orderRef.id;
      });
    } catch (err) {
      // 2 moun klike an menm tan: règ yo refize dezyèm nan
      if (err?.code === "permission-denied") throw new UserError(TAKEN);
      throw err;
    }
  });

export const watchOrder = (id, cb, onError) => watchDoc(doc(db, "orders", id), cb, onError);

async function paymentMethod(methodId) {
  const snap = await getDoc(doc(db, "config", "payments"));
  const methods = snap.exists() ? snap.data().methods || [] : DEFAULT_PAYMENTS;
  const method = methods.find((m) => m.id === methodId && m.active !== false);
  if (!method) throw new UserError("Chwazi yon mwayen peman.");
  return method;
}

const EXPIRED = "Tan rezèvasyon an fini e yon lòt moun pran kont lan. Chwazi yon lòt kont.";
const USED_REF = "ID tranzaksyon sa a deja itilize. Tcheke l epi eseye ankò.";

// Etap 2a: peye ak MonCash/NatCash… (ID tranzaksyon + foto prèv obligatwa)
export const payOrder = ({ orderId, methodId, reference, senderPhone, proof }) =>
  wrap(async () => {
    const user = requireUser();
    const clean = cleanOrderInput({ reference, senderPhone });
    if (!proof) throw new UserError("Ajoute foto ekran peman an.");
    const method = await paymentMethod(methodId);
    const refKey = refKeyFor(method.id, clean.reference);
    const orderRef = doc(db, "orders", orderId);
    const order = await getDoc(orderRef);
    if (!order.exists() || order.data().status !== "awaiting_payment") throw new UserError("Kòmand sa a pa ka peye ankò.");
    const acc = await getDoc(doc(db, "accounts", order.data().accountId));
    if (acc.data()?.orderId !== orderId || acc.data()?.status !== STATUS.reserved) throw new UserError(EXPIRED);

    const b = writeBatch(db);
    b.set(doc(db, "refs", refKey), { uid: user.uid, at: serverTimestamp() });
    b.set(doc(db, "orderProofs", orderId), { uid: user.uid, image: proof });
    b.update(orderRef, {
      status: "pending", methodId: method.id, methodName: method.name.slice(0, 40),
      reference: clean.reference, senderPhone: clean.senderPhone, refKey, paidAt: serverTimestamp(),
    });
    b.update(acc.ref, { status: STATUS.pending });
    try {
      await b.commit();
    } catch (err) {
      if (err?.code === "permission-denied") {
        // Si kont lan toujou rezève pou kòmand sa a, se ID tranzaksyon an ki te deja itilize
        const now = (await getDoc(acc.ref)).data();
        const stillMine = now?.orderId === orderId && now?.status === STATUS.reserved;
        throw new UserError(stillMine ? USED_REF : EXPIRED);
      }
      throw err;
    }
  });

// Etap 2b: peye ak balans Wallet la
export const payWithWallet = (orderId) =>
  wrap(async () => {
    const user = requireUser();
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, "orders", orderId);
      const userRef = doc(db, "users", user.uid);
      const order = await tx.get(orderRef);
      if (!order.exists() || order.data().status !== "awaiting_payment") throw new UserError("Kòmand sa a pa ka peye ankò.");
      const accRef = doc(db, "accounts", order.data().accountId);
      const [acc, profile] = await Promise.all([tx.get(accRef), tx.get(userRef)]);
      if (acc.data()?.orderId !== orderId || acc.data()?.status !== STATUS.reserved) throw new UserError(EXPIRED);
      const balance = profile.data()?.balance || 0;
      const price = order.data().price;
      if (balance < price) throw new UserError("Balans ou pa ase. Mete kòb sou Wallet ou anvan.");
      tx.update(userRef, { balance: balance - price, lastOrderId: orderId });
      tx.update(orderRef, { status: "pending", methodId: WALLET.id, methodName: WALLET.name, paidAt: serverTimestamp() });
      tx.update(accRef, { status: STATUS.pending });
    });
  });

export function watchMyOrders(uid, cb, onError) {
  return watchList(query(collection(db, "orders"), where("uid", "==", uid)), cb, onError);
}

// Kliyan an anile yon kòmand li poko peye
export const cancelOrder = (orderId) =>
  wrap(async () => {
    const orderRef = doc(db, "orders", orderId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists() || snap.data().status !== "awaiting_payment") throw new UserError("Ou pa ka anile kòmand sa a ankò.");
      const accRef = doc(db, "accounts", snap.data().accountId);
      const acc = await tx.get(accRef);
      tx.update(orderRef, { status: "cancelled", cancelledAt: serverTimestamp() });
      if (acc.data()?.orderId === orderId && acc.data()?.status === STATUS.reserved) {
        tx.update(accRef, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
      }
    });
  });

/* ---------------- Wallet ---------------- */

export const requestDeposit = ({ amount, methodId, reference, senderPhone, proof }) =>
  wrap(async () => {
    const user = requireUser();
    const value = cleanDepositAmount(amount);
    const clean = cleanOrderInput({ reference, senderPhone });
    if (!proof) throw new UserError("Ajoute foto ekran peman an.");
    const method = await paymentMethod(methodId);
    const refKey = refKeyFor(method.id, clean.reference);
    const depRef = doc(collection(db, "deposits"));
    const b = writeBatch(db);
    b.set(doc(db, "refs", refKey), { uid: user.uid, at: serverTimestamp() });
    b.set(doc(db, "depositProofs", depRef.id), { uid: user.uid, image: proof });
    b.set(depRef, {
      uid: user.uid, email: user.email || "", amount: value, methodId: method.id, methodName: method.name.slice(0, 40),
      reference: clean.reference, senderPhone: clean.senderPhone, refKey, status: "pending", createdAt: serverTimestamp(),
    });
    try {
      await b.commit();
    } catch (err) {
      if (err?.code === "permission-denied") throw new UserError(USED_REF);
      throw err;
    }
  });

export function watchMyDeposits(uid, cb, onError) {
  return watchList(query(collection(db, "deposits"), where("uid", "==", uid)), cb, onError);
}

/* ---------------- Admin ---------------- */

export const watchAllAccounts = (cb, onError) => watchList(collection(db, "accounts"), cb, onError);
export const watchAllOrders = (cb, onError) => watchList(collection(db, "orders"), cb, onError);
export const watchAllDeposits = (cb, onError) => watchList(collection(db, "deposits"), cb, onError);

export const getProof = (kind, id) =>
  wrap(async () => {
    const s = await getDoc(doc(db, kind === "deposit" ? "depositProofs" : "orderProofs", id));
    return s.exists() ? s.data().image : "";
  });

export const getSecret = (accountId) =>
  wrap(async () => {
    const s = await getDoc(doc(db, "accountSecrets", accountId));
    return s.exists() ? s.data() : { login: "", password: "", notes: "" };
  });

export const saveAccount = ({ id, data, secret, photos }) =>
  wrap(async () => {
    const list = cleanPhotos(photos);
    // Kouvèti otomatik la (si genyen) + premye vrè foto a; kontè a konte vrè foto yo sèlman
    const auto = list[0]?.id === AUTO_COVER_ID;
    const own = list.filter((p) => p.id !== AUTO_COVER_ID);
    const pub = cleanAccount({ ...data, images: [...(auto ? [list[0].image] : []), ...own.slice(0, 1).map((p) => p.image)], autoCover: auto, photoCount: own.length });
    const sec = cleanSecret(secret);
    const accRef = id ? doc(db, "accounts", id) : doc(collection(db, "accounts"));
    const before = id ? await getAccountPhotos(id) : [];
    const old = new Map(before.map((p) => [p.id, p]));

    const batch = writeBatch(db);
    if (id) batch.update(accRef, { ...pub, updatedAt: serverTimestamp() });
    else batch.set(accRef, { ...pub, status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null, createdAt: serverTimestamp() });
    batch.set(doc(db, "accountSecrets", accRef.id), sec);
    // Voye sèlman foto ki nouvo oswa ki chanje plas
    list.forEach((p, order) => {
      const prev = old.get(p.id);
      if (!prev || prev.image !== p.image) batch.set(doc(photosOf(accRef.id), p.id), { image: p.image, order });
      else if (prev.order !== order) batch.update(doc(photosOf(accRef.id), p.id), { order });
      old.delete(p.id);
    });
    old.forEach((p) => batch.delete(doc(photosOf(accRef.id), p.id)));
    await batch.commit();
  });

export const deleteAccount = (id) =>
  wrap(async () => {
    const snap = await getDoc(doc(db, "accounts", id));
    if (snap.exists() && snap.data().status === STATUS.pending) {
      throw new UserError("Kont sa a gen yon kòmand ki peye. Valide oswa rejte kòmand lan anvan.");
    }
    const photos = await getAccountPhotos(id);
    const batch = writeBatch(db);
    batch.delete(doc(db, "accounts", id));
    batch.delete(doc(db, "accountSecrets", id));
    photos.forEach((p) => batch.delete(doc(photosOf(id), p.id)));
    await batch.commit();
  });

export const validateOrder = (orderId) =>
  wrap(() =>
    runTransaction(db, async (tx) => {
      const orderRef = doc(db, "orders", orderId);
      const order = await tx.get(orderRef);
      if (!order.exists() || order.data().status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
      const { accountId, uid } = order.data();
      const accRef = doc(db, "accounts", accountId);
      const [acc, secret] = await Promise.all([tx.get(accRef), tx.get(doc(db, "accountSecrets", accountId))]);
      if (!acc.exists()) throw new UserError("Kont lan pa egziste ankò.");
      if (acc.data().orderId !== orderId) throw new UserError("Kont lan pa rezève pou kòmand sa a.");
      if (!secret.exists()) throw new UserError("Kont lan pa gen imel/modpas. Modifye kont lan pou w ajoute yo.");
      const s = secret.data();
      tx.update(orderRef, {
        status: "validated",
        validatedAt: serverTimestamp(),
        credentials: { login: s.login, password: s.password, notes: s.notes || "", loginType: acc.data().loginType || "" },
      });
      tx.update(accRef, { status: STATUS.sold, soldAt: serverTimestamp(), soldTo: uid });
    }),
  );

// Rejte: kont lan retounen sou sit la; si kliyan an te peye ak Wallet, kòb la retounen sou balans li
export const rejectOrder = (orderId, reason) =>
  wrap(() =>
    runTransaction(db, async (tx) => {
      const orderRef = doc(db, "orders", orderId);
      const order = await tx.get(orderRef);
      if (!order.exists() || order.data().status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
      const o = order.data();
      const accRef = doc(db, "accounts", o.accountId);
      const acc = await tx.get(accRef);
      const refund = o.methodId === WALLET.id;
      tx.update(orderRef, {
        status: "rejected", rejectedAt: serverTimestamp(), reason: String(reason || "").slice(0, 300), refunded: refund,
      });
      if (refund) tx.update(doc(db, "users", o.uid), { balance: increment(o.price) });
      if (acc.exists() && acc.data().orderId === orderId) {
        tx.update(accRef, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
      }
    }),
  );

export const approveDeposit = (depositId) =>
  wrap(() =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, "deposits", depositId);
      const dep = await tx.get(ref);
      if (!dep.exists() || dep.data().status !== "pending") throw new UserError("Depo sa a pa an atant ankò.");
      tx.update(ref, { status: "approved", decidedAt: serverTimestamp() });
      tx.update(doc(db, "users", dep.data().uid), { balance: increment(dep.data().amount) });
    }),
  );

export const rejectDeposit = (depositId, reason) =>
  wrap(() =>
    runTransaction(db, async (tx) => {
      const ref = doc(db, "deposits", depositId);
      const dep = await tx.get(ref);
      if (!dep.exists() || dep.data().status !== "pending") throw new UserError("Depo sa a pa an atant ankò.");
      tx.update(ref, { status: "rejected", decidedAt: serverTimestamp(), reason: String(reason || "").slice(0, 300) });
    }),
  );

export const savePayments = (methods) =>
  wrap(() => setDoc(doc(db, "config", "payments"), { methods: cleanPayments(methods), updatedAt: serverTimestamp() }));

/* ---------------- Asistan AI ---------------- */

// Voye konvèsasyon an bay sèvè a (api/assistant.js), ki pale ak Claude.
// Jeton Firebase kliyan an pèmèt asistan an li kòmand/balans LI SÈLMAN (règ Firestore yo).
export async function askAssistant(messages, image) {
  let idToken = null;
  try {
    idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  } catch {
    idToken = null;
  }
  let res;
  try {
    res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages, image: image || undefined, idToken }),
    });
  } catch {
    throw new UserError("Pa gen koneksyon entènèt.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new UserError(data.error || "Asistan an pa disponib kounye a.");
  return { reply: data.reply, actions: data.actions || [] };
}

// Admin: AI a li ekran pwofil kont lan (nivo, rang, diamond…) pou ranpli fòm nan
export async function analyzeAccountPhoto(image) {
  const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  let res;
  try {
    res = await fetch("/api/analyze-account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image, idToken }),
    });
  } catch {
    throw new UserError("Pa gen koneksyon entènèt.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new UserError(data.error || "Lekti AI a pa disponib kounye a.");
  return data;
}
