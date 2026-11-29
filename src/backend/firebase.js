// Tout koneksyon ak Firebase pase isit la. Sekirite a li menm nan firebase/firestore.rules.
import { initializeApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  updateProfile, sendPasswordResetEmail, signOut as fbSignOut,
} from "firebase/auth";
import {
  getFirestore, doc, collection, query, where, onSnapshot, getDoc, setDoc,
  runTransaction, writeBatch, serverTimestamp, Timestamp,
} from "firebase/firestore";
import { FIREBASE_CONFIG } from "../config.js";
import {
  UserError, STATUS, DEFAULT_PAYMENTS, cleanAccount, cleanSecret, cleanOrderInput, cleanPayments, sortNewest,
} from "../lib/shared.js";

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);

const TAKEN = "Yon lòt moun fenk achte kont sa a. Chwazi yon lòt kont.";

// Timestamp Firebase → milisgond, pou paj yo pa bezwen konnen Firebase
function plain(snap) {
  const data = snap.data();
  const out = { id: snap.id };
  for (const [k, v] of Object.entries(data)) out[k] = v instanceof Timestamp ? v.toMillis() : v;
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
    "permission-denied": "Ou pa gen dwa fè operasyon sa a.",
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

/* ---------------- Kont itilizatè ---------------- */

export function onUser(cb) {
  return onAuthStateChanged(auth, async (u) => {
    if (!u) return cb(null);
    let isAdmin = false;
    try {
      isAdmin = (await getDoc(doc(db, "admins", u.uid))).exists();
    } catch {
      isAdmin = false;
    }
    cb({ uid: u.uid, email: u.email, name: u.displayName || u.email?.split("@")[0] || "", isAdmin });
  });
}

export const signIn = (email, password) =>
  wrap(() => signInWithEmailAndPassword(auth, email.trim(), password));

export const signUp = (name, email, password) =>
  wrap(async () => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) await updateProfile(cred.user, { displayName: name.trim().slice(0, 40) });
  });

export const resetPassword = (email) => wrap(() => sendPasswordResetEmail(auth, email.trim()));

export const signOut = () => fbSignOut(auth);

/* ---------------- Kont Free Fire (piblik) ---------------- */

export function watchAvailableAccounts(cb, onError) {
  const q = query(collection(db, "accounts"), where("status", "==", STATUS.available));
  return onSnapshot(q, (s) => cb(sortNewest(s.docs.map(plain))), (e) => onError?.(friendly(e)));
}

export function watchAccount(id, cb, onError) {
  return onSnapshot(doc(db, "accounts", id), (s) => cb(s.exists() ? plain(s) : null), (e) => onError?.(friendly(e)));
}

export function watchPayments(cb) {
  return onSnapshot(
    doc(db, "config", "payments"),
    (s) => cb(s.exists() ? s.data().methods || [] : DEFAULT_PAYMENTS),
    () => cb(DEFAULT_PAYMENTS),
  );
}

/* ---------------- Kòmand kliyan ---------------- */

