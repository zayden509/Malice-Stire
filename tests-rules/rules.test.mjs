// Tès règ sekirite yo (npm run test:rules, bezwen Java).
// Yo eseye vòlè modpas, achte yon kont 2 fwa, reyitilize yon peman, manipile balans lan, elatriye.
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "malice-rules-test",
    firestore: { rules: readFileSync("firebase/firestore.rules", "utf8"), host: "127.0.0.1", port: 8086 },
  });
});
after(() => env.cleanup());

const PRICE = 5000;
const admin = async (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

beforeEach(async () => {
  await env.clearFirestore();
  await admin(async (db) => {
    await setDoc(doc(db, "admins/boss"), { role: "admin" });
    await setDoc(doc(db, "accounts/a1"), { title: "Kont 1", price: PRICE, status: "available", reservedBy: null, orderId: null, reservedAt: null });
    await setDoc(doc(db, "accountSecrets/a1"), { login: "x@y.com", password: "secret" });
    for (const u of ["jan", "pol"]) await setDoc(doc(db, `users/${u}`), { email: `${u}@t.com`, name: u, balance: 0 });
  });
});

const user = (uid) => env.authenticatedContext(uid, { email: `${uid}@t.com` }).firestore();
const refKey = (m, r) => `${m}_${r.toUpperCase().replace(/[^A-Z0-9]/g, "")}`;

// Etap 1: rezève
function reserve(db, uid, { id = "o1", price = PRICE, extra = {}, touchAccount = true } = {}) {
  const b = writeBatch(db);
  b.set(doc(db, `orders/${id}`), {
    uid, email: `${uid}@t.com`, accountId: "a1", accountTitle: "Kont 1", accountImage: "", price,
    status: "awaiting_payment", createdAt: serverTimestamp(), ...extra,
  });
  if (touchAccount) b.update(doc(db, "accounts/a1"), { status: "reserved", reservedBy: uid, orderId: id, reservedAt: serverTimestamp() });
  return b.commit();
}

// Etap 2: peye ak MonCash + foto prèv
function payMoncash(db, uid, { id = "o1", reference = "TX-123", proof = true, ref = true, key } = {}) {
  const k = key || refKey("moncash", reference);
  const b = writeBatch(db);
  if (ref) b.set(doc(db, `refs/${k}`), { uid, at: serverTimestamp() });
  if (proof) b.set(doc(db, `orderProofs/${id}`), { uid, image: "data:image/jpeg;base64,xx" });
  b.update(doc(db, `orders/${id}`), {
    status: "pending", methodId: "moncash", methodName: "MonCash", reference, senderPhone: "37000000", refKey: k, paidAt: serverTimestamp(),
  });
  b.update(doc(db, "accounts/a1"), { status: "pending" });
  return b.commit();
}

function payWallet(db, uid, { id = "o1", newBalance } = {}) {
  const b = writeBatch(db);
  b.update(doc(db, `users/${uid}`), { balance: newBalance, lastOrderId: id });
  b.update(doc(db, `orders/${id}`), { status: "pending", methodId: "wallet", methodName: "Balans", paidAt: serverTimestamp() });
  b.update(doc(db, "accounts/a1"), { status: "pending" });
  return b.commit();
}

const ago = (min) => Timestamp.fromMillis(Date.now() - min * 60_000);

test("kliyan pa ka li imel/modpas kont yo", async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "accountSecrets/a1")));
  await assertFails(getDoc(doc(user("jan"), "accountSecrets/a1")));
  await assertSucceeds(getDoc(doc(user("boss"), "accountSecrets/a1")));
});

test("kliyan ka rezève yon kont disponib", async () => {
  await assertSucceeds(reserve(user("jan"), "jan"));
});

test("yon kont rezève pa ka rezève pa yon lòt moun (anvan 30 minit)", async () => {
  await reserve(user("jan"), "jan");
  await assertFails(reserve(user("pol"), "pol", { id: "o2" }));
});

test("apre 30 minit san peman, yon lòt moun ka rezève kont lan", async () => {
  await reserve(user("jan"), "jan");
  await admin((db) => updateDoc(doc(db, "accounts/a1"), { reservedAt: ago(31) }));
  await assertSucceeds(reserve(user("pol"), "pol", { id: "o2" }));
  await assertFails(payMoncash(user("jan"), "jan"));
});

test("kliyan pa ka kreye kòmand san rezève, ni chanje pri a, ni mete l peye dirèk", async () => {
  await assertFails(reserve(user("jan"), "jan", { touchAccount: false }));
  await assertFails(reserve(user("jan"), "jan", { price: 1 }));
  await assertFails(reserve(user("jan"), "jan", { extra: { status: "validated" } }));
  await assertFails(reserve(user("jan"), "jan", { extra: { credentials: { login: "a" } } }));
});

test("kliyan peye ak MonCash + prèv: kont lan bloke menm apre 30 minit", async () => {
  await reserve(user("jan"), "jan");
  await assertSucceeds(payMoncash(user("jan"), "jan"));
  await admin((db) => updateDoc(doc(db, "accounts/a1"), { reservedAt: ago(90) }));
  await assertFails(reserve(user("pol"), "pol", { id: "o2" }));
});

test("peman san foto prèv refize", async () => {
  await reserve(user("jan"), "jan");
  await assertFails(payMoncash(user("jan"), "jan", { proof: false }));
});