export const placeOrder = ({ accountId, methodId, reference, senderPhone }) =>
  wrap(async () => {
    const user = auth.currentUser;
    if (!user) throw new UserError("Konekte anvan w achte.");
    const clean = cleanOrderInput({ reference, senderPhone });
    const payments = await getDoc(doc(db, "config", "payments"));
    const methods = payments.exists() ? payments.data().methods || [] : DEFAULT_PAYMENTS;
    const method = methods.find((m) => m.id === methodId && m.active !== false);
    if (!method) throw new UserError("Chwazi yon mwayen peman.");

    const accRef = doc(db, "accounts", accountId);
    const orderRef = doc(collection(db, "orders"));
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(accRef);
        if (!snap.exists() || snap.data().status !== STATUS.available) throw new UserError(TAKEN);
        const acc = snap.data();
        const image = acc.images?.[0] || "";
        tx.set(orderRef, {
          uid: user.uid,
          email: user.email || "",
          accountId,
          accountTitle: acc.title,
          accountImage: image.length <= 2048 ? image : "",
          price: acc.price,
          methodId: method.id,
          methodName: method.name,
          reference: clean.reference,
          senderPhone: clean.senderPhone,
          status: "pending",
          createdAt: serverTimestamp(),
        });
        tx.update(accRef, {
          status: STATUS.reserved,
          reservedBy: user.uid,
          orderId: orderRef.id,
          reservedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      // Si 2 moun peye menm kont lan an menm tan, règ yo refize dezyèm nan
      if (err?.code === "permission-denied") throw new UserError(TAKEN);
      throw err;
    }
    return orderRef.id;
  });

export function watchMyOrders(uid, cb, onError) {
  const q = query(collection(db, "orders"), where("uid", "==", uid));
  return onSnapshot(q, (s) => cb(sortNewest(s.docs.map(plain))), (e) => onError?.(friendly(e)));
}

export const cancelOrder = (orderId) =>
  wrap(async () => {
    const orderRef = doc(db, "orders", orderId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists() || snap.data().status !== "pending") throw new UserError("Ou pa ka anile kòmand sa a ankò.");
      tx.update(orderRef, { status: "cancelled", cancelledAt: serverTimestamp() });
      tx.update(doc(db, "accounts", snap.data().accountId), {
        status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null,
      });
    });
  });

/* ---------------- Admin ---------------- */

export function watchAllAccounts(cb, onError) {
  return onSnapshot(collection(db, "accounts"), (s) => cb(sortNewest(s.docs.map(plain))), (e) => onError?.(friendly(e)));
}

export function watchAllOrders(cb, onError) {
  return onSnapshot(collection(db, "orders"), (s) => cb(sortNewest(s.docs.map(plain))), (e) => onError?.(friendly(e)));
}

export const getSecret = (accountId) =>
  wrap(async () => {
    const s = await getDoc(doc(db, "accountSecrets", accountId));
    return s.exists() ? s.data() : { login: "", password: "", notes: "" };
  });

export const saveAccount = ({ id, data, secret }) =>
  wrap(async () => {
    const pub = cleanAccount(data);
    const sec = cleanSecret(secret);
    const batch = writeBatch(db);
    if (id) {
      batch.update(doc(db, "accounts", id), { ...pub, updatedAt: serverTimestamp() });
      batch.set(doc(db, "accountSecrets", id), sec);
    } else {
      const ref = doc(collection(db, "accounts"));
      batch.set(ref, {
        ...pub, status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null, createdAt: serverTimestamp(),
      });
      batch.set(doc(db, "accountSecrets", ref.id), sec);
    }
    await batch.commit();
  });

export const deleteAccount = (id) =>
  wrap(async () => {
    const snap = await getDoc(doc(db, "accounts", id));
    if (snap.exists() && snap.data().status === STATUS.reserved) {
      throw new UserError("Kont sa a gen yon kòmand an atant. Valide oswa rejte kòmand lan anvan.");
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, "accounts", id));
    batch.delete(doc(db, "accountSecrets", id));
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

export const rejectOrder = (orderId, reason) =>
  wrap(() =>
    runTransaction(db, async (tx) => {
      const orderRef = doc(db, "orders", orderId);
      const order = await tx.get(orderRef);
      if (!order.exists() || order.data().status !== "pending") throw new UserError("Kòmand sa a pa an atant ankò.");
      const accRef = doc(db, "accounts", order.data().accountId);
      const acc = await tx.get(accRef);
      tx.update(orderRef, { status: "rejected", rejectedAt: serverTimestamp(), reason: String(reason || "").slice(0, 300) });
      if (acc.exists() && acc.data().orderId === orderId) {
        tx.update(accRef, { status: STATUS.available, reservedBy: null, orderId: null, reservedAt: null });
      }
    }),
  );

export const savePayments = (methods) =>
  wrap(() => setDoc(doc(db, "config", "payments"), { methods: cleanPayments(methods), updatedAt: serverTimestamp() }));