test("menm ID tranzaksyon an pa ka sèvi 2 fwa", async () => {
  await reserve(user("jan"), "jan");
  await assertSucceeds(payMoncash(user("jan"), "jan", { reference: "abc-777" }));
  await admin((db) => setDoc(doc(db, "accounts/a1"), { title: "Kont 1", price: PRICE, status: "available", reservedBy: null, orderId: null, reservedAt: null }));
  await reserve(user("pol"), "pol", { id: "o2" });
  await assertFails(payMoncash(user("pol"), "pol", { id: "o2", reference: "ABC 777" }));
  await assertFails(payMoncash(user("pol"), "pol", { id: "o2", reference: "ABC777", key: "moncash_LOT" }));
  await assertSucceeds(payMoncash(user("pol"), "pol", { id: "o2", reference: "ABC778" }));
});

test("kliyan pa ka bay tèt li kòb", async () => {
  await assertFails(updateDoc(doc(user("jan"), "users/jan"), { balance: 99999 }));
  await assertFails(setDoc(doc(user("pol"), "users/pol2"), { email: "x", name: "x", balance: 0, createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(env.authenticatedContext("nouvo").firestore(), "users/nouvo"), { email: "x", name: "x", balance: 500, createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(env.authenticatedContext("nouvo").firestore(), "users/nouvo"), { email: "x", name: "x", balance: 0, createdAt: serverTimestamp() }));
});

test("peye ak balans: retire pri egzak la sèlman", async () => {
  await admin((db) => updateDoc(doc(db, "users/jan"), { balance: 8000 }));
  await reserve(user("jan"), "jan");
  await assertFails(payWallet(user("jan"), "jan", { newBalance: 7999 }));
  await assertSucceeds(payWallet(user("jan"), "jan", { newBalance: 3000 }));
});

test("peye ak balans ki pa ase refize", async () => {
  await admin((db) => updateDoc(doc(db, "users/jan"), { balance: 1000 }));
  await reserve(user("jan"), "jan");
  await assertFails(payWallet(user("jan"), "jan", { newBalance: -4000 }));
});

test("kliyan ka mande yon depo ak prèv, men li pa ka apwouve l", async () => {
  const db = user("jan");
  const b = writeBatch(db);
  b.set(doc(db, "refs/natcash_DEP1"), { uid: "jan", at: serverTimestamp() });
  b.set(doc(db, "depositProofs/d1"), { uid: "jan", image: "data:x" });
  b.set(doc(db, "deposits/d1"), {
    uid: "jan", email: "jan@t.com", amount: 2000, methodId: "natcash", methodName: "NatCash", reference: "dep1",
    senderPhone: "44000000", refKey: "natcash_DEP1", status: "pending", createdAt: serverTimestamp(),
  });
  await assertSucceeds(b.commit());
  await assertFails(updateDoc(doc(db, "deposits/d1"), { status: "approved" }));
  await assertFails(getDoc(doc(user("pol"), "deposits/d1")));
  await assertFails(getDoc(doc(user("pol"), "depositProofs/d1")));
});

test("kliyan ka anile anvan l peye, pa apre", async () => {
  await reserve(user("jan"), "jan");
  const db = user("jan");
  const b = writeBatch(db);
  b.update(doc(db, "orders/o1"), { status: "cancelled", cancelledAt: serverTimestamp() });
  b.update(doc(db, "accounts/a1"), { status: "available", reservedBy: null, orderId: null, reservedAt: null });
  await assertSucceeds(b.commit());

  await reserve(user("pol"), "pol", { id: "o2" });
  await payMoncash(user("pol"), "pol", { id: "o2" });
  await assertFails(updateDoc(doc(user("pol"), "orders/o2"), { status: "cancelled", cancelledAt: serverTimestamp() }));
});

test("kliyan pa ka valide kòmand li ni li kòmand/prèv yon lòt moun", async () => {
  await reserve(user("jan"), "jan");
  await payMoncash(user("jan"), "jan");
  await assertFails(updateDoc(doc(user("jan"), "orders/o1"), { status: "validated" }));
  await assertFails(updateDoc(doc(user("jan"), "accounts/a1"), { status: "sold" }));
  await assertFails(getDoc(doc(user("pol"), "orders/o1")));
  await assertFails(getDoc(doc(user("pol"), "orderProofs/o1")));
  await assertSucceeds(getDoc(doc(user("jan"), "orderProofs/o1")));
});

test("admin valide: kliyan an wè modpas la, kont lan pa ka vann ankò", async () => {
  await reserve(user("jan"), "jan");
  await payMoncash(user("jan"), "jan");
  const db = user("boss");
  const b = writeBatch(db);
  b.update(doc(db, "orders/o1"), { status: "validated", credentials: { login: "x@y.com", password: "secret" } });
  b.update(doc(db, "accounts/a1"), { status: "sold" });
  await assertSucceeds(b.commit());
  const snap = await getDoc(doc(user("jan"), "orders/o1"));
  if (snap.data().credentials.password !== "secret") throw new Error("credentials pa la");
  await assertFails(reserve(user("pol"), "pol", { id: "o2" }));
});

test("kliyan pa ka modifye mwayen peman yo", async () => {
  await assertFails(setDoc(doc(user("jan"), "config/payments"), { methods: [] }));
  await assertSucceeds(setDoc(doc(user("boss"), "config/payments"), { methods: [] }));
});

test("tout moun ka wè foto kont yo, men se admin sèlman ki ka chanje yo", async () => {
  await assertSucceeds(setDoc(doc(user("boss"), "accountPhotos/a1/photos/p1"), { image: "data:x", order: 0 }));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "accountPhotos/a1/photos/p1")));
  await assertFails(setDoc(doc(user("jan"), "accountPhotos/a1/photos/p2"), { image: "data:x", order: 1 }));
  await assertFails(updateDoc(doc(user("jan"), "accountPhotos/a1/photos/p1"), { image: "data:lot" }));
});
